import { Alert, Card, Stack, Title } from '@mantine/core';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';

import type { UsageRuleSummary } from '../../api/types';
import { errorMessage } from '../resources/resourceFormSchema';
import { toEvents } from './calendarEvents';
import { CalendarLegend } from './CalendarLegend';
import {
  type CalendarViewLevel,
  rangeFor,
  rangeFromSlot,
  selectionError,
  type TimeRange,
} from './calendarSelection';
import { CalendarViews } from './CalendarViews';
import { SelectionSummary } from './SelectionSummary';
import { useResourceCalendar } from './useResourceCalendar';

/** Pe telefon, calendarul pornește pe zi; pe ecrane mai mari, pe săptămână. */
const MOBILE_QUERY = '(max-width: 48em)';

function initialView(): CalendarViewLevel {
  return window.matchMedia(MOBILE_QUERY).matches ? 'day' : 'week';
}

interface ResourceWeekCalendarProps {
  resourceId: number;
  /** Dacă se pot alege intervale (nu pentru o resursă defectă). */
  selectable: boolean;
}

/**
 * Calendarul resursei (`GET /resources/{resourceId}/calendar`) pe zi, săptămână (implicit) sau
 * lună (KAN-225): intervalele ocupate, în așteptare, în mentenanță și rezervările proprii, cu
 * alegerea unui interval liber. Pe telefon pornește pe zi.
 */
export function ResourceWeekCalendar({
  resourceId,
  selectable,
}: ResourceWeekCalendarProps): React.JSX.Element {
  const [view, setView] = useState<CalendarViewLevel>(initialView);
  const [day, setDay] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [selection, setSelection] = useState<TimeRange | null>(null);
  const [error, setError] = useState<string | null>(null);
  const range = useMemo(() => rangeFor(view, day), [view, day]);
  const calendar = useResourceCalendar(resourceId, range);
  const entries = useMemo(() => calendar.data?.entries ?? [], [calendar.data]);

  const choose = (candidate: TimeRange, rules: UsageRuleSummary): void => {
    const problem = selectionError(candidate, entries, rules, new Date());
    setSelection(problem === null ? candidate : null);
    setError(problem);
  };

  return (
    <Card
      withBorder
      padding="lg"
      id="calendar"
      // La derularea la `#calendar`, titlul rămâne sub antetul fix al aplicației (KAN-236).
      style={{
        scrollMarginTop: 'calc(var(--app-shell-header-height, 0px) + var(--mantine-spacing-md))',
      }}
    >
      <Stack gap="md">
        <Title order={4}>Calendar disponibilitate</Title>
        {calendar.isError && (
          <Alert color="red" title="Calendarul nu a putut fi încărcat">
            {errorMessage(calendar.error)}
          </Alert>
        )}
        <CalendarViews
          view={view}
          day={day}
          onDayChange={setDay}
          onViewChange={setView}
          entries={entries}
          events={toEvents(entries, selection)}
          interactive={selectable && calendar.data !== undefined}
          onSlotClick={(slotStart) => {
            if (calendar.data) {
              choose(rangeFromSlot(slotStart, calendar.data.rules), calendar.data.rules);
            }
          }}
          onSlotDrag={(start, end) => {
            if (calendar.data) {
              choose(
                { start: dayjs(start).format(), end: dayjs(end).format() },
                calendar.data.rules,
              );
            }
          }}
        />
        <CalendarLegend />
        {selectable && (
          <SelectionSummary resourceId={resourceId} selection={selection} error={error} />
        )}
      </Stack>
    </Card>
  );
}
