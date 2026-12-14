// Datele și API-ul simulat pentru testele paginilor de echipe, după `rrm-backend/db/seed.sql`.

import type { Mock } from 'vitest';

import type {
  CurrentUser,
  ProjectBudget,
  TeamDetail,
  UserAccount,
  UserAccountPage,
} from '../../api/types';
import { jsonResponse } from '../../test/render';

export type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;
export type Route = [method: string, path: string, respond: (init?: RequestInit) => Response];

const NANO = { id: 1, name: 'Laboratorul de Nanomateriale' };
const ANDREI = { id: 2, name: 'Andrei Rusu', email: 'andrei.rusu@usv.ro' };

/** Profilul utilizatorului curent pentru rolul dat (id-urile din datele de test). */
export function me(id: number, role: CurrentUser['role'], name: string): CurrentUser {
  return { id, name, email: `${String(id)}@usv.ro`, role, twoFactorEnabled: false, teams: [] };
}

export const COORDINATOR_ANDREI = me(2, 'RESEARCHER', 'Andrei Rusu');
export const STUDENT_ANA: CurrentUser = {
  ...me(3, 'STUDENT', 'Ana Popescu'),
  teams: [{ ...NANO, coordinator: ANDREI }],
};
export const ADMIN_ELENA = me(1, 'SYSTEM_ADMIN', 'Elena Marin');

export function project(id: number, title: string, budget: number, used: number): ProjectBudget {
  return {
    id,
    title,
    team: NANO,
    budgetHours: budget,
    usedHours: used,
    remainingHours: budget - used,
  };
}

export const NANO_TEAM: TeamDetail = {
  ...NANO,
  coordinator: ANDREI,
  createdAt: '2026-10-01T08:00:00Z',
  members: [
    { user: ANDREI, role: 'RESEARCHER', coordinator: true, joinedAt: '2026-10-01T08:00:00Z' },
    {
      user: { id: 3, name: 'Ana Popescu', email: 'ana.popescu@student.usv.ro' },
      role: 'STUDENT',
      coordinator: false,
      joinedAt: '2026-10-02T08:00:00Z',
    },
  ],
  projects: [
    project(1, 'Nanostructuri pentru senzori de gaz', 120, 12),
    project(2, 'Filme subțiri de ZnO', 60, 54),
  ],
};

export const RADU: UserAccount = {
  id: 6,
  name: 'Radu Stan',
  email: 'radu.stan@usv.ro',
  role: 'RESEARCHER',
  isActive: true,
  twoFactorEnabled: null,
  teams: [],
  createdAt: '2026-10-01T08:00:00Z',
};

export function usersPage(users: UserAccount[]): UserAccountPage {
  return {
    content: users,
    page: { page: 0, size: 10, totalElements: users.length, totalPages: 1 },
  };
}

/** Simulează API-ul: fiecare rută are metoda, calea fără query string și răspunsul. */
export function mockApi(routes: Route[]): Mock<FetchFn> {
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

/** Corpul JSON al primului apel cu metoda dată. */
export function sentBody(fetchMock: Mock<FetchFn>, method: string): unknown {
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === method);
  const body = call?.[1]?.body;
  return typeof body === 'string' ? JSON.parse(body) : undefined;
}
