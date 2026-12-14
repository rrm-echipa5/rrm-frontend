import { ResourcesDayView, ResourcesWeekView, type ScheduleEventData } from '@mantine/schedule';
import dayjs from 'dayjs';

import type { ResourceCalendar } from '../../api/types';
import { formatDayRange } from '../resources/formatters';
import { scheduleLabels } from './calendarLabels';
import type { TimeRange } from './calendarSelection';
import { toScheduleResources } from './labCalendarEvents';

/** Vizualizările calendarului de laborator: o zi sau o săptămână, cu resursele pe rânduri. */
export type LabViewLevel = 'day' | 'week';

const VIEWS: readonly LabViewLevel[] = ['day', 'week'];

interface LabScheduleProps {
  view: LabViewLevel;
  day: string;
  onDayChange: (day: string) => void;
  onViewChange: (view: LabViewLevel) => void;
  calendars: ResourceCalendar[];
  events: ScheduleEventData[];
  /** Dacă se pot alege intervale (doar studenții și cercetătorii rezervă). */
  interactive: boolean;
  onChoose: (resourceId: number, range: TimeRange, fromSlot: boolean) => void;
}

/**
 * Resursele laboratorului una sub alta, pe aceeași axă de timp (`ResourcesDayView` /
 * `ResourcesWeekView`); click sau tragere pe rândul unei resurse alege un interval al ei.
 */
export function LabSchedule(props: LabScheduleProps): React.JSX.Element {
  const { view, interactive, onChoose } = props;
  const common = {
    date: props.day,
    onDateChange: props.onDayChange,
    resources: toScheduleResources(props.calendars),
    events: props.events,
    locale: 'ro',
    labels: scheduleLabels(view),
    viewSelectProps: { views: VIEWS },
    onViewChange: (next: string) => {
      props.onViewChange(next === 'day' ? 'day' : 'week');
    },
    startTime: '08:00:00',
    endTime: '20:00:00',
    intervalMinutes: view === 'day' ? 30 : 60,
    mode: interactive ? ('default' as const) : ('static' as const),
    withDragSlotSelect: interactive,
    onTimeSlotClick: ({ slotStart, resourceId }: { slotStart: string; resourceId?: unknown }) => {
      onChoose(Number(resourceId), { start: slotStart, end: slotStart }, true);
    },
    onSlotDragEnd: (data: { rangeStart: string; rangeEnd: string; resourceId?: unknown }) => {
      onChoose(
        Number(data.resourceId),
        { start: dayjs(data.rangeStart).format(), end: dayjs(data.rangeEnd).format() },
        false,
      );
    },
  };
  if (view === 'day') {
    return <ResourcesDayView {...common} />;
  }
  return (
    <ResourcesWeekView
      {...common}
      renderWeekLabel={({ weekStart }) =>
        formatDayRange(weekStart, dayjs(weekStart).add(4, 'day').format('YYYY-MM-DD'))
      }
      withWeekendDays={false}
    />
  );
}
