import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route as RouterRoute, Routes } from 'react-router';

import type { MaintenanceBlock, MaintenanceResult, ResourceDetail } from '../../api/types';
import { jsonResponse, renderWithProviders } from '../../test/render';
import { mockApi, type Route, sentBody } from '../teams/teamTestData';
import { MaintenancePage } from './MaintenancePage';

const MIHAI = {
  id: 4,
  name: 'Mihai Ionescu',
  email: 'mihai.ionescu@usv.ro',
  role: 'RESOURCE_ADMIN' as const,
  twoFactorEnabled: false,
  teams: [],
};

const SEM = {
  id: 7,
  name: 'Microscop electronic SEM',
  administrator: { id: 4, name: 'Mihai Ionescu' },
} as ResourceDetail;

function block(id: number, status: MaintenanceBlock['status'], reason: string): MaintenanceBlock {
  return {
    id,
    resource: { id: 7, name: SEM.name },
    workType: 'CALIBRATION',
    start: '2027-03-10T06:00:00Z',
    end: '2027-03-10T16:00:00Z',
    reason,
    status,
    createdBy: { id: 4, name: 'Mihai Ionescu' },
    createdAt: '2027-03-01T08:00:00Z',
    cancelledReservationsCount: 1,
  };
}

const SCHEDULED = block(40, 'SCHEDULED', 'Calibrarea anuală a detectorului EDS.');
const ACTIVE = block(41, 'ACTIVE', 'Înlocuirea filamentului.');
const ENDED = block(30, 'ENDED', 'Curățarea coloanei.');

const RESULT: MaintenanceResult = {
  maintenance: { ...SCHEDULED, reason: 'Calibrarea anuală, extinsă.' },
  cancelledReservations: [
    {
      id: 1050,
      requester: { id: 3, name: 'Ana Popescu' },
      project: { id: 2, title: 'Filme subțiri de ZnO' },
      start: '2027-03-10T08:00:00Z',
      end: '2027-03-10T10:00:00Z',
      status: 'CONFIRMED',
      hoursReturned: 2,
    },
  ],
  notificationsQueued: 2,
};

function routes(extra: Route[] = [], user = MIHAI): Route[] {
  return [
    ...extra,
    ['GET', '/api/users/me', () => jsonResponse(user)],
    ['GET', '/api/resources/7', () => jsonResponse(SEM)],
    [
      'GET',
      '/api/resources/7/maintenance',
      () =>
        jsonResponse({
          content: [SCHEDULED, ACTIVE, ENDED],
          page: { page: 0, size: 10, totalElements: 3, totalPages: 1 },
        }),
    ],
  ];
}

function renderPage(): void {
  renderWithProviders(
    <Routes>
      <RouterRoute path="/resources/:resourceId/maintenance" element={<MaintenancePage />} />
    </Routes>,
    { route: '/resources/7/maintenance' },
  );
}

function row(text: string): HTMLElement {
  const element = screen.getByText(text).closest('tr');
  if (element === null) {
    throw new Error(`Rândul „${text}” lipsește.`);
  }
  return element;
}

describe('MaintenancePage', () => {
  it('nu trimite blocarea fără interval și motiv', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(routes());
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Confirmă blocarea' }));

    expect(await screen.findByText('Alege începutul.')).toBeInTheDocument();
    expect(screen.getByText('Motivul trebuie să aibă cel puțin 3 caractere.')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
  });

  it('arată istoricul, cu acțiunile potrivite fiecărei stări', async () => {
    mockApi(routes());
    renderPage();

    await screen.findByText('Calibrarea anuală a detectorului EDS.');
    expect(
      within(row('Calibrarea anuală a detectorului EDS.')).getByText('Programată'),
    ).toBeInTheDocument();
    expect(
      within(row('Calibrarea anuală a detectorului EDS.')).getByRole('button', {
        name: 'Anulează',
      }),
    ).toBeInTheDocument();
    expect(
      within(row('Înlocuirea filamentului.')).getByRole('button', { name: 'Încheie acum' }),
    ).toBeInTheDocument();
    expect(within(row('Curățarea coloanei.')).queryByRole('button')).not.toBeInTheDocument();
  });

  it('anulează o mentenanță programată după confirmare', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(
      routes([
        [
          'POST',
          '/api/resources/7/maintenance/40/cancel',
          () => jsonResponse({ ...SCHEDULED, status: 'CANCELLED' }),
        ],
      ]),
    );
    renderPage();

    await screen.findByText('Calibrarea anuală a detectorului EDS.');
    await user.click(
      within(row('Calibrarea anuală a detectorului EDS.')).getByRole('button', {
        name: 'Anulează',
      }),
    );
    await user.click(await screen.findByRole('button', { name: 'Anulează mentenanța' }));

    expect(
      await screen.findByText('Mentenanța a fost anulată; utilizatorii afectați au fost anunțați.'),
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([input]) => input === '/api/resources/7/maintenance/40/cancel'),
    ).toBe(true);
  });

  it('încheie acum o mentenanță în curs', async () => {
    const user = userEvent.setup();
    mockApi(
      routes([
        [
          'POST',
          '/api/resources/7/maintenance/41/end',
          () => jsonResponse({ ...ACTIVE, status: 'ENDED' }),
        ],
      ]),
    );
    renderPage();

    await screen.findByText('Înlocuirea filamentului.');
    await user.click(
      within(row('Înlocuirea filamentului.')).getByRole('button', { name: 'Încheie acum' }),
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Încheie acum' }));

    expect(
      await screen.findByText('Mentenanța s-a încheiat, iar resursa este din nou activă.'),
    ).toBeInTheDocument();
  });

  it('modifică o mentenanță programată și arată confirmarea cu orele returnate', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(
      routes([['PUT', '/api/resources/7/maintenance/40', () => jsonResponse(RESULT)]]),
    );
    renderPage();

    await screen.findByText('Calibrarea anuală a detectorului EDS.');
    await user.click(
      within(row('Calibrarea anuală a detectorului EDS.')).getByRole('button', {
        name: 'Modifică',
      }),
    );
    expect(await screen.findByRole('heading', { name: /Modifică mentenanța/ })).toBeInTheDocument();
    const reason = screen.getByLabelText(/Motiv/);
    expect(reason).toHaveValue('Calibrarea anuală a detectorului EDS.');
    await user.clear(reason);
    await user.type(reason, 'Calibrarea anuală, extinsă.');
    await user.click(screen.getByRole('button', { name: 'Salvează modificarea' }));

    expect(await screen.findByText('Resursa a fost blocată')).toBeInTheDocument();
    expect(screen.getByText(/1 rezervări și cereri anulate, 2 h returnate/)).toBeInTheDocument();
    expect(screen.getByText('Ana Popescu')).toBeInTheDocument();
    expect(sentBody(fetchMock, 'PUT')).toMatchObject({
      workType: 'CALIBRATION',
      start: expect.stringMatching(/^2027-03-10T/) as string,
      reason: 'Calibrarea anuală, extinsă.',
      notifyByEmail: true,
    });
  });

  it('la 409 arată mentenanța existentă și propune extinderea ei', async () => {
    const user = userEvent.setup();
    const overlap = {
      title: 'Conflict',
      status: 409,
      code: 'MAINTENANCE_OVERLAP',
      detail: 'Intervalul se suprapune cu o mentenanță deja programată.',
      existingMaintenance: { ...SCHEDULED, id: 42, reason: 'Curățarea opticii.' },
    };
    const fetchMock = mockApi(
      routes([
        ['PUT', '/api/resources/7/maintenance/40', () => jsonResponse(overlap, 409)],
        ['PUT', '/api/resources/7/maintenance/42', () => jsonResponse(RESULT)],
      ]),
    );
    renderPage();

    await screen.findByText('Calibrarea anuală a detectorului EDS.');
    await user.click(
      within(row('Calibrarea anuală a detectorului EDS.')).getByRole('button', {
        name: 'Modifică',
      }),
    );
    await user.click(await screen.findByRole('button', { name: 'Salvează modificarea' }));
    expect(
      await screen.findByText('Intervalul se suprapune cu o mentenanță programată'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Curățarea opticii/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Extinde mentenanța existentă' }));
    await user.click(screen.getByRole('button', { name: 'Salvează modificarea' }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([input]) => input === '/api/resources/7/maintenance/42'),
      ).toBe(true);
    });
  });

  it('cine nu administrează resursa nu primește formularul', async () => {
    mockApi(routes([], { ...MIHAI, id: 7, name: 'Vlad Popa' }));
    renderPage();

    expect(await screen.findByText('Nu administrezi această resursă')).toBeInTheDocument();
  });
});
