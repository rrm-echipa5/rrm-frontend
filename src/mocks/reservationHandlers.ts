import { http, HttpResponse, type JsonBodyType } from 'msw';

import type { FieldError, ReservationStatus } from '../api/types';
import { catalogMoment } from './mockClock';
import {
  cancelReservation,
  checkInReservationMock,
  checkOutReservationMock,
  fail,
  type MockResult,
  myReservations,
  type MyReservationsQuery,
  reservationDetail,
} from './reservationMocks';

const STATUSES: ReservationStatus[] = [
  'PENDING',
  'PENDING_ADMIN',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
  'AUTO_CANCELLED',
];
const SORT_PATTERN = /^(id|start|end|status|createdAt)(,(asc|desc))?$/;
const REASON_MAX_LENGTH = 500;

function respond(result: MockResult<JsonBodyType>): Response {
  if (result.ok) {
    return HttpResponse.json(result.value);
  }
  return HttpResponse.json(
    { type: 'about:blank', ...result.problem },
    { status: result.problem.status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

function invalid(errors: FieldError[]): MockResult<never> {
  const problem = fail(400, 'VALIDATION_FAILED', 'Parametrii cererii nu sunt valizi.').problem;
  return { ok: false, problem: { ...problem, errors } };
}

function optionalDate(params: URLSearchParams, name: string): Date | null | undefined {
  const raw = params.get(name);
  if (raw === null) {
    return null;
  }
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function dateErrors(from: Date | null | undefined, to: Date | null | undefined): FieldError[] {
  if (from === undefined || to === undefined) {
    return [{ field: from === undefined ? 'from' : 'to', message: 'Data nu este validă.' }];
  }
  return from && to && to <= from
    ? [{ field: 'to', message: 'Sfârșitul intervalului trebuie să fie după început.' }]
    : [];
}

function pagingErrors(page: number, size: number, sort: string): FieldError[] {
  const errors: FieldError[] = [];
  if (!Number.isInteger(page) || page < 0) {
    errors.push({ field: 'page', message: 'Minim 0.' });
  }
  if (!Number.isInteger(size) || size < 1 || size > 100) {
    errors.push({ field: 'size', message: 'Între 1 și 100.' });
  }
  if (!SORT_PATTERN.test(sort)) {
    errors.push({ field: 'sort', message: 'Sortarea nu este validă.' });
  }
  return errors;
}

/** Validează parametrii din `GET /users/me/reservations`, ca router-ul din backend. */
function parseQuery(url: URL): MockResult<MyReservationsQuery> {
  const params = url.searchParams;
  const statuses = params.getAll('status');
  const from = optionalDate(params, 'from');
  const to = optionalDate(params, 'to');
  const page = Number(params.get('page') ?? 0);
  const size = Number(params.get('size') ?? 20);
  const sort = params.get('sort') ?? 'start,desc';
  const errors: FieldError[] = [
    ...statuses
      .filter((status) => !STATUSES.some((known) => known === status))
      .map((status) => ({ field: 'status', message: `Statusul ${status} nu există.` })),
    ...dateErrors(from, to),
    ...pagingErrors(page, size, sort),
  ];
  if (errors.length > 0) {
    return invalid(errors);
  }
  return { ok: true, value: { statuses, from: from ?? null, to: to ?? null, page, size, sort } };
}

/** Motivul din corpul opțional al anulării, sau mesajul de eroare pentru un corp nevalid. */
type ParsedReason = { ok: true; reason: string | null } | { ok: false; message: string };

/**
 * Citește motivul din corpul opțional al anulării. Un corp care nu e JSON valid primește 400, ca
 * în backend, nu o excepție în handler (pe care MSW ar transforma-o în 500).
 */
async function cancelReason(request: Request): Promise<ParsedReason> {
  const text = await request.text();
  if (text === '') {
    return { ok: true, reason: null };
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { ok: false, message: 'Corpul cererii nu este JSON valid.' };
  }
  const reason = typeof body === 'object' && body !== null && 'reason' in body ? body.reason : null;
  if (reason === null || reason === undefined) {
    return { ok: true, reason: null };
  }
  return typeof reason === 'string' && reason.trim().length <= REASON_MAX_LENGTH
    ? { ok: true, reason }
    : { ok: false, message: 'Motivul are cel mult 500 de caractere.' };
}

/** Handlerele MSW pentru rezervările utilizatorului curent (KAN-77, KAN-78). */
export const reservationHandlers = [
  http.get('/api/users/me/reservations', ({ request }) => {
    const query = parseQuery(new URL(request.url));
    return respond(query.ok ? myReservations(query.value) : query);
  }),

  http.get('/api/reservations/:reservationId', ({ params }) =>
    respond(reservationDetail(Number(params['reservationId']))),
  ),

  http.post('/api/reservations/:reservationId/cancel', async ({ request, params }) => {
    const parsed = await cancelReason(request);
    if (!parsed.ok) {
      return respond(invalid([{ field: 'reason', message: parsed.message }]));
    }
    return respond(
      cancelReservation(Number(params['reservationId']), parsed.reason, catalogMoment()),
    );
  }),

  http.post('/api/reservations/:reservationId/check-in', async ({ request, params }) => {
    const body = (await request.json().catch(() => null)) as {
      method?: unknown;
      qrCode?: unknown;
    } | null;
    if (body?.method !== 'QR' && body?.method !== 'WEB') {
      return respond(invalid([{ field: 'method', message: 'Metoda trebuie să fie WEB sau QR.' }]));
    }
    const qrCode = typeof body.qrCode === 'string' ? body.qrCode : null;
    return respond(
      checkInReservationMock(Number(params['reservationId']), body.method, qrCode, catalogMoment()),
    );
  }),

  http.post('/api/reservations/:reservationId/check-out', ({ params }) =>
    respond(checkOutReservationMock(Number(params['reservationId']), catalogMoment())),
  ),
];
