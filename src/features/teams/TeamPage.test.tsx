import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route as RouterRoute, Routes } from 'react-router';

import type { CurrentUser } from '../../api/types';
import { jsonResponse, renderWithProviders } from '../../test/render';
import { TeamPage } from './TeamPage';
import {
  ADMIN_ELENA,
  COORDINATOR_ANDREI,
  mockApi,
  NANO_TEAM,
  project,
  RADU,
  type Route,
  sentBody,
  STUDENT_ANA,
  usersPage,
} from './teamTestData';

function sentJson(init: RequestInit | undefined): unknown {
  return typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined;
}

function teamRoutes(user: CurrentUser, extra: Route[] = []): Route[] {
  return [
    ...extra,
    ['GET', '/api/users/me', () => jsonResponse(user)],
    ['GET', '/api/teams/1', () => jsonResponse(NANO_TEAM)],
  ];
}

function renderTeamPage(): void {
  renderWithProviders(
    <Routes>
      <RouterRoute path="/teams/:teamId" element={<TeamPage />} />
    </Routes>,
    { route: '/teams/1' },
  );
}

describe('TeamPage', () => {
  it('afișează coordonatorul, membrii cu rolul lor și bugetele proiectelor', async () => {
    mockApi(teamRoutes(STUDENT_ANA));

    renderTeamPage();

    expect(
      await screen.findByRole('heading', { name: 'Laboratorul de Nanomateriale' }),
    ).toBeInTheDocument();
    const members = screen.getByRole('table');
    const andrei = within(members).getByText('Andrei Rusu').closest('tr');
    expect(within(andrei!).getByText('Coordonator')).toBeInTheDocument();
    expect(within(andrei!).getByText('Cercetător')).toBeInTheDocument();
    expect(within(members).getByText('Student')).toBeInTheDocument();
    expect(screen.getByText(/12 h folosite din 120 h · rămân 108 h/)).toBeInTheDocument();
    expect(screen.getByText(/54 h folosite din 60 h · rămân 6 h/)).toBeInTheDocument();
  });

  it('un membru care nu e coordonator nu vede butoanele de modificare', async () => {
    mockApi(teamRoutes(STUDENT_ANA));

    renderTeamPage();

    await screen.findByText('Filme subțiri de ZnO');
    expect(screen.queryByRole('button', { name: 'Adaugă membru' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Adaugă proiect' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Scoate pe/ })).not.toBeInTheDocument();
  });

  it('coordonatorul nu se poate scoate singur din echipă', async () => {
    mockApi(teamRoutes(COORDINATOR_ANDREI));

    renderTeamPage();

    expect(
      await screen.findByRole('button', { name: 'Scoate pe Ana Popescu din echipă' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Scoate pe Andrei Rusu din echipă' }),
    ).not.toBeInTheDocument();
  });

  it('coordonatorul adaugă un proiect cu buget de ore', async () => {
    const user = userEvent.setup();
    const created = project(4, 'Senzori de umiditate', 80, 0);
    const fetchMock = mockApi(
      teamRoutes(COORDINATOR_ANDREI, [
        ['POST', '/api/teams/1/projects', () => jsonResponse(created, 201)],
      ]),
    );
    renderTeamPage();

    await user.click(await screen.findByRole('button', { name: 'Adaugă proiect' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Titlu/), 'Senzori de umiditate');
    const budget = within(dialog).getByLabelText(/Bugetul de ore/);
    await user.clear(budget);
    await user.type(budget, '80');
    await user.click(within(dialog).getByRole('button', { name: 'Adaugă proiectul' }));

    expect(
      await screen.findByText('Proiectul „Senzori de umiditate” a fost adăugat.'),
    ).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST')).toEqual({
      title: 'Senzori de umiditate',
      budgetHours: 80,
    });
  });

  it('nu trimite un proiect fără titlu', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(teamRoutes(COORDINATOR_ANDREI));
    renderTeamPage();

    await user.click(await screen.findByRole('button', { name: 'Adaugă proiect' }));
    await user.click(await screen.findByRole('button', { name: 'Adaugă proiectul' }));

    expect(
      await screen.findByText('Titlul trebuie să aibă cel puțin 2 caractere.'),
    ).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
  });

  it('mărește bugetul proiectului 2 și afișează eroarea sub orele consumate', async () => {
    const user = userEvent.setup();
    const belowUsed = {
      title: 'Unprocessable Entity',
      status: 422,
      code: 'BUDGET_BELOW_USED',
      detail: 'Bugetul nu poate fi mai mic decât orele deja consumate (54).',
    };
    let attempt = 0;
    const fetchMock = mockApi(
      teamRoutes(COORDINATOR_ANDREI, [
        [
          'PUT',
          '/api/projects/2',
          () => {
            attempt += 1;
            return attempt === 1
              ? jsonResponse(belowUsed, 422)
              : jsonResponse(project(2, 'Filme subțiri de ZnO', 90, 54));
          },
        ],
      ]),
    );
    renderTeamPage();

    await user.click(
      await screen.findByRole('button', { name: 'Modifică proiectul Filme subțiri de ZnO' }),
    );
    const dialog = await screen.findByRole('dialog');
    const budget = within(dialog).getByLabelText(/Bugetul de ore/);
    await user.clear(budget);
    await user.type(budget, '40');
    await user.click(within(dialog).getByRole('button', { name: 'Salvează' }));
    expect(await within(dialog).findByText(belowUsed.detail)).toBeInTheDocument();

    await user.clear(budget);
    await user.type(budget, '90');
    await user.click(within(dialog).getByRole('button', { name: 'Salvează' }));

    expect(
      await screen.findByText('Proiectul „Filme subțiri de ZnO” a fost modificat.'),
    ).toBeInTheDocument();
    const puts = fetchMock.mock.calls.filter(([, init]) => init?.method === 'PUT');
    expect(puts.map(([, init]) => sentJson(init))).toEqual([
      { title: 'Filme subțiri de ZnO', budgetHours: 40 },
      { title: 'Filme subțiri de ZnO', budgetHours: 90 },
    ]);
  });

  it('coordonatorul scoate un membru după confirmare', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(
      teamRoutes(COORDINATOR_ANDREI, [
        ['DELETE', '/api/teams/1/members/3', () => jsonResponse(null, 204)],
      ]),
    );
    renderTeamPage();

    await user.click(
      await screen.findByRole('button', { name: 'Scoate pe Ana Popescu din echipă' }),
    );
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false);
    await user.click(await screen.findByRole('button', { name: 'Scoate din echipă' }));

    expect(
      await screen.findByText(
        'Ana Popescu nu mai face parte din echipa „Laboratorul de Nanomateriale”.',
      ),
    ).toBeInTheDocument();
  });

  it('administratorul de sistem adaugă un membru căutat după nume', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(
      teamRoutes(ADMIN_ELENA, [
        ['GET', '/api/users', () => jsonResponse(usersPage([RADU]))],
        [
          'POST',
          '/api/teams/1/members',
          () =>
            jsonResponse(
              { user: RADU, role: 'RESEARCHER', coordinator: false, joinedAt: '2026-12-10' },
              201,
            ),
        ],
      ]),
    );
    renderTeamPage();

    await user.click(await screen.findByRole('button', { name: 'Adaugă membru' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByRole('combobox', { name: 'Student sau cercetător' }),
      'Radu',
    );
    await user.click(await screen.findByRole('option', { name: /Radu Stan/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Adaugă în echipă' }));

    expect(
      await screen.findByText('Radu Stan a fost adăugat în echipa „Laboratorul de Nanomateriale”.'),
    ).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST')).toEqual({ userId: 6 });
    const search = fetchMock.mock.calls.find(([input]) => input.startsWith('/api/users?'));
    const params = new URLSearchParams(search?.[0].split('?')[1]);
    expect(params.get('q')).toBe('Radu');
    expect(params.getAll('role')).toEqual(['STUDENT', 'RESEARCHER']);
    expect(params.get('active')).toBe('true');
  });

  it('afișează accesul refuzat pentru cine nu e membru al echipei', async () => {
    const denied = {
      title: 'Forbidden',
      status: 403,
      code: 'ACCESS_DENIED',
      detail: 'Doar membrii echipei pot vedea echipa.',
    };
    mockApi([
      ['GET', '/api/users/me', () => jsonResponse(STUDENT_ANA)],
      ['GET', '/api/teams/1', () => jsonResponse(denied, 403)],
    ]);

    renderTeamPage();

    expect(await screen.findByText('Acces refuzat')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(denied.detail)).toBeInTheDocument();
    });
  });
});
