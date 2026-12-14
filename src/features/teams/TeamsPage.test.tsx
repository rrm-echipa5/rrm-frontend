import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route as RouterRoute, Routes } from 'react-router';

import type { TeamSummaryPage } from '../../api/types';
import { jsonResponse, renderWithProviders } from '../../test/render';
import { TeamsPage } from './TeamsPage';
import {
  ADMIN_ELENA,
  COORDINATOR_ANDREI,
  mockApi,
  NANO_TEAM,
  RADU,
  sentBody,
  STUDENT_ANA,
  usersPage,
} from './teamTestData';

const TEAMS: TeamSummaryPage = {
  content: [
    {
      id: 1,
      name: 'Laboratorul de Nanomateriale',
      coordinator: { id: 2, name: 'Andrei Rusu' },
      membersCount: 3,
      projectsCount: 2,
    },
  ],
  page: { page: 0, size: 20, totalElements: 1, totalPages: 1 },
};

function renderTeamsPage(): void {
  renderWithProviders(
    <Routes>
      <RouterRoute path="/teams" element={<TeamsPage />} />
      <RouterRoute path="/teams/:teamId" element={<p>Pagina echipei</p>} />
    </Routes>,
    { route: '/teams' },
  );
}

describe('TeamsPage', () => {
  it('administratorul de sistem vede toate echipele, cu legătura spre fiecare', async () => {
    mockApi([
      ['GET', '/api/users/me', () => jsonResponse(ADMIN_ELENA)],
      ['GET', '/api/teams', () => jsonResponse(TEAMS)],
    ]);

    renderTeamsPage();

    const link = await screen.findByRole('link', { name: 'Laboratorul de Nanomateriale' });
    expect(link).toHaveAttribute('href', '/teams/1');
    const row = link.closest('tr');
    expect(within(row!).getByText('Andrei Rusu')).toBeInTheDocument();
  });

  it('administratorul de sistem creează o echipă și alege coordonatorul', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi([
      ['GET', '/api/users/me', () => jsonResponse(ADMIN_ELENA)],
      ['GET', '/api/teams', () => jsonResponse(TEAMS)],
      ['GET', '/api/users', () => jsonResponse(usersPage([RADU]))],
      [
        'POST',
        '/api/teams',
        () => jsonResponse({ ...NANO_TEAM, id: 3, name: 'Grupul de Robotică' }, 201),
      ],
    ]);
    renderTeamsPage();

    await user.click(await screen.findByRole('button', { name: 'Echipă nouă' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Numele echipei/), 'Grupul de Robotică');
    await user.click(within(dialog).getByRole('button', { name: 'Creează echipa' }));
    expect(await within(dialog).findByText('Alege coordonatorul echipei.')).toBeInTheDocument();

    await user.type(
      within(dialog).getByRole('combobox', { name: 'Coordonator (cercetător)' }),
      'Radu',
    );
    await user.click(await screen.findByRole('option', { name: /Radu Stan/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Creează echipa' }));

    expect(await screen.findByText('Pagina echipei')).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST')).toEqual({ name: 'Grupul de Robotică', coordinatorId: 6 });
  });

  it('un cercetător creează o echipă pe care o coordonează, fără să aleagă coordonatorul', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi([
      ['GET', '/api/users/me', () => jsonResponse(COORDINATOR_ANDREI)],
      ['GET', '/api/teams', () => jsonResponse(TEAMS)],
      ['POST', '/api/teams', () => jsonResponse({ ...NANO_TEAM, id: 3 }, 201)],
    ]);
    renderTeamsPage();

    await user.click(await screen.findByRole('button', { name: 'Echipă nouă' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByLabelText('Coordonator (cercetător)')).not.toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/Numele echipei/), 'Grupul de Optică');
    await user.click(within(dialog).getByRole('button', { name: 'Creează echipa' }));

    expect(await screen.findByText('Pagina echipei')).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST')).toEqual({ name: 'Grupul de Optică' });
  });

  it('afișează lângă nume eroarea 409 pentru o echipă cu nume folosit', async () => {
    const user = userEvent.setup();
    const conflict = {
      title: 'Conflict',
      status: 409,
      code: 'TEAM_NAME_EXISTS',
      detail: 'Există deja o echipă cu acest nume.',
    };
    mockApi([
      ['GET', '/api/users/me', () => jsonResponse(COORDINATOR_ANDREI)],
      ['GET', '/api/teams', () => jsonResponse(TEAMS)],
      ['POST', '/api/teams', () => jsonResponse(conflict, 409)],
    ]);
    renderTeamsPage();

    await user.click(await screen.findByRole('button', { name: 'Echipă nouă' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByLabelText(/Numele echipei/),
      'Laboratorul de Nanomateriale',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Creează echipa' }));

    expect(await within(dialog).findByText(conflict.detail)).toBeInTheDocument();
  });

  it('un student își vede echipele din profil, fără lista tuturor echipelor', async () => {
    const fetchMock = mockApi([['GET', '/api/users/me', () => jsonResponse(STUDENT_ANA)]]);

    renderTeamsPage();

    expect(
      await screen.findByRole('link', { name: 'Laboratorul de Nanomateriale' }),
    ).toHaveAttribute('href', '/teams/1');
    expect(screen.getByText('Coordonator: Andrei Rusu')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Echipă nouă' })).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([input]) => input.startsWith('/api/teams'))).toBe(false);
  });
});
