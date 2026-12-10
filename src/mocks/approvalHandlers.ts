import { http, HttpResponse, type JsonBodyType } from 'msw';

import type { ApprovalStage } from '../api/types';
import {
  approvePendingReservation,
  getPendingApproval,
  listPendingApprovals,
  rejectPendingReservation,
} from './approvalMocks';
import { catalogMoment } from './mockClock';
import { fail, type MockResult } from './reservationMocks';

function respond(result: MockResult<JsonBodyType>): Response {
  if (result.ok) {
    return HttpResponse.json(result.value);
  }
  return HttpResponse.json(
    { type: 'about:blank', ...result.problem },
    { status: result.problem.status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

function parseStage(raw: string | null): ApprovalStage | null {
  if (raw === 'COORDINATOR' || raw === 'RESOURCE_ADMIN') {
    return raw;
  }
  return null;
}

async function readStringField(request: Request, key: string): Promise<string | null> {
  const text = await request.text();
  if (text === '') {
    return null;
  }
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed === 'object' && parsed !== null && key in parsed) {
    const value = (parsed as Record<string, unknown>)[key];
    return typeof value === 'string' ? value : null;
  }
  return null;
}

/** Handlerele MSW pentru aprobarea și respingerea cererilor (KAN-103, KAN-104, KAN-105). */
export const approvalHandlers = [
  http.get('/api/approval-requests', ({ request }) => {
    const params = new URL(request.url).searchParams;
    const rawResourceId = params.get('resourceId');
    const resourceId = rawResourceId === null ? null : Number(rawResourceId);
    const page = Number(params.get('page') ?? 0);
    const size = Number(params.get('size') ?? 20);
    return respond(
      listPendingApprovals(
        { stage: parseStage(params.get('stage')), resourceId, page, size },
        catalogMoment(),
      ),
    );
  }),

  http.get('/api/approval-requests/:reservationId', ({ params }) =>
    respond(getPendingApproval(Number(params['reservationId']), catalogMoment())),
  ),

  http.post('/api/reservations/:reservationId/approve', async ({ request, params }) => {
    const comment = await readStringField(request, 'comment').catch(() => null);
    return respond(
      approvePendingReservation(Number(params['reservationId']), comment, catalogMoment()),
    );
  }),

  http.post('/api/reservations/:reservationId/reject', async ({ request, params }) => {
    const reason = await readStringField(request, 'reason').catch(() => null);
    if (reason === null || reason.trim().length < 3 || reason.trim().length > 500) {
      return respond(
        fail(
          400,
          'VALIDATION_FAILED',
          'Motivul respingerii trebuie să aibă între 3 și 500 de caractere.',
        ),
      );
    }
    return respond(
      rejectPendingReservation(Number(params['reservationId']), reason, catalogMoment()),
    );
  }),
];
