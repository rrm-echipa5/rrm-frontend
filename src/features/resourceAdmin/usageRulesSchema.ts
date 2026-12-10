import { z } from 'zod';

import type { UsageRule, UsageRuleUpdateRequest } from '../../api/types';

const minutes = (message: string, min: number): z.ZodNumber =>
  z
    .number({ error: 'Completează valoarea.' })
    .int('Valoarea trebuie să fie un număr întreg de minute.')
    .min(min, message)
    .max(10_080, 'Valoarea poate fi cel mult o săptămână (10080 de minute).');

/** Regulile de utilizare, cu limitele din `rrm-api.yaml` și din backend (KAN-92). */
export const usageRulesSchema = z
  .object({
    minDurationMinutes: minutes('Durata minimă nu poate fi negativă.', 0),
    maxDurationMinutes: minutes('Durata maximă trebuie să fie cel puțin 1 minut.', 1),
    breakBetweenMinutes: minutes('Pauza nu poate fi negativă.', 0),
    checkInDeadlineMinutes: z
      .number({ error: 'Completează termenul de check-in.' })
      .int()
      .min(15, 'Termenul de check-in este între 15 și 30 de minute.')
      .max(30, 'Termenul de check-in este între 15 și 30 de minute.'),
    /** `'0'` înseamnă că resursa nu cere certificare. */
    requiredCertificationLevel: z.enum(['0', '1', '2', '3', '4', '5']),
    approvalFlow: z.enum(['AUTO', 'COORDINATOR', 'COORDINATOR_AND_ADMIN']),
  })
  .refine((rules) => rules.minDurationMinutes <= rules.maxDurationMinutes, {
    path: ['minDurationMinutes'],
    message: 'Durata minimă nu poate fi mai mare decât durata maximă.',
  });

export type UsageRulesValues = z.infer<typeof usageRulesSchema>;

/** Valorile formularului din regulile curente ale resursei. */
export function toRulesValues(rule: UsageRule): UsageRulesValues {
  return {
    minDurationMinutes: rule.minDurationMinutes,
    maxDurationMinutes: rule.maxDurationMinutes,
    breakBetweenMinutes: rule.breakBetweenMinutes,
    checkInDeadlineMinutes: rule.checkInDeadlineMinutes,
    requiredCertificationLevel: String(
      rule.requiredCertificationLevel ?? 0,
    ) as UsageRulesValues['requiredCertificationLevel'],
    approvalFlow: rule.approvalFlow,
  };
}

/** Corpul `PUT /usage-rules`; nivelul 0 devine `null` (fără certificare). */
export function toRulesRequest(values: UsageRulesValues): UsageRuleUpdateRequest {
  const level = Number(values.requiredCertificationLevel);
  return {
    minDurationMinutes: values.minDurationMinutes,
    maxDurationMinutes: values.maxDurationMinutes,
    breakBetweenMinutes: values.breakBetweenMinutes,
    checkInDeadlineMinutes: values.checkInDeadlineMinutes,
    requiredCertificationLevel: level === 0 ? null : level,
    approvalFlow: values.approvalFlow,
  };
}

/** Câmpurile formularului pe care se pot afișa erorile primite de la server. */
export const RULE_FIELDS = [
  'minDurationMinutes',
  'maxDurationMinutes',
  'breakBetweenMinutes',
  'checkInDeadlineMinutes',
  'requiredCertificationLevel',
  'approvalFlow',
] as const satisfies readonly (keyof UsageRulesValues)[];
