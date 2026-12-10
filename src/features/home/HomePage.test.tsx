import { screen, waitFor, within } from '@testing-library/react';

import type {
  CurrentUser,
  DashboardSummary,
  ProjectBudget,
  ReservationSummary,
  Role,
} from '../../api/types';
import { jsonResponse, renderWithProviders } from '../../test/render';
import { isCheckInTime } from './checkIn';
import { HomePage } from './HomePage';

const NOW = '2026-12-10T10:00:00Z';

const PROJECT: ProjectBudget = {
  id: 1,
  title: 'Nanostructuri pentru senzori de gaz',
  team: { id: 1, name: 'Laboratorul de Nanomateriale' },
  budgetHours: 120,
  usedHours: 4,
  remainingHours: 116,
};

function reservation(id: number, start: string, end: string): ReservationSummary {
  return {
    id,
    resource: { id: 7, name: 'Microscop electronic SEM' },
    project: { id: 1, title: PROJECT.title },
    start,
    end,
    status: 'CONFIRMED',
  };
}

function summary(role: Role, sections: Partial<DashboardSummary> = {}): DashboardSummary {
  return {
    role,
    generatedAt: NOW,
    unreadNotifications: 0,
    myActivity: null,
    approvals: null,
    system: null,
    ...sections,
  };
}

const STUDENT = summary('STUDENT', {
  unreadNotifications: 2,
  myActivity: {
    upcomingReservations: [reservation(1050, '2026-12-11T08:00:00Z', '2026-12-11T10:00:00Z')],
    pendingRequests: 1,
    projects: [PROJECT],
  },
});

const COORDINATOR = summary('RESEARCHER', {
  myActivity: { upcomingReservations: [], pendingRequests: 0, projects: [PROJECT] },
  approvals: { awaitingMyDecision: 3, resourcesInMaintenance: [] },
});

const RESOURCE_ADMIN = summary('RESOURCE_ADMIN', {
  unreadNotifications: 1,
  approvals: {
    awaitingMyDecision: 1,
    resourcesInMaintenance: [{ id: 9, name: 'Microscop electronic TEM' }],
  },
});

const SYSTEM_ADMIN = summary('SYSTEM_ADMIN', {
  system: {
    activeUsers: 7,
    resourcesByStatus: { active: 4, maintenance: 1, faulty: 0 },
    reservationsThisWeek: 5,
  },
});

/** Răspunde la `/users/me`, `/users/me/dashboard` și `/health`; restul cererilor pică. */
function stubApi(dashboard: DashboardSummary | Response): ReturnType<typeof vi.fn> {
  const me: CurrentUser = {
    id: 3,
    name: 'Ana Popescu',
    email: 'ana.popescu@student.usv.ro',
    role: dashboard instanceof Response ? 'STUDENT' : dashboard.role,
    twoFactorEnabled: false,
    teams: [],
  };
  const fetchMock = vi.fn((url: string) => {
    if (url === '/api/users/me/dashboard') {
      return Promise.resolve(dashboard instanceof Response ? dashboard : jsonResponse(dashboard));
    }
    if (url === '/api/users/me') {
      return Promise.resolve(jsonResponse(me));
    }
    if (url === '/api/health') {
      return Promise.resolve(jsonResponse({ status: 'ok', database: 'ok' }));
    }
    return Promise.reject(new Error(`Cerere neașteptată: ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function element(cy: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-cy="${cy}"]`);
  if (found === null) {
    throw new Error(`Elementul ${cy} lipsește.`);
  }
  return found;
}

/** Așteaptă grila cardurilor (după răspunsul la `/users/me/dashboard`). */
function grid(): Promise<HTMLElement> {
  return waitFor(() => element('dashboard'));
}

async function card(cy: string): Promise<HTMLElement> {
  await grid();
  return element(cy);
}

function cardTitles(): string[] {
  return within(element('dashboard'))
    .getAllByRole('heading', { level: 4 })
    .map((heading) => heading.textContent);
}

describe('HomePage (dashboard-ul pe rol)', () => {
  it('cere rezumatul și salută utilizatorul curent', async () => {
    const fetchMock = stubApi(STUDENT);

    renderWithProviders(<HomePage />);

    expect(await screen.findByText('Bine ai venit, Ana Popescu')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/users/me/dashboard', expect.anything());
  });

  it('studentul vede rezervările, cererile, proiectele și notificările', async () => {
    stubApi(STUDENT);

    renderWithProviders(<HomePage />);

    await grid();
    expect(cardTitles()).toEqual([
      'Rezervările următoare',
      'Cererile mele în așteptare',
      'Bugetul proiectelor',
      'Notificări',
    ]);
    const upcoming = await card('dashboard-upcoming');
    expect(
      within(upcoming).getByRole('link', { name: 'Microscop electronic SEM' }),
    ).toHaveAttribute('href', '/catalog/7');
    expect(within(upcoming).getByRole('link', { name: 'Toate rezervările mele' })).toHaveAttribute(
      'href',
      '/reservations',
    );
    expect(within(await card('dashboard-pending')).getByText('1')).toBeInTheDocument();
    expect(
      within(await card('dashboard-pending')).getByText('cerere în așteptare'),
    ).toBeInTheDocument();
    expect(screen.getByText('116 h rămase din 120 h')).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', { name: `Bugetul proiectului ${PROJECT.title}` }),
    ).toHaveAttribute('aria-valuenow', String((4 / 120) * 100));
    expect(
      within(await card('dashboard-notifications')).getByText('notificări necitite'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Starea backend-ului')).not.toBeInTheDocument();
  });

  it('coordonatorul vede și cererile care așteaptă decizia lui', async () => {
    stubApi(COORDINATOR);

    renderWithProviders(<HomePage />);

    await grid();
    expect(cardTitles()).toEqual([
      'Rezervările următoare',
      'Cererile mele în așteptare',
      'Bugetul proiectelor',
      'Cereri de aprobat',
      'Resurse în mentenanță',
      'Notificări',
    ]);
    expect(within(await card('dashboard-approvals')).getByText('3')).toBeInTheDocument();
  });

  it('administratorul de resursă vede cererile de decis și resursele în mentenanță', async () => {
    stubApi(RESOURCE_ADMIN);

    renderWithProviders(<HomePage />);

    await grid();
    expect(cardTitles()).toEqual(['Cereri de aprobat', 'Resurse în mentenanță', 'Notificări']);
    const maintenance = await card('dashboard-maintenance');
    expect(
      within(maintenance).getByRole('link', { name: 'Microscop electronic TEM' }),
    ).toHaveAttribute('href', '/catalog/9');
    expect(screen.queryByText('Starea backend-ului')).not.toBeInTheDocument();
  });

  it('administratorul de sistem vede cifrele generale și starea serverului', async () => {
    stubApi(SYSTEM_ADMIN);

    renderWithProviders(<HomePage />);

    await grid();
    expect(cardTitles()).toEqual(['Notificări', 'Pe scurt']);
    const system = await card('dashboard-system');
    expect(within(system).getByText('7')).toBeInTheDocument();
    expect(within(system).getByText('5')).toBeInTheDocument();
    expect(within(system).getByText('1 în mentenanță')).toBeInTheDocument();
    expect(within(system).getByRole('link', { name: 'Administrează resursele' })).toHaveAttribute(
      'href',
      '/resources',
    );
    expect(await screen.findByText('Baza de date conectată')).toBeInTheDocument();
  });

  it('un card fără date rămâne pe pagină, cu un mesaj scurt', async () => {
    stubApi(
      summary('RESEARCHER', {
        myActivity: { upcomingReservations: [], pendingRequests: 0, projects: [] },
        approvals: { awaitingMyDecision: 0, resourcesInMaintenance: [] },
      }),
    );

    renderWithProviders(<HomePage />);

    expect(
      await screen.findByText('Nu ai rezervări confirmate în perioada următoare.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Nu ai cereri care așteaptă aprobarea.')).toBeInTheDocument();
    expect(
      screen.getByText('Nu faci parte din niciun proiect cu buget de ore.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Nicio cerere nu așteaptă decizia ta.')).toBeInTheDocument();
    expect(
      screen.getByText('Nicio resursă administrată de tine nu e în mentenanță.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Nu ai notificări necitite.')).toBeInTheDocument();
    expect(cardTitles()).toHaveLength(6);
  });

  it('arată butonul de check-in doar pentru rezervarea care a început', async () => {
    stubApi(
      summary('STUDENT', {
        myActivity: {
          upcomingReservations: [
            reservation(1, '2026-12-10T09:30:00Z', '2026-12-10T11:00:00Z'),
            reservation(2, '2026-12-10T12:00:00Z', '2026-12-10T14:00:00Z'),
          ],
          pendingRequests: 0,
          projects: [],
        },
      }),
    );

    renderWithProviders(<HomePage />);

    const upcoming = await card('dashboard-upcoming');
    const checkIn = within(upcoming).getAllByRole('link', { name: 'Check-in' });
    expect(checkIn).toHaveLength(1);
    expect(checkIn[0]).toHaveAttribute('href', '/reservations');
  });

  it('arată eroarea dacă rezumatul nu se poate încărca', async () => {
    stubApi(
      jsonResponse(
        {
          title: 'Internal Server Error',
          status: 500,
          code: 'INTERNAL',
          detail: 'Eroare internă.',
        },
        500,
      ),
    );

    renderWithProviders(<HomePage />);

    expect(await screen.findByText('Rezumatul nu a putut fi încărcat')).toBeInTheDocument();
    expect(screen.getByText('Eroare internă.')).toBeInTheDocument();
  });
});

describe('isCheckInTime', () => {
  const item = reservation(1, '2026-12-10T10:00:00Z', '2026-12-10T12:00:00Z');

  it('e adevărat de la începutul rezervării până la sfârșitul ei', () => {
    expect(isCheckInTime(item, '2026-12-10T09:59:59Z')).toBe(false);
    expect(isCheckInTime(item, '2026-12-10T10:00:00Z')).toBe(true);
    expect(isCheckInTime(item, '2026-12-10T11:59:59Z')).toBe(true);
    expect(isCheckInTime(item, '2026-12-10T12:00:00Z')).toBe(false);
  });
});
