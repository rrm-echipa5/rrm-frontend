import dayjs, { type Dayjs } from 'dayjs';

/** Perioadele din selector: luna curentă, ultimele 3 luni (cu cea curentă) sau un interval ales. */
export type PeriodPreset = 'currentMonth' | 'lastThreeMonths' | 'custom';

/** Intervalul trimis la API, `[from, to)`, în ISO 8601 cu fusul orar local. */
export interface ReportPeriod {
  from: string;
  to: string;
}

/** Zilele alese în calendar pentru intervalul propriu (`YYYY-MM-DD`), ca în `DatePickerInput`. */
export type DayRange = [string | null, string | null];

/** Limita backend-ului: cel mult 12 luni (366 de zile) într-un raport. */
export const MAX_REPORT_DAYS = 366;

function toPeriod(start: Dayjs, end: Dayjs): ReportPeriod {
  return { from: start.format(), to: end.format() };
}

/**
 * Perioada pentru o lună întreagă sau pentru ultimele 3 luni, în ora locală: de la prima zi a lunii,
 * ora 00:00, până la prima zi a lunii următoare (exclusiv), ca intervalele din backend.
 */
export function presetPeriod(preset: Exclude<PeriodPreset, 'custom'>, now: Dayjs): ReportPeriod {
  const monthStart = now.startOf('month');
  const nextMonth = monthStart.add(1, 'month');
  if (preset === 'currentMonth') {
    return toPeriod(monthStart, nextMonth);
  }
  return toPeriod(monthStart.subtract(2, 'month'), nextMonth);
}

/**
 * Intervalul ales în calendar, cu ambele zile incluse: de la prima zi, ora 00:00, până la ziua de
 * după ultima. Întoarce `null` cât timp lipsește o zi sau dacă intervalul trece de 12 luni.
 */
export function customPeriod(range: DayRange): ReportPeriod | null {
  const [first, last] = range;
  if (first === null || last === null) {
    return null;
  }
  const start = dayjs(first).startOf('day');
  const end = dayjs(last).startOf('day').add(1, 'day');
  if (!end.isAfter(start) || end.diff(start, 'day') > MAX_REPORT_DAYS) {
    return null;
  }
  return toPeriod(start, end);
}

/** Textul perioadei pentru titlul secțiunilor, de exemplu „01.11.2026 – 30.11.2026”. */
export function periodLabel(period: ReportPeriod): string {
  const lastDay = dayjs(period.to).subtract(1, 'day');
  return `${dayjs(period.from).format('DD.MM.YYYY')} – ${lastDay.format('DD.MM.YYYY')}`;
}
