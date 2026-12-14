import { DayView, MonthView, type ScheduleEventData, WeekView } from '@mantine/schedule';
import dayjs from 'dayjs';

import type { CalendarEntry } from '../../api/types';
import { formatDayRange } from '../resources/formatters';
import { scheduleLabels } from './calendarLabels';
import { type CalendarViewLevel, isSlotUnavailable } from './calendarSelection';

/** Sloturile trecute sau ocupate: gri, ca în legenda din wireframe-ul 4.1, și fără click. */
const UNAVAILABLE_SLOT_PROPS = {
  'data-unavailable': true,
  style: { cursor: 'not-allowed', backgroundColor: 'var(--mantine-color-gray-1)' },
};

const VIEWS: readonly CalendarViewLevel[] = ['day', 'week', 'month'];

interface CalendarViewsProps {
  view: CalendarViewLevel;
  day: string;
  onDayChange: (day: string) => void;
  onViewChange: (view: CalendarViewLevel) => void;
  entries: CalendarEntry[];
  events: ScheduleEventData[];
  /** Dacă se pot alege intervale (resursa nu e defectă și calendarul s-a încărcat). */
  interactive: boolean;
  onSlotClick: (slotStart: string) => void;
  onSlotDrag: (start: string, end: string) => void;
}

/**
 * Calendarul resursei pe zi, săptămână sau lună (`@mantine/schedule`), cu aceleași culori și
 * reguli de alegere în toate vizualizările. Pe lună, un click pe zi deschide ziua.
 */
export function CalendarViews(props: CalendarViewsProps): React.JSX.Element {
  const { view, day, onDayChange, onViewChange, entries, events, interactive } = props;
  const common = {
    date: day,
    onDateChange: onDayChange,
    locale: 'ro',
    labels: scheduleLabels(view),
    viewSelectProps: { views: VIEWS },
    onViewChange: (next: string) => {
      onViewChange(next as CalendarViewLevel);
    },
    events,
    mode: interactive ? ('default' as const) : ('static' as const),
  };
  if (view === 'month') {
    return (
      <MonthView
        {...common}
        withWeekendDays={false}
        highlightToday
        onDayClick={(date) => {
          onDayChange(date);
          onViewChange('day');
        }}
      />
    );
  }
  const timeGrid = {
    startTime: '08:00:00',
    endTime: '20:00:00',
    intervalMinutes: 30,
    slotLabelInterval: 60,
    withDragSlotSelect: interactive,
    getTimeSlotProps: (slot: { start: string; end: string }) =>
      isSlotUnavailable(slot, entries, new Date()) ? UNAVAILABLE_SLOT_PROPS : undefined,
    onTimeSlotClick: ({ slotStart }: { slotStart: string }) => {
      props.onSlotClick(slotStart);
    },
    onSlotDragEnd: (start: string, end: string) => {
      props.onSlotDrag(start, end);
    },
  };
  if (view === 'day') {
    return <DayView {...common} {...timeGrid} withAllDaySlot={false} />;
  }
  return (
    <WeekView
      {...common}
      {...timeGrid}
      renderWeekLabel={({ weekStart }) =>
        formatDayRange(weekStart, dayjs(weekStart).add(4, 'day').format('YYYY-MM-DD'))
      }
      withWeekendDays={false}
      withAllDaySlots={false}
      withWeekNumber={false}
      highlightToday
    />
  );
}
