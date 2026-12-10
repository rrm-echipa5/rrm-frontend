import { http, HttpResponse } from 'msw';

import type {
  ApproverActivity,
  DashboardSummary,
  MyActivity,
  ReservationStatus,
  ReservationSummary,
  SystemOverview,
} from '../api/types';
import { catalogMoment } from './mockClock';
import { allReservations, allResources, currentUser, findResource } from './mockDb';
import { myProjects } from './projectMocks';
import { resourceStatus } from './resourceMocks';
import { SEED_USERS, type SeedUser } from './seedData';
import type { SeedReservation } from './seedReservations';
import { SEED_PROJECTS, SEED_TEAMS } from './seedTeams';

const PENDING: ReservationStatus[] = ['PENDING', 'PENDING_ADMIN'];
const NOT_COUNTED_THIS_WEEK: ReservationStatus[] = ['REJECTED', 'CANCELLED', 'AUTO_CANCELLED'];

function toSummary(reservation: SeedReservation): ReservationSummary {
  const project = SEED_PROJECTS.find((candidate) => candidate.id === reservation.projectId);
  return {
    id: reservation.id,
    resource: {
      id: reservation.resourceId,
      name:
        findResource(reservation.resourceId)?.name ?? `Resursa ${String(reservation.resourceId)}`,
    },
    project: { id: reservation.projectId, title: project?.title ?? '' },
    start: reservation.start,
    end: reservation.end,
    status: reservation.status,
  };
}

function myActivity(user: SeedUser, now: Date): MyActivity {
  const mine = allReservations().filter((item) => item.requesterId === user.id);
  return {
    upcomingReservations: mine
      .filter((item) => item.status === 'CONFIRMED' && new Date(item.end) > now)
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
      .slice(0, 5)
      .map(toSummary),
    pendingRequests: mine.filter((item) => PENDING.includes(item.status)).length,
    projects: myProjects(user.id),
  };
}

function coordinatedProjectIds(userId: number): Set<number> {
  const teams = new Set(
    SEED_TEAMS.filter((team) => team.coordinatorId === userId).map((team) => team.id),
  );
  return new Set(
    SEED_PROJECTS.filter((project) => teams.has(project.teamId)).map((project) => project.id),
  );
}

/** Ca în backend: coordonatorul decide în etapa `PENDING`, administratorul resursei în `PENDING_ADMIN`. */
function approvals(user: SeedUser, now: Date): ApproverActivity | null {
  const projects = coordinatedProjectIds(user.id);
  if (user.role !== 'RESOURCE_ADMIN' && !(user.role === 'RESEARCHER' && projects.size > 0)) {
    return null;
  }
  const awaiting = allReservations().filter(
    (item) =>
      (item.status === 'PENDING' && projects.has(item.projectId)) ||
      (item.status === 'PENDING_ADMIN' &&
        findResource(item.resourceId)?.administratorId === user.id),
  );
  return {
    awaitingMyDecision: awaiting.length,
    resourcesInMaintenance: allResources()
      .filter(
        (resource) =>
          resource.administratorId === user.id && resourceStatus(resource, now) === 'MAINTENANCE',
      )
      .map((resource) => ({ id: resource.id, name: resource.name })),
  };
}

function weekStart(now: Date): Date {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  // Luni este prima zi a săptămânii (getDay: duminică = 0).
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function system(now: Date): SystemOverview {
  const statuses = allResources().map((resource) => resourceStatus(resource, now));
  const from = weekStart(now);
  const to = new Date(from);
  to.setDate(to.getDate() + 7);
  return {
    activeUsers: SEED_USERS.length,
    resourcesByStatus: {
      active: statuses.filter((status) => status === 'ACTIVE').length,
      maintenance: statuses.filter((status) => status === 'MAINTENANCE').length,
      faulty: statuses.filter((status) => status === 'FAULTY').length,
    },
    reservationsThisWeek: allReservations().filter((item) => {
      const start = new Date(item.start);
      return start >= from && start < to && !NOT_COUNTED_THIS_WEEK.includes(item.status);
    }).length,
  };
}

/**
 * `GET /users/me/dashboard` (KAN-226) din datele mock. Mock-ul nu are notificări, deci
 * `unreadNotifications` e mereu 0.
 */
export function dashboardSummary(now: Date): DashboardSummary {
  const user = currentUser();
  const requester = user.role === 'STUDENT' || user.role === 'RESEARCHER';
  return {
    role: user.role,
    generatedAt: now.toISOString(),
    unreadNotifications: 0,
    myActivity: requester ? myActivity(user, now) : null,
    approvals: approvals(user, now),
    system: user.role === 'SYSTEM_ADMIN' ? system(now) : null,
  };
}

export const dashboardHandlers = [
  http.get('/api/users/me/dashboard', () => HttpResponse.json(dashboardSummary(catalogMoment()))),
];
