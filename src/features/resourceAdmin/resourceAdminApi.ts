import { apiRequest } from '../../api/client';
import type {
  Certification,
  CertificationGrantRequest,
  CertificationPage,
  CertificationStatus,
  CertificationUpdateRequest,
  UsageRule,
  UsageRuleUpdateRequest,
} from '../../api/types';

function certificationsPath(resourceId: number): string {
  return `/resources/${String(resourceId)}/certifications`;
}

/** `PUT /api/resources/{resourceId}/usage-rules`: se aplică doar cererilor trimise de acum. */
export function updateUsageRules(
  resourceId: number,
  body: UsageRuleUpdateRequest,
): Promise<UsageRule> {
  return apiRequest<UsageRule>(`/resources/${String(resourceId)}/usage-rules`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

/** Filtrele listei de certificări (`GET /api/resources/{resourceId}/certifications`). */
export interface CertificationListParams {
  page: number;
  size: number;
  statuses?: CertificationStatus[];
  q?: string;
}

/** `GET /api/resources/{resourceId}/certifications`, sortate după numele utilizatorului. */
export function listResourceCertifications(
  resourceId: number,
  params: CertificationListParams,
): Promise<CertificationPage> {
  const query = new URLSearchParams({ page: String(params.page), size: String(params.size) });
  for (const status of params.statuses ?? []) {
    query.append('status', status);
  }
  if (params.q !== undefined && params.q.trim() !== '') {
    query.set('q', params.q.trim());
  }
  return apiRequest<CertificationPage>(`${certificationsPath(resourceId)}?${query.toString()}`);
}

/** `POST /api/resources/{resourceId}/certifications`: utilizatorul e notificat. */
export function grantCertification(
  resourceId: number,
  body: CertificationGrantRequest,
): Promise<Certification> {
  return apiRequest<Certification>(certificationsPath(resourceId), {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** `PUT …/certifications/{certificationId}`: nivelul sau data de expirare (și prelungirea). */
export function updateCertification(
  resourceId: number,
  certificationId: number,
  body: CertificationUpdateRequest,
): Promise<Certification> {
  return apiRequest<Certification>(`${certificationsPath(resourceId)}/${String(certificationId)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

/** `POST …/certifications/{certificationId}/revoke`: retragerea, cu motiv. */
export function revokeCertification(
  resourceId: number,
  certificationId: number,
  reason: string,
): Promise<Certification> {
  return apiRequest<Certification>(
    `${certificationsPath(resourceId)}/${String(certificationId)}/revoke`,
    { method: 'POST', body: JSON.stringify({ reason }) },
  );
}
