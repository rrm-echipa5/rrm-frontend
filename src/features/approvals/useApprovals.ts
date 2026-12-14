import {
  keepPreviousData,
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { ApiError } from '../../api/client';
import type { ApprovalRequest, ApprovalRequestPage, Reservation } from '../../api/types';
import { DASHBOARD_KEY } from '../home/dashboardApi';
import {
  type ApprovalRequestsParams,
  approveReservation,
  getApprovalRequest,
  listApprovalRequests,
  rejectReservation,
} from './approvalsApi';

const APPROVALS_KEY = ['approvals'] as const;

/** Lista paginată a cererilor care așteaptă decizia aprobatorului curent. */
export function useApprovalRequests(
  params: ApprovalRequestsParams,
): UseQueryResult<ApprovalRequestPage, ApiError> {
  return useQuery<ApprovalRequestPage, ApiError>({
    queryKey: [...APPROVALS_KEY, 'list', params],
    queryFn: () => listApprovalRequests(params),
    placeholderData: keepPreviousData,
  });
}

/** Detaliile unei cereri de aprobare, cu verificările automate refăcute acum. */
export function useApprovalRequest(
  reservationId: number | null,
): UseQueryResult<ApprovalRequest, ApiError> {
  return useQuery<ApprovalRequest, ApiError>({
    queryKey: [...APPROVALS_KEY, 'detail', reservationId],
    queryFn: () => getApprovalRequest(reservationId ?? 0),
    enabled: reservationId !== null,
  });
}

/** Aprobă etapa curentă a cererii și reîncarcă lista, rezervările și calendarul. */
export function useApproveReservation(): UseMutationResult<
  Reservation,
  ApiError,
  { reservationId: number; comment: string }
> {
  const queryClient = useQueryClient();
  return useMutation<Reservation, ApiError, { reservationId: number; comment: string }>({
    mutationFn: ({ reservationId, comment }) => approveReservation(reservationId, comment),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: APPROVALS_KEY }),
        queryClient.invalidateQueries({ queryKey: ['reservations'] }),
        queryClient.invalidateQueries({ queryKey: ['resources', 'calendar'] }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY }),
      ]),
  });
}

/** Respinge cererea cu motiv și reîncarcă lista, rezervările și calendarul. */
export function useRejectReservation(): UseMutationResult<
  Reservation,
  ApiError,
  { reservationId: number; reason: string }
> {
  const queryClient = useQueryClient();
  return useMutation<Reservation, ApiError, { reservationId: number; reason: string }>({
    mutationFn: ({ reservationId, reason }) => rejectReservation(reservationId, reason),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: APPROVALS_KEY }),
        queryClient.invalidateQueries({ queryKey: ['reservations'] }),
        queryClient.invalidateQueries({ queryKey: ['resources', 'calendar'] }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY }),
      ]),
  });
}
