// Rapoartele în stratul mock (KAN-223), calculate din rezervările de test ca în backend
// (`app/modules/reports`): aceleași statusuri, aceleași roluri. Mentenanța nu scade orele
// disponibile aici; cifrele exacte vin doar de la backend.

import dayjs from 'dayjs';
import { http, HttpResponse } from 'msw';

import type {
  ProjectHoursReport,
  ReservationStatus,
  ResourceUsageItem,
  ResourceUsageReport,
  TeamProjectHours,
  WeeklyUsagePoint,
} from '../api/types';
import { allReservations, allResources, currentUser } from './mockDb';
import { projectBudget } from './projectMocks';
import { SEED_CATEGORIES } from './seedData';
import type { SeedReservation } from './seedReservations';
import { SEED_PROJECTS, SEED_TEAMS } from './seedTeams';

const BOOKED: ReservationStatus[] = ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'];

interface Period {
  from: string;
  to: string;
  start: number;
  end: number;
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function rate(part: number, total: number): number {
  return total <= 0 ? 0 : round(part / total, 4);
}

/** Orele rezervării care cad în perioadă. */
function overlapHours(item: SeedReservation, period: Period): number {
  const start = Math.max(Date.parse(item.start), period.start);
  const end = Math.min(Date.parse(item.end), period.end);
  return Math.max(0, end - start) / 3_600_000;
}

function readPeriod(url: URL): Period | null {
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  if (from === null || to === null || Date.parse(to) <= Date.parse(from)) {
    return null;
  }
  return { from, to, start: Date.parse(from), end: Date.parse(to) };
}

function coordinatedTeamIds(userId: number): Set<number> {
  return new Set(SEED_TEAMS.filter((team) => team.coordinatorId === userId).map((t) => t.id));
}

function projectTeam(projectId: number): number | undefined {
  return SEED_PROJECTS.find((project) => project.id === projectId)?.teamId;
}

/** Rezervările din perioadă pe care rolul curent le poate vedea, sau `null` pentru 403. */
function visibleReservations(period: Period): SeedReservation[] | null {
  const user = currentUser();
  const teams = coordinatedTeamIds(user.id);
  const adminOf = new Set(
    allResources()
      .filter((resource) => resource.administratorId === user.id)
      .map((resource) => resource.id),
  );
  const inPeriod = allReservations().filter((item) => overlapHours(item, period) > 0);
  if (user.role === 'SYSTEM_ADMIN') {
    return inPeriod;
  }
  if (user.role === 'RESOURCE_ADMIN') {
    return inPeriod.filter((item) => adminOf.has(item.resourceId));
  }
  if (user.role === 'RESEARCHER' && teams.size > 0) {
    return inPeriod.filter((item) => teams.has(projectTeam(item.projectId) ?? 0));
  }
  return null;
}

function usageItem(
  resourceId: number,
  items: SeedReservation[],
  period: Period,
): ResourceUsageItem {
  const resource = allResources().find((candidate) => candidate.id === resourceId);
  const category = SEED_CATEGORIES.find((candidate) => candidate.id === resource?.categoryId);
  const booked = items.filter((item) => BOOKED.includes(item.status));
  const bookedHours = round(booked.reduce((sum, item) => sum + overlapHours(item, period), 0));
  const availableHours = round((period.end - period.start) / 3_600_000);
  const noShowCount = items.filter((item) => item.status === 'AUTO_CANCELLED').length;
  return {
    resourceId,
    resourceName: resource?.name ?? `Resursa ${String(resourceId)}`,
    categoryId: category?.id ?? 0,
    categoryName: category?.name ?? '',
    bookedHours,
    maintenanceHours: 0,
    availableHours,
    utilizationRate: rate(bookedHours, availableHours),
    confirmedCount: booked.length,
    noShowCount,
    noShowRate: rate(noShowCount, booked.length),
  };
}

function weeklySeries(items: SeedReservation[], period: Period): WeeklyUsagePoint[] {
  const weeks = new Map<string, WeeklyUsagePoint>();
  for (const item of items) {
    const start = dayjs(item.start);
    const weekStart = start.subtract((start.day() + 6) % 7, 'day').format('YYYY-MM-DD');
    const point = weeks.get(weekStart) ?? {
      weekStart,
      bookedHours: 0,
      reservationsCount: 0,
      noShowCount: 0,
    };
    if (BOOKED.includes(item.status)) {
      point.bookedHours = round(point.bookedHours + overlapHours(item, period));
      point.reservationsCount += 1;
    } else if (item.status === 'AUTO_CANCELLED') {
      point.noShowCount += 1;
    }
    weeks.set(weekStart, point);
  }
  return [...weeks.values()].sort((a, b) => a.weekStart.localeCompare(b.weekStart));
}

/** `GET /reports/resource-usage` din datele de test. */
export function resourceUsageReport(
  period: Period,
  items: SeedReservation[],
  categoryId: number | null,
): ResourceUsageReport {
  const counted = items.filter(
    (item) => BOOKED.includes(item.status) || item.status === 'AUTO_CANCELLED',
  );
  const byResource = new Map<number, SeedReservation[]>();
  for (const item of counted) {
    byResource.set(item.resourceId, [...(byResource.get(item.resourceId) ?? []), item]);
  }
  const resources = [...byResource.entries()]
    .map(([resourceId, list]) => usageItem(resourceId, list, period))
    .filter((item) => categoryId === null || item.categoryId === categoryId);
  const shown = new Set(resources.map((item) => item.resourceId));
  const sum = (pick: (item: ResourceUsageItem) => number): number =>
    round(resources.reduce((total, item) => total + pick(item), 0));
  const confirmed = sum((item) => item.confirmedCount);
  const noShow = sum((item) => item.noShowCount);
  return {
    from: period.from,
    to: period.to,
    totalBookedHours: sum((item) => item.bookedHours),
    totalAvailableHours: sum((item) => item.availableHours),
    averageUtilizationRate: rate(
      sum((item) => item.bookedHours),
      sum((item) => item.availableHours),
    ),
    totalConfirmedCount: confirmed,
    totalNoShowCount: noShow,
    overallNoShowRate: rate(noShow, confirmed),
    resources,
    weeklySeries: weeklySeries(
      counted.filter((item) => shown.has(item.resourceId)),
      period,
    ),
  };
}

/** `GET /reports/project-hours` din datele de test; `null` pentru rolurile fără acces. */
function projectHoursReport(period: Period): ProjectHoursReport | null {
  const user = currentUser();
  const coordinated = coordinatedTeamIds(user.id);
  if (user.role !== 'SYSTEM_ADMIN' && (user.role !== 'RESEARCHER' || coordinated.size === 0)) {
    return null;
  }
  const teams: TeamProjectHours[] = SEED_TEAMS.filter(
    (team) => user.role === 'SYSTEM_ADMIN' || coordinated.has(team.id),
  ).map((team) => {
    const projects = SEED_PROJECTS.filter((project) => project.teamId === team.id).map(
      (project) => {
        const budget = projectBudget(project);
        const booked = allReservations().filter(
          (item) => item.projectId === project.id && BOOKED.includes(item.status),
        );
        const inPeriod = booked.filter((item) => overlapHours(item, period) > 0);
        return {
          projectId: project.id,
          projectTitle: project.title,
          budgetHours: budget.budgetHours,
          periodHours: round(inPeriod.reduce((sum, item) => sum + overlapHours(item, period), 0)),
          usedHours: round(budget.usedHours),
          remainingHours: round(budget.remainingHours),
          reservationsCount: inPeriod.length,
        };
      },
    );
    const total = (pick: (item: (typeof projects)[number]) => number): number =>
      round(projects.reduce((sum, item) => sum + pick(item), 0));
    return {
      teamId: team.id,
      teamName: team.name,
      totalBudgetHours: total((item) => item.budgetHours),
      totalPeriodHours: total((item) => item.periodHours),
      totalUsedHours: total((item) => item.usedHours),
      totalRemainingHours: total((item) => item.remainingHours),
      projects,
    };
  });
  const sum = (pick: (team: TeamProjectHours) => number): number =>
    round(teams.reduce((total, team) => total + pick(team), 0));
  return {
    from: period.from,
    to: period.to,
    totalBudgetHours: sum((team) => team.totalBudgetHours),
    totalPeriodHours: sum((team) => team.totalPeriodHours),
    totalUsedHours: sum((team) => team.totalUsedHours),
    totalRemainingHours: sum((team) => team.totalRemainingHours),
    teams,
  };
}

const FORBIDDEN = {
  title: 'Forbidden',
  status: 403,
  code: 'FORBIDDEN',
  detail: 'Doar administratorii și coordonatorii de echipă au acces la rapoarte.',
};

const INVALID_PERIOD = {
  title: 'Bad Request',
  status: 400,
  code: 'VALIDATION_FAILED',
  detail: 'Sfârșitul intervalului trebuie să fie după început.',
};

/** Exportul din mock: un fișier text cu numele din backend, doar ca să meargă descărcarea. */
function exportFile(prefix: string, period: Period, format: string): HttpResponse<string> {
  const name = `${prefix}-${dayjs(period.from).format('YYYY-MM')}.${format}`;
  return new HttpResponse(`Export mock ${name}`, {
    headers: { 'Content-Disposition': `attachment; filename="${name}"` },
  });
}

export const reportHandlers = [
  http.get('/api/reports/resource-usage', ({ request }) => {
    const url = new URL(request.url);
    const period = readPeriod(url);
    if (period === null) {
      return HttpResponse.json(INVALID_PERIOD, { status: 400 });
    }
    const items = visibleReservations(period);
    if (items === null) {
      return HttpResponse.json(FORBIDDEN, { status: 403 });
    }
    const format = url.searchParams.get('format');
    if (format === 'xlsx' || format === 'pdf') {
      return exportFile('rrm-utilizare', period, format);
    }
    const category = url.searchParams.get('categoryId');
    return HttpResponse.json(
      resourceUsageReport(period, items, category === null ? null : Number(category)),
    );
  }),

  http.get('/api/reports/project-hours', ({ request }) => {
    const url = new URL(request.url);
    const period = readPeriod(url);
    if (period === null) {
      return HttpResponse.json(INVALID_PERIOD, { status: 400 });
    }
    const report = projectHoursReport(period);
    if (report === null) {
      return HttpResponse.json(FORBIDDEN, { status: 403 });
    }
    const format = url.searchParams.get('format');
    if (format === 'xlsx' || format === 'pdf') {
      return exportFile('rrm-ore-proiecte', period, format);
    }
    return HttpResponse.json(report);
  }),
];
