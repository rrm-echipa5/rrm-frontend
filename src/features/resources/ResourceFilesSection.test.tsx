import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Mock } from 'vitest';

import type { ResourceDetail, ResourceFile } from '../../api/types';
import { jsonResponse, renderWithProviders } from '../../test/render';
import { MAX_FILE_BYTES } from './resourceFileRules';
import { ResourceFilesSection } from './ResourceFilesSection';
import { ResourcesPage } from './ResourcesPage';

type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;
type Route = [method: string, path: string, respond: (init?: RequestInit) => Response];

const MANUAL: ResourceFile = {
  id: 1,
  type: 'MANUAL',
  title: 'Manual de utilizare SEM',
  fileName: 'manual-sem.pdf',
  contentType: 'application/pdf',
  sizeBytes: 2_483_120,
  url: '/api/resources/7/files/1',
  uploadedAt: '2026-11-08T19:00:00Z',
};

const SEM: ResourceDetail = {
  id: 7,
  name: 'Microscop electronic SEM',
  category: { id: 1, name: 'Echipamente hardware' },
  location: 'Corp C, sala C204',
  status: 'ACTIVE',
  approvalFlow: 'COORDINATOR',
  tags: [],
  description: null,
  specifications: {},
  administrator: { id: 4, name: 'Mihai Ionescu' },
  usageRule: {
    minDurationMinutes: 30,
    maxDurationMinutes: 240,
    breakBetweenMinutes: 15,
    checkInDeadlineMinutes: 15,
    requiredCertificationLevel: null,
    approvalFlow: 'COORDINATOR',
  },
  files: [MANUAL],
  checkInQrCode: null,
  createdAt: '2026-11-08T19:00:00Z',
  updatedAt: '2026-11-08T19:00:00Z',
};

function mockApi(routes: Route[]): Mock<FetchFn> {
  const fetchMock = vi.fn<FetchFn>((input, init) => {
    const path = input.split('?')[0];
    const route = routes.find(
      ([method, routePath]) => method === (init?.method ?? 'GET') && routePath === path,
    );
    return Promise.resolve(route ? route[2](init) : jsonResponse({}, 404));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function pdf(name = 'procedura.pdf', size = 1024): File {
  const file = new File(['%PDF-1.7'], name, { type: 'application/pdf' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function fileInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (input === null) {
    throw new Error('Câmpul de fișier lipsește.');
  }
  return input;
}

function postedForm(fetchMock: Mock<FetchFn>): FormData | undefined {
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
  const body = call?.[1]?.body;
  return body instanceof FormData ? body : undefined;
}

describe('ResourceFilesSection', () => {
  it('afișează fișierele resursei cu tipul și dimensiunea', () => {
    mockApi([]);
    renderWithProviders(<ResourceFilesSection resource={SEM} />);

    expect(screen.getByText('Manual de utilizare SEM')).toBeInTheDocument();
    expect(screen.getByText('manual-sem.pdf · 2,4 MB')).toBeInTheDocument();
  });

  it('încarcă un manual PDF ca formular multipart, cu tipul și titlul', async () => {
    const user = userEvent.setup();
    const saved = { ...MANUAL, id: 9, title: 'Procedura de lucru', fileName: 'procedura.pdf' };
    const fetchMock = mockApi([['POST', '/api/resources/7/files', () => jsonResponse(saved, 201)]]);
    renderWithProviders(<ResourceFilesSection resource={SEM} />);

    await user.upload(fileInput(), pdf());
    await user.type(screen.getByLabelText('Titlu afișat'), 'Procedura de lucru');
    await user.click(screen.getByRole('button', { name: 'Încarcă' }));

    expect(await screen.findByText('„Procedura de lucru” a fost încărcat.')).toBeInTheDocument();
    const form = postedForm(fetchMock);
    expect(form?.get('type')).toBe('MANUAL');
    expect(form?.get('title')).toBe('Procedura de lucru');
    expect((form?.get('file') as File | null)?.name).toBe('procedura.pdf');
    // Browserul pune singur `multipart/form-data` cu separatorul; clientul nu scrie JSON.
    const headers = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
    expect(headers.has('Content-Type')).toBe(false);
  });

  it('nu trimite o poză ca manual și nici un fișier mai mare de 20 MB', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const fetchMock = mockApi([]);
    renderWithProviders(<ResourceFilesSection resource={SEM} />);

    const photo = new File(['png'], 'poza.png', { type: 'image/png' });
    await user.upload(fileInput(), photo);
    await user.click(screen.getByRole('button', { name: 'Încarcă' }));
    expect(
      await screen.findByText('Pentru manual pdf sunt acceptate doar fișiere PDF.'),
    ).toBeInTheDocument();

    await user.upload(fileInput(), pdf('mare.pdf', MAX_FILE_BYTES + 1));
    await user.click(screen.getByRole('button', { name: 'Încarcă' }));
    expect(await screen.findByText('Fișierul poate avea cel mult 20 MB.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('afișează sub câmp eroarea 400 primită de la server', async () => {
    const user = userEvent.setup();
    const invalid = {
      title: 'Bad Request',
      status: 400,
      code: 'VALIDATION_FAILED',
      detail: 'Cererea conține câmpuri invalide.',
      errors: [{ field: 'file', message: 'Pentru MANUAL sunt acceptate doar fișiere PDF.' }],
    };
    mockApi([['POST', '/api/resources/7/files', () => jsonResponse(invalid, 400)]]);
    renderWithProviders(<ResourceFilesSection resource={SEM} />);

    await user.upload(fileInput(), pdf('fals.pdf'));
    await user.click(screen.getByRole('button', { name: 'Încarcă' }));

    expect(
      await screen.findByText('Pentru MANUAL sunt acceptate doar fișiere PDF.'),
    ).toBeInTheDocument();
  });

  it('șterge un fișier doar după confirmare', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi([
      ['DELETE', '/api/resources/7/files/1', () => jsonResponse(null, 204)],
    ]);
    renderWithProviders(<ResourceFilesSection resource={SEM} />);

    await user.click(screen.getByRole('button', { name: 'Șterge Manual de utilizare SEM' }));
    expect(fetchMock).not.toHaveBeenCalled();
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Șterge' }),
    );

    expect(await screen.findByText('„Manual de utilizare SEM” a fost șters.')).toBeInTheDocument();
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('DELETE');
  });
});

describe('ResourcesPage, după adăugarea unei resurse', () => {
  it('fereastra trece pe resursa nouă, ca să i se poată încărca manualele și pozele', async () => {
    const user = userEvent.setup();
    const created = { ...SEM, id: 13, name: 'Imprimantă 3D', files: [] };
    mockApi([
      [
        'GET',
        '/api/resource-categories',
        () => jsonResponse([{ id: 1, code: 'HARDWARE', name: 'Echipamente hardware' }]),
      ],
      [
        'GET',
        '/api/resources',
        () =>
          jsonResponse({
            content: [],
            page: { page: 0, size: 10, totalElements: 0, totalPages: 0 },
          }),
      ],
      ['POST', '/api/resources', () => jsonResponse(created, 201)],
      ['GET', '/api/resources/13', () => jsonResponse(created)],
    ]);
    renderWithProviders(<ResourcesPage />);

    await user.click(await screen.findByRole('button', { name: 'Adaugă resursă' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Denumire/), 'Imprimantă 3D');
    await user.click(within(dialog).getByPlaceholderText('Alege categoria'));
    await user.click(await screen.findByRole('option', { name: 'Echipamente hardware' }));
    await user.click(within(dialog).getByRole('button', { name: 'Adaugă resursa' }));

    expect(await screen.findByText('Manuale și poze')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Modifică fișa resursei')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Încarcă' })).toBeInTheDocument();
  });
});
