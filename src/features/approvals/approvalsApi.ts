import { apiRequest } from '../../api/client';
import type {
  ApprovalRequest,
  ApprovalRequestPage,
  ApprovalStage,
  ApproveReservationRequest,
  RejectReservationRequest,
  Reservation,
} from '../../api/types';

/** Parametrii listei de cereri în așteptare (`GET /api/approval-requests`). */
export interface ApprovalRequestsParams {
  page: number;
  size: number;
  stage?: ApprovalStage;
  resourceId?: number;
}

/** `GET /api/approval-requests`: cererile care așteaptă decizia utilizatorului curent. */
export function listApprovalRequests(params: ApprovalRequestsParams): Promise<ApprovalRequestPage> {
  const query = new URLSearchParams({
    page: String(params.page),
    size: String(params.size),
  });
  if (params.stage !== undefined) {
    query.set('stage', params.stage);
  }
  if (params.resourceId !== undefined) {
    query.set('resourceId', String(params.resourceId));
  }
  return apiRequest<ApprovalRequestPage>(`/approval-requests?${query.toString()}`);
}

/** `GET /api/approval-requests/{reservationId}`: detaliile cererii cu verificările refăcute. */
export function getApprovalRequest(reservationId: number): Promise<ApprovalRequest> {
  return apiRequest<ApprovalRequest>(`/approval-requests/${String(reservationId)}`);
}

/** `POST /api/reservations/{reservationId}/approve`: aprobă etapa curentă a cererii. */
export function approveReservation(reservationId: number, comment: string): Promise<Reservation> {
  const body: ApproveReservationRequest = comment.trim() === '' ? {} : { comment: comment.trim() };
  return apiRequest<Reservation>(`/reservations/${String(reservationId)}/approve`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** `POST /api/reservations/{reservationId}/reject`: respinge cererea cu motiv obligatoriu. */
export function rejectReservation(reservationId: number, reason: string): Promise<Reservation> {
  const body: RejectReservationRequest = { reason: reason.trim() };
  return apiRequest<Reservation>(`/reservations/${String(reservationId)}/reject`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
