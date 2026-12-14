import dayjs from 'dayjs';

import type { AffectedReservation } from '../../api/types';

/** Câte ore arată previzualizarea, ca în prototip (o zi de lucru). */
export const MAX_SLOTS = 10;

export interface Slot {
  start: dayjs.Dayjs;
  cancelled: boolean;
}

/** Orele primei zile din interval; o oră e „Anulată” dacă atinge o rezervare afectată. */
export function previewSlots(
  start: string,
  end: string | null,
  affected: AffectedReservation[],
): Slot[] {
  const first = dayjs(start).startOf('hour');
  const limit = end === null ? first.endOf('day') : dayjs(end);
  const slots: Slot[] = [];
  for (
    let hour = first;
    hour.isBefore(limit) && slots.length < MAX_SLOTS;
    hour = hour.add(1, 'hour')
  ) {
    const next = hour.add(1, 'hour');
    slots.push({
      start: hour,
      cancelled: affected.some(
        (item) => dayjs(item.start).isBefore(next) && dayjs(item.end).isAfter(hour),
      ),
    });
  }
  return slots;
}
