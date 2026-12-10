import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route as RouterRoute, Routes } from 'react-router';

import type {
  Certification,
  CertificationPage,
  CurrentUser,
  ResourceDetail,
} from '../../api/types';
import { jsonResponse, renderWithProviders } from '../../test/render';
import { mockApi, RADU, type Route, sentBody, usersPage } from '../teams/teamTestData';
import { ManagedResourcePage } from './ManagedResourcePage';

const MIHAI: CurrentUser = {
  id: 4,
  name: 'Mihai Ionescu',
  email: 'mihai.ionescu@usv.ro',
  role: 'RESOURCE_ADMIN',
  twoFactorEnabled: false,
  teams: [],
};
const VLAD: CurrentUser = { ...MIHAI, id: 7, name: 'Vlad Popa' };

const SEM: ResourceDetail = {
  id: 7,
  name: 'Microscop electronic SEM',
  category: { id: 1, name: 'Echipamente hardware' },
  location: 'Corp C, sala C204',
  status: 'ACTIVE',
  approvalFlow: 'COORDINATOR_AND_ADMIN',
  tags: [],
  description: null,
  specifications: {},
  administrator: { id: 4, name: 'Mihai Ionescu' },
  usageRule: {
    minDurationMinutes: 30,
    maxDurationMinutes: 240,
    breakBetweenMinutes: 15,
    checkInDeadlineMinutes: 15,
    requiredCertificationLevel: 2,
    approvalFlow: 'COORDINATOR_AND_ADMIN',
    updatedAt: '2026-11-08T19:00:00Z',
  },
  files: [],
  checkInQrCode: 'RRM-R7-6f1c2a',
  createdAt: '2026-11-08T19:00:00Z',
  updatedAt: '2026-11-08T19:00:00Z',
};

function certification(
  id: number,
  name: string,
  status: Certification['status'],
  extra: Partial<Certification> = {},
): Certification {
  return {
    id,
    user: { id: id + 10, name },
    resource: { id: 7, name: SEM.name },
    level: 2,
    status,
    grantedAt: '2026-10-01T07:00:00Z',
    grantedBy: { id: 4, name: 'Mihai Ionescu' },
    expiresAt: '2027-10-31',
    revokedAt: null,
    revokeReason: null,
    ...extra,
  };
}

const ANA = certification(1, 'Ana Popescu', 'ACTIVE');
const IOANA = certification(2, 'Ioana Dumitru', 'EXPIRED', { expiresAt: '2026-11-01' });
const ANDREI = certification(3, 'Andrei Rusu', 'REVOKED', { revokeReason: 'Procedură.' });

function page(items: Certification[]): CertificationPage {
  return {
    content: items,
    page: { page: 0, size: 10, totalElements: items.length, totalPages: 1 },
  };
}

function routes(user: CurrentUser, extra: Route[] = []): Route[] {
  return [
    ...extra,
    ['GET', '/api/users/me', () => jsonResponse(user)],
    ['GET', '/api/resources/7', () => jsonResponse(SEM)],
    ['GET', '/api/resources/7/certifications', () => jsonResponse(page([ANA, IOANA, ANDREI]))],
  ];
}

function renderPage(): void {
  renderWithProviders(
    <Routes>
      <RouterRoute path="/resources/:resourceId" element={<ManagedResourcePage />} />
    </Routes>,
    { route: '/resources/7' },
  );
}

async function rulesForm(): Promise<HTMLElement> {
  const heading = await screen.findByRole('heading', { name: 'Reguli de utilizare' });
  const form = heading.closest('form');
  if (form === null) {
    throw new Error('Formularul regulilor lipsește.');
  }
  return form;
}

describe('ManagedResourcePage, regulile de utilizare', () => {
  it('pornește de la regulile curente și trimite regulile noi; nivelul 0 devine null', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(
      routes(MIHAI, [['PUT', '/api/resources/7/usage-rules', () => jsonResponse(SEM.usageRule)]]),
    );
    renderPage();

    const form = await rulesForm();
    const max = within(form).getByLabelText('Durata maximă (minute)');
    expect(max).toHaveValue('240');
    await user.clear(max);
    await user.type(max, '180');
    await user.click(within(form).getByRole('combobox', { name: 'Certificare necesară' }));
    await user.click(await screen.findByRole('option', { name: 'Fără certificare' }));
    await user.click(within(form).getByRole('button', { name: 'Salvează regulile' }));

    expect(
      await screen.findByText('Regulile au fost salvate și se aplică cererilor noi.'),
    ).toBeInTheDocument();
    expect(sentBody(fetchMock, 'PUT')).toEqual({
      minDurationMinutes: 30,
      maxDurationMinutes: 180,
      breakBetweenMinutes: 15,
      checkInDeadlineMinutes: 15,
      requiredCertificationLevel: null,
      approvalFlow: 'COORDINATOR_AND_ADMIN',
    });
  });

  it('nu trimite o durată minimă mai mare decât maxima; check-in-ul rămâne între 15 și 30', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(routes(MIHAI));
    renderPage();

    const form = await rulesForm();
    const min = within(form).getByLabelText('Durata minimă (minute)');
    await user.clear(min);
    await user.type(min, '300');
    const checkIn = within(form).getByLabelText('Termen de check-in (minute)');
    await user.clear(checkIn);
    await user.type(checkIn, '10');
    await user.click(within(form).getByRole('button', { name: 'Salvează regulile' }));

    expect(
      await screen.findByText('Durata minimă nu poate fi mai mare decât durata maximă.'),
    ).toBeInTheDocument();
    // Câmpul nu primește valori în afara limitelor: 10 devine 15 la părăsirea câmpului.
    expect(checkIn).toHaveValue('15');
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false);
  });

  it('afișează lângă câmp eroarea 400 de la server', async () => {
    const user = userEvent.setup();
    const invalid = {
      title: 'Bad Request',
      status: 400,
      code: 'VALIDATION_FAILED',
      detail: 'Cererea conține câmpuri invalide.',
      errors: [{ field: 'maxDurationMinutes', message: 'Valoarea poate fi cel mult 10080.' }],
    };
    mockApi(
      routes(MIHAI, [['PUT', '/api/resources/7/usage-rules', () => jsonResponse(invalid, 400)]]),
    );
    renderPage();

    await user.click(within(await rulesForm()).getByRole('button', { name: 'Salvează regulile' }));

    expect(await screen.findByText('Valoarea poate fi cel mult 10080.')).toBeInTheDocument();
  });

  it('administratorul altei resurse nu primește formularele', async () => {
    mockApi(routes(VLAD));
    renderPage();

    expect(await screen.findByText('Nu administrezi această resursă')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Salvează regulile' })).not.toBeInTheDocument();
  });
});

describe('ManagedResourcePage, certificările', () => {
  it('arată certificările cu starea și acțiunile potrivite fiecăreia', async () => {
    mockApi(routes(MIHAI));
    renderPage();

    expect(await screen.findByText('Ana Popescu')).toBeInTheDocument();
    expect(screen.getByText('Valabilă până la')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Modifică certificarea lui Ana Popescu' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Prelungește certificarea lui Ioana Dumitru' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Motiv: Procedură.')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Retrage certificarea lui Andrei Rusu' }),
    ).not.toBeInTheDocument();
  });

  it('filtrul pe stare cere doar certificările retrase', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(routes(MIHAI));
    renderPage();

    await screen.findByText('Ana Popescu');
    await user.click(screen.getByText('Retrase'));

    await waitFor(() => {
      const calls = fetchMock.mock.calls.filter(([input]) =>
        input.startsWith('/api/resources/7/certifications?'),
      );
      const query = new URLSearchParams(calls.at(-1)?.[0].split('?')[1]);
      expect(query.getAll('status')).toEqual(['REVOKED']);
    });
  });

  it('acordă o certificare unui utilizator căutat, fără dată de expirare', async () => {
    const user = userEvent.setup();
    const granted = certification(9, 'Radu Stan', 'ACTIVE', { expiresAt: null });
    const fetchMock = mockApi(
      routes(MIHAI, [
        ['GET', '/api/users', () => jsonResponse(usersPage([RADU]))],
        ['POST', '/api/resources/7/certifications', () => jsonResponse(granted, 201)],
      ]),
    );
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Acordă certificare' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('combobox', { name: 'Utilizator' }), 'Radu');
    await user.click(await screen.findByRole('option', { name: /Radu Stan/ }));
    await user.click(within(dialog).getByRole('combobox', { name: 'Nivel' }));
    await user.click(await screen.findByRole('option', { name: 'Nivel 3' }));
    await user.click(within(dialog).getByRole('button', { name: 'Acordă' }));

    expect(
      await screen.findByText('Certificarea lui Radu Stan a fost acordată.'),
    ).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST')).toEqual({ userId: 6, level: 3, expiresAt: null });
  });

  it('nu acordă fără utilizator și arată eroarea 409 în fereastră', async () => {
    const user = userEvent.setup();
    const exists = {
      title: 'Conflict',
      status: 409,
      code: 'CERTIFICATION_EXISTS',
      detail: 'Radu Stan are deja o certificare pentru „Microscop electronic SEM”.',
    };
    mockApi(
      routes(MIHAI, [
        ['GET', '/api/users', () => jsonResponse(usersPage([RADU]))],
        ['POST', '/api/resources/7/certifications', () => jsonResponse(exists, 409)],
      ]),
    );
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Acordă certificare' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Acordă' }));
    expect(await within(dialog).findByText('Alege utilizatorul.')).toBeInTheDocument();

    await user.type(within(dialog).getByRole('combobox', { name: 'Utilizator' }), 'Radu');
    await user.click(await screen.findByRole('option', { name: /Radu Stan/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Acordă' }));

    expect(await within(dialog).findByText(exists.detail)).toBeInTheDocument();
  });

  it('modifică nivelul unei certificări valide, păstrând data de expirare', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(
      routes(MIHAI, [
        ['PUT', '/api/resources/7/certifications/1', () => jsonResponse({ ...ANA, level: 4 })],
      ]),
    );
    renderPage();

    await user.click(
      await screen.findByRole('button', { name: 'Modifică certificarea lui Ana Popescu' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('combobox', { name: 'Nivel' }));
    await user.click(await screen.findByRole('option', { name: 'Nivel 4' }));
    await user.click(within(dialog).getByRole('button', { name: 'Salvează' }));

    expect(
      await screen.findByText('Certificarea lui Ana Popescu a fost modificată.'),
    ).toBeInTheDocument();
    expect(sentBody(fetchMock, 'PUT')).toEqual({ level: 4, expiresAt: '2027-10-31' });
  });

  it('retrage o certificare doar cu motiv', async () => {
    const user = userEvent.setup();
    const revoked = { ...ANA, status: 'REVOKED' as const, revokeReason: 'Procedura nerespectată.' };
    const fetchMock = mockApi(
      routes(MIHAI, [
        ['POST', '/api/resources/7/certifications/1/revoke', () => jsonResponse(revoked)],
      ]),
    );
    renderPage();

    await user.click(
      await screen.findByRole('button', { name: 'Retrage certificarea lui Ana Popescu' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Retrage certificarea' }));
    expect(
      await within(dialog).findByText('Motivul trebuie să aibă cel puțin 3 caractere.'),
    ).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/Motivul retragerii/), 'Procedura nerespectată.');
    await user.click(within(dialog).getByRole('button', { name: 'Retrage certificarea' }));

    expect(
      await screen.findByText('Certificarea lui Ana Popescu a fost retrasă.'),
    ).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST')).toEqual({ reason: 'Procedura nerespectată.' });
  });
});
