import {
  keepPreviousData,
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { ApiError } from '../../api/client';
import type {
  MaintenanceBlock,
  MaintenanceBlockPage,
  MaintenancePreview,
  MaintenanceRequest,
  MaintenanceResult,
} from '../../api/types';
import {
  cancelMaintenance,
  createMaintenance,
  endMaintenance,
  listMaintenance,
  previewMaintenance,
  updateMaintenance,
} from './maintenanceApi';

/**
 * Previzualizarea pentru datele din formular; nu se cere nimic cât timp formularul e incomplet
 * (`request` `null`). Previzualizarea nu salvează nimic, deci se poate repeta oricât.
 */
export function useMaintenancePreview(
  resourceId: number,
  request: MaintenanceRequest | null,
): UseQueryResult<MaintenancePreview, ApiError> {
  return useQuery<MaintenancePreview, ApiError>({
    queryKey: ['maintenance', resourceId, 'preview', request],
    queryFn: () => previewMaintenance(resourceId, request ?? emptyRequest()),
    enabled: request !== null,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

function emptyRequest(): MaintenanceRequest {
  return { workType: 'MAINTENANCE', start: '', end: null, reason: '', notifyByEmail: true };
}

/** Istoricul blocărilor resursei. */
export function useMaintenanceHistory(
  resourceId: number,
  page: number,
): UseQueryResult<MaintenanceBlockPage, ApiError> {
  return useQuery<MaintenanceBlockPage, ApiError>({
    queryKey: ['maintenance', resourceId, 'history', page],
    queryFn: () => listMaintenance(resourceId, page),
    placeholderData: keepPreviousData,
  });
}

/** După orice schimbare: istoricul, fișa resursei (starea), calendarul și rezervările. */
function useInvalidate(resourceId: number): () => Promise<void> {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all(
      [['maintenance', resourceId], ['resources'], ['reservations']].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
  };
}

/** Salvează blocarea: `POST` pentru una nouă, `PUT` pentru cea dată (`maintenanceId`). */
export function useSaveMaintenance(
  resourceId: number,
  maintenanceId: number | null,
): UseMutationResult<MaintenanceResult, ApiError, MaintenanceRequest> {
  const invalidate = useInvalidate(resourceId);
  return useMutation<MaintenanceResult, ApiError, MaintenanceRequest>({
    mutationFn: (body) =>
      maintenanceId === null
        ? createMaintenance(resourceId, body)
        : updateMaintenance(resourceId, maintenanceId, body),
    onSuccess: invalidate,
  });
}

/** Încheie o blocare în curs (`end`) sau anulează una programată (`cancel`). */
export function useCloseMaintenance(
  resourceId: number,
): UseMutationResult<
  MaintenanceBlock,
  ApiError,
  { block: MaintenanceBlock; action: 'end' | 'cancel' }
> {
  const invalidate = useInvalidate(resourceId);
  return useMutation<
    MaintenanceBlock,
    ApiError,
    { block: MaintenanceBlock; action: 'end' | 'cancel' }
  >({
    mutationFn: ({ block, action }) =>
      action === 'end'
        ? endMaintenance(resourceId, block.id)
        : cancelMaintenance(resourceId, block.id),
    onSuccess: invalidate,
  });
}
