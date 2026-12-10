import type { DashboardSummary } from '../api/types';
import { startMockServer } from '../test/mockServer';

startMockServer();

async function dashboardOf(userId: number, now: string): Promise<DashboardSummary> {
  vi.stubEnv('VITE_MOCK_USER_ID', String(userId));
  vi.stubEnv('VITE_MOCK_NOW', now);
  const response = await fetch('/api/users/me/dashboard');
  expect(response.status).toBe(200);
  return (await response.json()) as DashboardSummary;
}

describe('handlerul mock pentru GET /users/me/dashboard', () => {
  it('studentul primește doar activitatea proprie', async () => {
    const body = await dashboardOf(3, '2026-11-09T09:00:00+02:00');

    expect(body.role).toBe('STUDENT');
    expect(body.approvals).toBeNull();
    expect(body.system).toBeNull();
    // 1042 (PENDING_ADMIN) e singura cerere a Anei care așteaptă.
    expect(body.myActivity?.pendingRequests).toBe(1);
    expect(body.myActivity?.projects.map((project) => project.id)).toEqual([1, 2]);
  });

  it('rezervările următoare sunt cele confirmate care nu s-au terminat', async () => {
    const before = await dashboardOf(5, '2026-11-10T09:00:00+02:00');
    const after = await dashboardOf(5, '2026-11-10T20:00:00+02:00');

    expect(before.myActivity?.upcomingReservations).toMatchObject([
      { id: 1043, resource: { id: 10 }, status: 'CONFIRMED' },
    ]);
    expect(after.myActivity?.upcomingReservations).toEqual([]);
  });

  it('coordonatorul echipei are și cererile PENDING ale proiectelor lui', async () => {
    const body = await dashboardOf(2, '2026-11-09T09:00:00+02:00');

    expect(body.myActivity).not.toBeNull();
    // 1048: PENDING, proiectul 2 din echipa coordonată de Andrei Rusu.
    expect(body.approvals).toEqual({ awaitingMyDecision: 1, resourcesInMaintenance: [] });
  });

  it('administratorul de resursă vede cererile PENDING_ADMIN și resursele în mentenanță', async () => {
    const body = await dashboardOf(4, '2026-11-20T10:00:00+02:00');

    expect(body.myActivity).toBeNull();
    expect(body.approvals).toEqual({
      awaitingMyDecision: 1,
      resourcesInMaintenance: [{ id: 7, name: 'Microscop electronic SEM' }],
    });
  });

  it('administratorul de sistem primește cifrele generale ale săptămânii', async () => {
    const body = await dashboardOf(1, '2026-11-12T09:00:00+02:00');

    expect(body.myActivity).toBeNull();
    expect(body.approvals).toBeNull();
    // Săptămâna 9-15 noiembrie: 1042, 1043, 1046, 1048; 1045 e respinsă.
    expect(body.system).toEqual({
      activeUsers: 7,
      resourcesByStatus: { active: 5, maintenance: 0, faulty: 0 },
      reservationsThisWeek: 4,
    });
  });
});
