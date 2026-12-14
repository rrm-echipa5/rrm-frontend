import { z } from 'zod';

import type { ApiError } from '../../api/client';
import type { ProjectBudget } from '../../api/types';

/** Proiectul unei echipe, cu aceleași limite ca `ProjectWriteRequest` din `rrm-api.yaml`. */
export const projectFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Titlul trebuie să aibă cel puțin 2 caractere.')
    .max(200, 'Titlul poate avea cel mult 200 de caractere.'),
  budgetHours: z
    .number({ error: 'Completează bugetul de ore.' })
    .min(0, 'Bugetul nu poate fi negativ.')
    .max(999_999.99, 'Bugetul poate fi cel mult 999999,99 ore.'),
});

export type ProjectFormValues = z.infer<typeof projectFormSchema>;

/** Echipa nouă (`TeamWriteRequest`); coordonatorul îl alege doar `SYSTEM_ADMIN`. */
export const teamFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Numele trebuie să aibă cel puțin 2 caractere.')
    .max(150, 'Numele poate avea cel mult 150 de caractere.'),
  coordinatorId: z.number().nullable(),
});

export type TeamFormValues = z.infer<typeof teamFormSchema>;

/**
 * Codurile de eroare ale echipelor și câmpul formularului la care se referă; mesajul vine de la
 * server, în română.
 */
export const ERROR_FIELDS: Record<string, string> = {
  PROJECT_TITLE_EXISTS: 'title',
  BUDGET_BELOW_USED: 'budgetHours',
  TEAM_NAME_EXISTS: 'name',
  INVALID_ROLE: 'coordinatorId',
};

/** Câmpul formularului pentru o eroare de la server, după `code` sau după `errors[].field`. */
export function errorFields(error: ApiError): { field: string; message: string }[] {
  const byCode = ERROR_FIELDS[error.code];
  if (byCode !== undefined) {
    return [{ field: byCode, message: error.message }];
  }
  return error.fieldErrors;
}

/** Orele afișate fără zecimale inutile: `60`, `12,5`. */
export function formatHours(hours: number): string {
  return hours.toLocaleString('ro-RO', { maximumFractionDigits: 2 });
}

/** Procentul consumat din buget, între 0 și 100 (un buget de 0 ore e considerat consumat). */
export function usedPercent(project: ProjectBudget): number {
  if (project.budgetHours <= 0) {
    return 100;
  }
  return Math.min(100, (project.usedHours / project.budgetHours) * 100);
}
