// Tipurile pentru regulile de utilizare și certificările gestionate de administratorul resursei,
// cu numele schemelor din `rrm-api.yaml` (KAN-92, KAN-93). Se importă tot din `types.ts`.

import type { ApprovalFlow, Certification, PageMeta, UsageRuleSummary } from './types';

/** `PUT /resources/{resourceId}/usage-rules` (`UsageRuleUpdateRequest`). */
export interface UsageRuleUpdateRequest extends UsageRuleSummary {
  approvalFlow: ApprovalFlow;
}

/** O pagină de certificări (`CertificationPage`). */
export interface CertificationPage {
  content: Certification[];
  page: PageMeta;
}

/** `POST /resources/{resourceId}/certifications` (`CertificationGrantRequest`). */
export interface CertificationGrantRequest {
  userId: number;
  level: number;
  /** `YYYY-MM-DD`; `null` dacă certificarea nu expiră. */
  expiresAt: string | null;
}

/** `PUT /resources/{resourceId}/certifications/{certificationId}`. */
export interface CertificationUpdateRequest {
  level: number;
  expiresAt: string | null;
}
