import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type {
  CurrentUser,
  ProjectHoursReport,
  ResourceCategory,
  ResourceUsageReport,
} from '../../api/types';
import { jsonResponse, renderWithProviders } from '../../test/render';
import { ReportsPage } from './ReportsPage';

// jsdom nu calculează dimensiuni, deci graficul real (recharts) ar avea 0 px și ar scrie avertismente.
// Mock-ul arată doar etichetele și valorile primite, ca testul să verifice datele graficului.
vi.mock('@mantine/charts', () => {
  function FakeBarChart({ data }: { data: { week: string; bookedHours: number }[] }) {
    return (
      <ul data-cy="usage-chart">
        {data.map((point) => (
          <li key={point.week}>{`${point.week}: ${String(point.bookedHours)}`}</li>
        ))}
      </ul>
    );
  }
  return { BarChart: FakeBarChart };
});

const FROM = '2026-11-01T00:00:00+02:00';
const TO = '2026-12-01T00:00:00+02:00';

const USAGE: ResourceUsageReport = {
  from: FROM,
  to: TO,
  totalBookedHours: 14.5,
  totalAvailableHours: 1440,
  averageUtilizationRate: 0.0101,
  totalConfirmedCount: 4,
  totalNoShowCount: 1,
  overallNoShowRate: 0.25,
  resources: [
    {
      resourceId: 7,
      resourceName: 'Microscop electronic SEM',
      categoryId: 1,
      categoryName: 'Echipamente hardware',
      bookedHours: 14.5,
      maintenanceHours: 0,
      availableHours: 720,
      utilizationRate: 0.0201,
      confirmedCount: 4,
      noShowCount: 1,
      noShowRate: 0.25,
    },
  ],
  weeklySeries: [
    { weekStart: '2026-11-02', bookedHours: 6, reservationsCount: 2, noShowCount: 0 },
    { weekStart: '2026-11-16', bookedHours: 8.5, reservationsCount: 2, noShowCount: 1 },
  ],
};

const HOURS: ProjectHoursReport = {
  from: FROM,
  to: TO,
  totalBudgetHours: 180,
  totalPeriodHours: 10,
  totalUsedHours: 150,
  totalRemainingHours: 30,
  teams: [
    {
      teamId: 1,
      teamName: 'Laboratorul de Nanomateriale',
      totalBudgetHours: 180,
      totalPeriodHours: 10,
      totalUsedHours: 150,
      totalRemainingHours: 30,
      projects: [
        {
          projectId: 1,
          projectTitle: 'Nanostructuri pentru senzori de gaz',
          budgetHours: 120,
          periodHours: 10,
          usedHours: 130,
          remainingHours: -10,
          reservationsCount: 3,
        },
      ],
    },
  ],
};

const CATEGORIES: ResourceCategory[] = [
  { id: 1, code: 'HARDWARE', name: 'Echipamente hardware' },
  { id: 2, code: 'HPC', name: 'Calcul de înaltă performanță' },
];

const NANO = { id: 1, name: 'Laboratorul de Nanomateriale', coordinator: { id: 2, name: 'A' } };

const USERS = {
  admin: {
    id: 1,
    name: 'Elena',
    email: 'e@usv.ro',
    role: 'SYSTEM_ADMIN',
    twoFactorEnabled: true,
    teams: [],
  },
  resourceAdmin: {
    id: 4,
    name: 'Mihai',
    email: 'm@usv.ro',
    role: 'RESOURCE_ADMIN',
    twoFactorEnabled: false,
    teams: [],
  },
  coordinator: {
    id: 2,
    name: 'Andrei',
    email: 'a@usv.ro',
    role: 'RESEARCHER',
    twoFactorEnabled: true,
    teams: [NANO],
  },
  member: {
    id: 6,
    name: 'Radu',
    email: 'r@usv.ro',
    role: 'RESEARCHER',
    twoFactorEnabled: false,
    teams: [NANO],
  },
} satisfies Record<string, CurrentUser>;

/** Răspunde la profil, categorii și rapoarte; orice altă cerere pică. */
function stubApi(
  user: CurrentUser,
  usage: Response = jsonResponse(USAGE),
): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn((url: string) => {
    if (url === '/api/users/me') {
      return Promise.resolve(jsonResponse(user));
    }
    if (url === '/api/resource-categories') {
      return Promise.resolve(jsonResponse(CATEGORIES));
    }
    if (url.startsWith('/api/reports/') && url.includes('format=')) {
      const headers = {
        'Content-Disposition': 'attachment; filename="rrm-utilizare-2026-11.xlsx"',
      };
      return Promise.resolve(new Response('xlsx', { status: 200, headers }));
    }
    if (url.startsWith('/api/reports/resource-usage?')) {
      return Promise.resolve(usage.clone());
    }
    if (url.startsWith('/api/reports/project-hours?')) {
      return Promise.resolve(jsonResponse(HOURS));
    }
    return Promise.reject(new Error(`Cerere neașteptată: ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function requested(fetchMock: ReturnType<typeof vi.fn>, prefix: string): URLSearchParams[] {
  return fetchMock.mock.calls
    .map((call) => String(call[0]))
    .filter((url) => url.startsWith(prefix))
    .map((url) => new URLSearchParams(url.split('?')[1]));
}

/** Elementul cu `data-cy` dat; aruncă dacă lipsește (folosit în `waitFor`). */
function element(cy: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-cy="${cy}"]`);
  if (found === null) {
    throw new Error(`Elementul ${cy} lipsește.`);
  }
  return found;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-18T10:00:00+02:00'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ReportsPage', () => {
  it('administratorul de sistem vede luna curentă, cu ambele secțiuni și cifrele din backend', async () => {
    const fetchMock = stubApi(USERS.admin);

    renderWithProviders(<ReportsPage />);

    const table = await waitFor(() => element('usage-table'));
    expect(within(table).getByText('Microscop electronic SEM')).toBeInTheDocument();
    expect(within(table).getByText('14,5 h')).toBeInTheDocument();
    expect(within(table).getByText(/^1 din 4 \(25\s?%\)$/)).toBeInTheDocument();
    expect(screen.getByText('Perioada: 01.11.2026 – 30.11.2026')).toBeInTheDocument();
    expect(
      within(element('usage-chart'))
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['săpt. 02.11: 6', 'săpt. 16.11: 8.5']);
    expect(await screen.findByText('Laboratorul de Nanomateriale')).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', { name: /Nanostructuri.*100% din buget/ }),
    ).toBeInTheDocument();

    const [query] = requested(fetchMock, '/api/reports/resource-usage?');
    expect(query?.get('from')).toBe(FROM);
    expect(query?.get('to')).toBe(TO);
    expect(requested(fetchMock, '/api/reports/project-hours?')).toHaveLength(1);
  });

  it('administratorul de resurse nu vede și nu cere orele pe proiecte (403 în backend)', async () => {
    const fetchMock = stubApi(USERS.resourceAdmin);

    renderWithProviders(<ReportsPage />);

    expect(await screen.findByText('Microscop electronic SEM')).toBeInTheDocument();
    expect(screen.queryByText('Orele pe proiecte')).not.toBeInTheDocument();
    expect(requested(fetchMock, '/api/reports/project-hours')).toHaveLength(0);
  });

  it('coordonatorul vede ambele secțiuni, iar un membru obișnuit primește acces refuzat', async () => {
    stubApi(USERS.coordinator);
    const { unmount } = renderWithProviders(<ReportsPage />);
    expect(await screen.findByText('Orele pe proiecte')).toBeInTheDocument();
    unmount();

    const fetchMock = stubApi(USERS.member);
    renderWithProviders(<ReportsPage />);
    expect(await screen.findByText('Acces refuzat')).toBeInTheDocument();
    expect(requested(fetchMock, '/api/reports/')).toHaveLength(0);
  });

  it('ultimele 3 luni și filtrul de categorie schimbă cererea', async () => {
    const user = userEvent.setup();
    const fetchMock = stubApi(USERS.admin);
    renderWithProviders(<ReportsPage />);
    await screen.findByText('Microscop electronic SEM');

    await user.click(screen.getByText('Ultimele 3 luni'));
    await waitFor(() => {
      expect(requested(fetchMock, '/api/reports/resource-usage?').at(-1)?.get('from')).toBe(
        '2026-09-01T00:00:00+03:00',
      );
    });

    await user.click(screen.getByRole('combobox', { name: 'Categoria resursei' }));
    await user.click(await screen.findByRole('option', { name: 'Calcul de înaltă performanță' }));
    await waitFor(() => {
      expect(requested(fetchMock, '/api/reports/resource-usage?').at(-1)?.get('categoryId')).toBe(
        '2',
      );
    });
  });

  it('intervalul ales cere întâi ambele zile', async () => {
    const user = userEvent.setup();
    stubApi(USERS.admin);
    renderWithProviders(<ReportsPage />);
    await screen.findByText('Microscop electronic SEM');

    await user.click(screen.getByText('Interval ales'));

    expect(screen.getByText(/Alege prima și ultima zi a intervalului/)).toBeInTheDocument();
    expect(screen.queryByText('Utilizarea resurselor')).not.toBeInTheDocument();
  });

  it('„Export Excel” descarcă fișierul cu numele trimis de server, pentru aceleași filtre', async () => {
    const user = userEvent.setup();
    const createUrl = vi.fn(() => 'blob:raport');
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: createUrl, revokeObjectURL: vi.fn() }),
    );
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const fetchMock = stubApi(USERS.admin);
    renderWithProviders(<ReportsPage />);
    await screen.findByText('Microscop electronic SEM');

    await user.click(
      within(element('resource-usage')).getByRole('button', { name: 'Export Excel' }),
    );

    await waitFor(() => {
      expect(click).toHaveBeenCalledTimes(1);
    });
    const anchor = click.mock.contexts[0] as HTMLAnchorElement;
    expect(anchor.download).toBe('rrm-utilizare-2026-11.xlsx');
    const exportQuery = requested(fetchMock, '/api/reports/resource-usage?').find((q) =>
      q.has('format'),
    );
    expect(exportQuery?.get('format')).toBe('xlsx');
    expect(exportQuery?.get('from')).toBe(FROM);
  });

  it('arată mesajul serverului când raportul nu se poate încărca', async () => {
    const forbidden = {
      title: 'Forbidden',
      status: 403,
      code: 'FORBIDDEN',
      detail: 'Nu ai acces la rapoarte.',
    };
    stubApi(USERS.admin, jsonResponse(forbidden, 403));

    renderWithProviders(<ReportsPage />);

    expect(await screen.findByText('Nu ai acces la rapoarte.')).toBeInTheDocument();
  });
});
