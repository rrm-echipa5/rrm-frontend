import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import type { ResourceCalendar } from '../../api/types';
import { rangeFor, rangeFromSlot, selectionError, type TimeRange } from './calendarSelection';
import type { LabSelection } from './labCalendarEvents';
import type { LabViewLevel } from './LabSchedule';

/** Locația și categoria din adresa paginii (`?location=Corp C&categoryId=1`). */
export function useLabFilters(): {
  location: string;
  categoryId: number | null;
  setFilters: (filters: { location: string; categoryId: number | null }) => void;
} {
  const [params, setParams] = useSearchParams();
  const categoryId = Number(params.get('categoryId'));
  return {
    location: params.get('location') ?? '',
    categoryId: Number.isInteger(categoryId) && categoryId > 0 ? categoryId : null,
    setFilters: ({ location, categoryId: category }) => {
      const next = new URLSearchParams();
      if (location !== '') {
        next.set('location', location);
      }
      if (category !== null) {
        next.set('categoryId', String(category));
      }
      setParams(next, { replace: true });
    },
  };
}

/** Starea calendarului de laborator, întoarsă de `useLabSelection`. */
export interface LabSelectionState {
  view: LabViewLevel;
  setView: (view: LabViewLevel) => void;
  day: string;
  setDay: (day: string) => void;
  range: TimeRange;
  selection: LabSelection | null;
  error: string | null;
  /** Verifică intervalul (un slot = durata minimă a resursei) și îl alege sau spune de ce nu. */
  choose: (calendar: ResourceCalendar, candidate: TimeRange, fromSlot: boolean) => void;
  clear: () => void;
}

/** Ziua și vizualizarea afișate, plus intervalul ales pe una dintre resurse (sau motivul refuzului). */
export function useLabSelection(): LabSelectionState {
  const [view, setView] = useState<LabViewLevel>('day');
  const [day, setDay] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [selection, setSelection] = useState<LabSelection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const range = useMemo(() => rangeFor(view, day), [view, day]);

  const choose = (calendar: ResourceCalendar, candidate: TimeRange, fromSlot: boolean): void => {
    const resourceId = calendar.resource.id;
    const wanted = fromSlot ? rangeFromSlot(candidate.start, calendar.rules) : candidate;
    const problem = selectionError(wanted, calendar.entries, calendar.rules, new Date());
    setSelection(problem === null ? { resourceId, range: wanted } : null);
    setError(problem);
  };
  const clear = (): void => {
    setSelection(null);
    setError(null);
  };

  return { view, setView, day, setDay, range, selection, error, choose, clear };
}
