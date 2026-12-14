// Tipurile mentenanței, cu numele schemelor din `rrm-api.yaml` (KAN-95, KAN-96, KAN-97).
// Se importă tot din `types.ts`, care le reexportă.

import type {
  MaintenanceBlock,
  PageMeta,
  ProjectRef,
  ReservationStatus,
  ResourceRef,
  UserRef,
  WorkType,
} from './types';

/** Ce se întâmplă cu o sesiune în desfășurare din intervalul blocării. */
export type InProgressHandling = 'POSTPONE_START' | 'INTERRUPT';

/** Datele blocării, la previzualizare, creare și modificare (`MaintenanceRequest`). */
export interface MaintenanceRequest {
  workType: WorkType;
  start: string;
  /** `null` pentru durată nedeterminată. */
  end: string | null;
  reason: string;
  inProgressHandling?: InProgressHandling;
  notifyByEmail: boolean;
}

/** O rezervare sau o cerere afectată de blocare (`AffectedReservation`). */
export interface AffectedReservation {
  id: number;
  requester: UserRef;
  coordinator?: UserRef | null;
  project: ProjectRef;
  start: string;
  end: string;
  status: ReservationStatus;
  hoursReturned?: number;
}

/** Rezultatul previzualizării (`MaintenancePreview`). */
export interface MaintenancePreview {
  resource: ResourceRef;
  workType: WorkType;
  start: string;
  end?: string | null;
  affectedReservations: AffectedReservation[];
  inProgressReservation?: AffectedReservation | null;
  totalHoursReturned: number;
}

/** Blocarea, cu rezervările anulate din cauza ei (`MaintenanceResult`). */
export interface MaintenanceResult {
  maintenance: MaintenanceBlock;
  cancelledReservations: AffectedReservation[];
  notificationsQueued?: number;
}

/** O pagină de blocări (`MaintenanceBlockPage`). */
export interface MaintenanceBlockPage {
  content: MaintenanceBlock[];
  page: PageMeta;
}
