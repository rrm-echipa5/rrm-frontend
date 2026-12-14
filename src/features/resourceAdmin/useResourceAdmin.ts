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
  Certification,
  CertificationGrantRequest,
  CertificationPage,
  CertificationUpdateRequest,
  UsageRule,
  UsageRuleUpdateRequest,
} from '../../api/types';
import {
  type CertificationListParams,
  grantCertification,
  listResourceCertifications,
  revokeCertification,
  updateCertification,
  updateUsageRules,
} from './resourceAdminApi';

/** Cheia certificărilor unei resurse; și certificările proprii se reîncarcă la orice schimbare. */
function certificationsKey(resourceId: number): readonly unknown[] {
  return ['certifications', 'resource', resourceId];
}

/** Salvează regulile; fișa, catalogul și calendarul le citesc din nou. */
export function useUpdateUsageRules(
  resourceId: number,
): UseMutationResult<UsageRule, ApiError, UsageRuleUpdateRequest> {
  const queryClient = useQueryClient();
  return useMutation<UsageRule, ApiError, UsageRuleUpdateRequest>({
    mutationFn: (body) => updateUsageRules(resourceId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['resources'] }),
  });
}

/** O pagină din certificările resursei, cu filtrele date. */
export function useResourceCertifications(
  resourceId: number,
  params: CertificationListParams,
): UseQueryResult<CertificationPage, ApiError> {
  return useQuery<CertificationPage, ApiError>({
    queryKey: [...certificationsKey(resourceId), params],
    queryFn: () => listResourceCertifications(resourceId, params),
    placeholderData: keepPreviousData,
  });
}

/** Mutațiile certificărilor reîncarcă lista resursei și certificările proprii (`userCertified`). */
function useCertificationMutation<T>(
  mutationFn: (variables: T) => Promise<Certification>,
): UseMutationResult<Certification, ApiError, T> {
  const queryClient = useQueryClient();
  return useMutation<Certification, ApiError, T>({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['certifications'] }),
        queryClient.invalidateQueries({ queryKey: ['resources'] }),
      ]);
    },
  });
}

/** Acordă o certificare. */
export function useGrantCertification(
  resourceId: number,
): UseMutationResult<Certification, ApiError, CertificationGrantRequest> {
  return useCertificationMutation((body: CertificationGrantRequest) =>
    grantCertification(resourceId, body),
  );
}

/** Schimbă nivelul sau data de expirare a certificării date. */
export function useUpdateCertification(
  resourceId: number,
  certificationId: number,
): UseMutationResult<Certification, ApiError, CertificationUpdateRequest> {
  return useCertificationMutation((body: CertificationUpdateRequest) =>
    updateCertification(resourceId, certificationId, body),
  );
}

/** Retrage certificarea dată, cu motivul primit. */
export function useRevokeCertification(
  resourceId: number,
  certificationId: number,
): UseMutationResult<Certification, ApiError, string> {
  return useCertificationMutation((reason: string) =>
    revokeCertification(resourceId, certificationId, reason),
  );
}
