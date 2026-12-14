// `GET /api/calendar` (KAN-224): calendarele resurselor dintr-o locație, ca în backend.

import type { ResourceCalendar } from '../api/types';
import { resourceCalendar } from './calendarMocks';
import { allResources } from './mockDb';

/** Rezultatul cererii: calendarul laboratorului sau eroarea `400`. */
export type LabCalendarResult =
  | {
      ok: true;
      calendar: { location: string; start: string; end: string; resources: ResourceCalendar[] };
    }
  | { ok: false; status: 400 | 404; detail: string };

/** Ca în backend: locația se potrivește la început, fără majuscule; resursele defecte lipsesc. */
export function labCalendar(
  location: string | null,
  start: string | null,
  end: string | null,
  categoryId: number | null,
): LabCalendarResult {
  const prefix = (location ?? '').trim();
  if (prefix === '') {
    return { ok: false, status: 400, detail: 'Alege locația.' };
  }
  const matching = allResources().filter(
    (resource) =>
      resource.location.toLowerCase().startsWith(prefix.toLowerCase()) &&
      resource.status !== 'FAULTY' &&
      (categoryId === null || resource.categoryId === categoryId),
  );
  // Intervalul se verifică la fel ca pentru o singură resursă (400 dacă lipsește sau e prea lung).
  const check = resourceCalendar(matching[0]?.id ?? 7, start, end);
  if (!check.ok) {
    return check;
  }
  const calendars = matching.flatMap((resource) => {
    const result = resourceCalendar(resource.id, start, end);
    return result.ok ? [result.calendar] : [];
  });
  return {
    ok: true,
    calendar: {
      location: prefix,
      start: check.calendar.start,
      end: check.calendar.end,
      resources: calendars,
    },
  };
}
