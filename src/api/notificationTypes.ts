// Tipurile JSON ale notificărilor din contractul API (rrm-api.yaml).

import type { PageMeta } from './types';

/** O notificare in-app a utilizatorului curent (`Notification`). */
export interface NotificationItem {
  id: number;
  type: string;
  title: string;
  body: string;
  reservationId: number | null;
  maintenanceId: number | null;
  createdAt: string;
  readAt: string | null;
}

/** O pagină de notificări, cu numărul total al celor necitite (`NotificationPage`). */
export interface NotificationPage {
  content: NotificationItem[];
  page: PageMeta;
  unreadCount: number;
}
