// Calendarul laboratorului ca resurse și evenimente pentru `ResourcesDayView` / `ResourcesWeekView`.

import type { ScheduleEventData, ScheduleResourceData } from '@mantine/schedule';

import type { ResourceCalendar } from '../../api/types';
import { toEvents } from './calendarEvents';
import type { TimeRange } from './calendarSelection';

/** Intervalul ales pe una dintre resursele laboratorului. */
export interface LabSelection {
  resourceId: number;
  range: TimeRange;
}

/** Rândurile calendarului: câte unul pe resursă, cu numele ei. */
export function toScheduleResources(calendars: ResourceCalendar[]): ScheduleResourceData[] {
  return calendars.map(({ resource }) => ({ id: resource.id, label: resource.name }));
}

/** Intervalele ocupate ale tuturor resurselor și selecția, pe rândul resursei lor. */
export function toLabEvents(
  calendars: ResourceCalendar[],
  selection: LabSelection | null,
): ScheduleEventData[] {
  return calendars.flatMap(({ resource, entries }) => {
    const chosen = selection?.resourceId === resource.id ? selection.range : null;
    return toEvents(entries, chosen).map((event) => ({
      ...event,
      id: `${String(resource.id)}-${String(event.id)}`,
      resourceId: resource.id,
    }));
  });
}
