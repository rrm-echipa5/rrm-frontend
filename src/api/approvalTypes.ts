// Tipurile JSON ale fluxului de aprobare din contractul API (rrm-api.yaml).

import type {
  Approval,
  ApprovalFlow,
  ApprovalStage,
  PageMeta,
  ProjectBudget,
  ResourceRef,
  UserRef,
} from './types';

/** Codurile 422 pe care le poate întoarce aprobarea (`BlockingCode`). */
export type BlockingCode =
  'RESOURCE_NOT_ACTIVE' | 'CERTIFICATION_MISSING' | 'NOT_PROJECT_MEMBER' | 'BUDGET_EXCEEDED';

/** Statusurile unei rezervări care așteaptă aprobare (`PendingStatus`). */
export type PendingStatus = 'PENDING' | 'PENDING_ADMIN';

/** Verificările automate refăcute de server pentru o cerere de aprobare (`ApprovalChecks`). */
export interface ApprovalChecks {
  resourceActive: boolean;
  certificationValid: boolean;
  requiredCertificationLevel: number | null;
  requesterCertificationLevel: number | null;
  projectMember: boolean;
  budgetSufficient: boolean;
  remainingHours: number;
  canApprove: boolean;
  blockingCodes: BlockingCode[];
}

/** O cerere care așteaptă decizia utilizatorului curent (`ApprovalRequest`). */
export interface ApprovalRequest {
  reservationId: number;
  resource: ResourceRef;
  requester: UserRef;
  project: ProjectBudget;
  start: string;
  end: string;
  hours: number;
  purpose: string;
  status: PendingStatus;
  approvalFlow: ApprovalFlow;
  stage: ApprovalStage;
  createdAt: string;
  previousApprovals: Approval[];
  checks: ApprovalChecks;
}

/** O pagină de cereri în așteptare (`ApprovalRequestPage`). */
export interface ApprovalRequestPage {
  content: ApprovalRequest[];
  page: PageMeta;
}

/** Corpul opțional al aprobării (`ApproveReservationRequest`). */
export interface ApproveReservationRequest {
  comment?: string;
}

/** Corpul respingerii (`RejectReservationRequest`); motivul e obligatoriu (3–500 caractere). */
export interface RejectReservationRequest {
  reason: string;
}
