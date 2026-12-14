// Endpoint-urile de aprobare (KAN-103, KAN-104), cu aceleași reguli și coduri ca rrm-backend.

import type {
  ApprovalChecks,
  ApprovalRequest,
  ApprovalRequestPage,
  ApprovalStage,
  BlockingCode,
  PendingStatus,
  Reservation,
} from '../api/types';
import {
  allApprovals,
  allReservations,
  currentUser,
  findReservation,
  findResource,
  insertApproval,
  replaceReservation,
  userRef,
} from './mockDb';
import { projectBudget } from './projectMocks';
import { fail, type MockResult, toReservation } from './reservationMocks';
import { SEED_RESOURCES, type SeedResource } from './seedData';
import { certificationStatus, SEED_CERTIFICATIONS } from './seedRecords';
import type { SeedReservation } from './seedReservations';
import { SEED_PROJECTS, SEED_TEAM_MEMBERS, SEED_TEAMS, type SeedProject } from './seedTeams';

const APPROVER_ROLES = new Set(['RESEARCHER', 'RESOURCE_ADMIN']);

const BLOCKING_MESSAGES: Record<BlockingCode, string> = {
  RESOURCE_NOT_ACTIVE: 'Resursa nu este activă; cererea poate fi doar respinsă.',
  CERTIFICATION_MISSING:
    'Solicitantul nu mai are certificarea cerută de resursă, valabilă până la sfârșitul rezervării.',
  NOT_PROJECT_MEMBER: 'Solicitantul nu mai este membru al echipei proiectului.',
  BUDGET_EXCEEDED: 'Bugetul de ore al proiectului nu mai acoperă rezervarea.',
};

function projectOf(projectId: number): { project: SeedProject; coordinatorId: number } {
  const project = SEED_PROJECTS.find((item) => item.id === projectId);
  const team = SEED_TEAMS.find((item) => item.id === project?.teamId);
  if (project === undefined || team === undefined) {
    throw new Error(`Proiectul ${String(projectId)} lipsește din datele de test.`);
  }
  return { project, coordinatorId: team.coordinatorId };
}

function resourceOf(resourceId: number): SeedResource {
  const found = findResource(resourceId) ?? SEED_RESOURCES.find((item) => item.id === resourceId);
  if (found === undefined) {
    throw new Error(`Resursa ${String(resourceId)} lipsește din datele de test.`);
  }
  return found;
}

function stageForStatus(status: string): ApprovalStage | null {
  if (status === 'PENDING') {
    return 'COORDINATOR';
  }
  if (status === 'PENDING_ADMIN') {
    return 'RESOURCE_ADMIN';
  }
  return null;
}

function isStageApprover(
  reservation: SeedReservation,
  stage: ApprovalStage,
  userId: number,
): boolean {
  if (stage === 'COORDINATOR') {
    return projectOf(reservation.projectId).coordinatorId === userId;
  }
  return resourceOf(reservation.resourceId).administratorId === userId;
}

function activeCertLevel(userId: number, resourceId: number, checkDate: Date): number | null {
  const levels = SEED_CERTIFICATIONS.filter(
    (cert) =>
      cert.userId === userId &&
      cert.resourceId === resourceId &&
      certificationStatus(cert, checkDate) === 'ACTIVE',
  ).map((cert) => cert.level);
  return levels.length === 0 ? null : Math.max(...levels);
}

function computeChecks(reservation: SeedReservation, now: Date): ApprovalChecks {
  const resource = resourceOf(reservation.resourceId);
  const { project } = projectOf(reservation.projectId);
  const budget = projectBudget(project);
  const hours =
    (new Date(reservation.end).getTime() - new Date(reservation.start).getTime()) / 3_600_000;
  const required = resource.rule.requiredCertificationLevel;
  const validOn = new Date(Math.max(new Date(reservation.end).getTime() - 1, now.getTime()));
  const level = activeCertLevel(reservation.requesterId, resource.id, validOn);

  const resourceActive = (resource.status ?? 'ACTIVE') === 'ACTIVE';
  const certificationValid = required === null || (level !== null && level >= required);
  const projectMember = SEED_TEAM_MEMBERS.some(
    ([teamId, memberId]) => teamId === project.teamId && memberId === reservation.requesterId,
  );
  const budgetSufficient = hours <= budget.remainingHours;

  const blockingCodes: BlockingCode[] = [];
  if (!resourceActive) {
    blockingCodes.push('RESOURCE_NOT_ACTIVE');
  }
  if (!certificationValid) {
    blockingCodes.push('CERTIFICATION_MISSING');
  }
  if (!projectMember) {
    blockingCodes.push('NOT_PROJECT_MEMBER');
  }
  if (!budgetSufficient) {
    blockingCodes.push('BUDGET_EXCEEDED');
  }

  return {
    resourceActive,
    certificationValid,
    requiredCertificationLevel: required,
    requesterCertificationLevel: level,
    projectMember,
    budgetSufficient,
    remainingHours: budget.remainingHours,
    canApprove: blockingCodes.length === 0,
    blockingCodes,
  };
}

function toApprovalRequest(reservation: SeedReservation, now: Date): ApprovalRequest {
  const resource = resourceOf(reservation.resourceId);
  const { project } = projectOf(reservation.projectId);
  const stage = stageForStatus(reservation.status) ?? 'COORDINATOR';
  const hours =
    (new Date(reservation.end).getTime() - new Date(reservation.start).getTime()) / 3_600_000;

  return {
    reservationId: reservation.id,
    resource: { id: resource.id, name: resource.name },
    requester: userRef(reservation.requesterId),
    project: projectBudget(project),
    start: reservation.start,
    end: reservation.end,
    hours,
    purpose: reservation.purpose,
    status: reservation.status as PendingStatus,
    approvalFlow: reservation.approvalFlow,
    stage,
    createdAt: reservation.createdAt,
    previousApprovals: allApprovals()
      .filter((item) => item.reservationId === reservation.id)
      .map(({ id, stage: itemStage, decision, approverId, decidedAt, comment }) => ({
        id,
        stage: itemStage,
        decision,
        approver: userRef(approverId),
        decidedAt,
        comment,
      })),
    checks: computeChecks(reservation, now),
  };
}

/** Parametrii listei de cereri în așteptare (`GET /approval-requests`). */
export interface ApprovalRequestsQuery {
  stage: ApprovalStage | null;
  resourceId: number | null;
  page: number;
  size: number;
}

/** `GET /approval-requests`: cererile în așteptare pentru aprobatorul curent. */
export function listPendingApprovals(
  query: ApprovalRequestsQuery,
  now: Date,
): MockResult<ApprovalRequestPage> {
  const user = currentUser();
  if (!APPROVER_ROLES.has(user.role)) {
    return fail(
      403,
      'ACCESS_DENIED',
      'Doar coordonatorii și administratorii de resurse aprobă cereri.',
    );
  }
  const matching = allReservations()
    .filter((reservation) => {
      const stage = stageForStatus(reservation.status);
      if (stage === null || !isStageApprover(reservation, stage, user.id)) {
        return false;
      }
      if (query.stage !== null && stage !== query.stage) {
        return false;
      }
      return query.resourceId === null || reservation.resourceId === query.resourceId;
    })
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const offset = query.page * query.size;
  return {
    ok: true,
    value: {
      content: matching
        .slice(offset, offset + query.size)
        .map((item) => toApprovalRequest(item, now)),
      page: {
        page: query.page,
        size: query.size,
        totalElements: matching.length,
        totalPages: Math.ceil(matching.length / query.size),
      },
    },
  };
}

function authorizePending(
  reservationId: number,
): MockResult<{ reservation: SeedReservation; stage: ApprovalStage }> {
  const reservation = findReservation(reservationId);
  if (reservation === undefined) {
    return fail(404, 'NOT_FOUND', `Rezervarea ${String(reservationId)} nu există.`);
  }
  const user = currentUser();
  const stage = stageForStatus(reservation.status);
  if (stage === null) {
    const related =
      projectOf(reservation.projectId).coordinatorId === user.id ||
      resourceOf(reservation.resourceId).administratorId === user.id;
    return related
      ? fail(
          409,
          'INVALID_STATE',
          `Cererea are statusul ${reservation.status} și nu mai așteaptă o decizie.`,
        )
      : fail(403, 'ACCESS_DENIED', 'Nu ești aprobatorul acestei cereri.');
  }
  if (!isStageApprover(reservation, stage, user.id)) {
    return fail(403, 'ACCESS_DENIED', 'Nu ești aprobatorul etapei curente a acestei cereri.');
  }
  return { ok: true, value: { reservation, stage } };
}

/** `GET /approval-requests/{reservationId}` */
export function getPendingApproval(reservationId: number, now: Date): MockResult<ApprovalRequest> {
  const auth = authorizePending(reservationId);
  if (!auth.ok) {
    return auth;
  }
  return { ok: true, value: toApprovalRequest(auth.value.reservation, now) };
}

/** `POST /reservations/{reservationId}/approve` */
export function approvePendingReservation(
  reservationId: number,
  comment: string | null,
  now: Date,
): MockResult<Reservation> {
  const auth = authorizePending(reservationId);
  if (!auth.ok) {
    return auth;
  }
  const { reservation, stage } = auth.value;
  const checks = computeChecks(reservation, now);
  const firstCode = checks.blockingCodes[0];
  if (firstCode !== undefined) {
    return fail(422, firstCode, BLOCKING_MESSAGES[firstCode]);
  }
  const trimmed = comment?.trim() ?? '';
  insertApproval((id) => ({
    id,
    reservationId: reservation.id,
    stage,
    decision: 'APPROVED',
    approverId: currentUser().id,
    decidedAt: now.toISOString(),
    comment: trimmed === '' ? null : trimmed,
  }));
  const needsAdmin =
    stage === 'COORDINATOR' && reservation.approvalFlow === 'COORDINATOR_AND_ADMIN';
  const updated: SeedReservation = {
    ...reservation,
    status: needsAdmin ? 'PENDING_ADMIN' : 'CONFIRMED',
  };
  replaceReservation(updated);
  return { ok: true, value: toReservation(updated) };
}

/** `POST /reservations/{reservationId}/reject` */
export function rejectPendingReservation(
  reservationId: number,
  reason: string,
  now: Date,
): MockResult<Reservation> {
  const auth = authorizePending(reservationId);
  if (!auth.ok) {
    return auth;
  }
  const { reservation, stage } = auth.value;
  insertApproval((id) => ({
    id,
    reservationId: reservation.id,
    stage,
    decision: 'REJECTED',
    approverId: currentUser().id,
    decidedAt: now.toISOString(),
    comment: reason.trim(),
  }));
  const updated: SeedReservation = { ...reservation, status: 'REJECTED' };
  replaceReservation(updated);
  return { ok: true, value: toReservation(updated) };
}
