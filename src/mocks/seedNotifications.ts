// Notificările in-app din `rrm-backend/db/seed.sql` (KAN-113, KAN-115).

import type { NotificationItem } from '../api/types';

/** Un rând din tabelul `notifications` (doar canalul `IN_APP`). */
export interface SeedNotification extends NotificationItem {
  recipientId: number;
}

/** Tabelul `notifications` (`IN_APP`) din `db/seed.sql`. */
export const SEED_NOTIFICATIONS: SeedNotification[] = [
  {
    id: 1,
    recipientId: 3,
    type: 'RESERVATION_CANCELLED_MAINTENANCE',
    title: 'Rezervare anulată: Microscop electronic SEM',
    body: 'Rezervarea din 20.11.2026, 13:00-15:00 a fost anulată: Calibrarea anuală a detectorului EDS. Sloturi libere: 22.11.2026, 13:00-15:00.',
    reservationId: 1044,
    maintenanceId: 31,
    createdAt: '2026-11-08T21:30:00+02:00',
    readAt: null,
  },
  {
    id: 2,
    recipientId: 2,
    type: 'RESERVATION_CANCELLED_MAINTENANCE',
    title: 'Rezervare anulată în echipa ta',
    body: 'Rezervarea Anei Popescu pentru Microscop electronic SEM (20.11.2026) a fost anulată din cauza unei calibrări.',
    reservationId: 1044,
    maintenanceId: 31,
    createdAt: '2026-11-08T21:30:00+02:00',
    readAt: null,
  },
  {
    id: 3,
    recipientId: 4,
    type: 'APPROVAL_REQUIRED',
    title: 'Aviz necesar: Microscop electronic SEM',
    body: 'Cererea Anei Popescu din 12.11.2026, 10:00-12:00 așteaptă avizul tău.',
    reservationId: 1042,
    maintenanceId: null,
    createdAt: '2026-11-07T10:00:00+02:00',
    readAt: null,
  },
  {
    id: 4,
    recipientId: 2,
    type: 'APPROVAL_REQUIRED',
    title: 'Cerere nouă: Spectrometru Raman',
    body: 'Ioana Dumitru a cerut Spectrometru Raman pe 11.11.2026, 14:00-15:30.',
    reservationId: 1048,
    maintenanceId: null,
    createdAt: '2026-11-08T19:45:00+02:00',
    readAt: null,
  },
];
