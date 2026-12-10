import { apiRequest } from '../../api/client';
import type {
  MaintenanceBlock,
  MaintenanceBlockPage,
  MaintenancePreview,
  MaintenanceRequest,
  MaintenanceResult,
} from '../../api/types';

function basePath(resourceId: number): string {
  return `/resources/${String(resourceId)}/maintenance`;
}

function post<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: 'POST',
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

/** `POST …/maintenance/preview`: rezervările afectate, fără să salveze nimic. */
export function previewMaintenance(
  resourceId: number,
  body: MaintenanceRequest,
): Promise<MaintenancePreview> {
  return post<MaintenancePreview>(`${basePath(resourceId)}/preview`, body);
}

/** `POST …/maintenance`: blochează resursa și anulează rezervările din interval. */
export function createMaintenance(
  resourceId: number,
  body: MaintenanceRequest,
): Promise<MaintenanceResult> {
  return post<MaintenanceResult>(basePath(resourceId), body);
}

/** `PUT …/maintenance/{maintenanceId}`: modifică o blocare programată sau în curs. */
export function updateMaintenance(
  resourceId: number,
  maintenanceId: number,
  body: MaintenanceRequest,
): Promise<MaintenanceResult> {
  return apiRequest<MaintenanceResult>(`${basePath(resourceId)}/${String(maintenanceId)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

/** `GET …/maintenance`: istoricul blocărilor, de la cea mai recentă. */
export function listMaintenance(resourceId: number, page: number): Promise<MaintenanceBlockPage> {
  return apiRequest<MaintenanceBlockPage>(`${basePath(resourceId)}?page=${String(page)}&size=10`);
}

/** `POST …/maintenance/{maintenanceId}/end`: încheie acum o blocare în curs. */
export function endMaintenance(
  resourceId: number,
  maintenanceId: number,
): Promise<MaintenanceBlock> {
  return post<MaintenanceBlock>(`${basePath(resourceId)}/${String(maintenanceId)}/end`);
}

/** `POST …/maintenance/{maintenanceId}/cancel`: anulează o blocare programată. */
export function cancelMaintenance(
  resourceId: number,
  maintenanceId: number,
): Promise<MaintenanceBlock> {
  return post<MaintenanceBlock>(`${basePath(resourceId)}/${String(maintenanceId)}/cancel`);
}
