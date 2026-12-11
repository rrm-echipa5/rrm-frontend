// Endpoint-urile de notificări in-app (`GET /users/me/notifications`, read, read-all).

import type { NotificationItem, NotificationPage } from '../api/types';
import { allNotifications, currentUser, setNotifications } from './mockDb';
import { fail, type MockResult } from './reservationMocks';
import type { SeedNotification } from './seedNotifications';

function toPublic(item: SeedNotification): NotificationItem {
  return {
    id: item.id,
    type: item.type,
    title: item.title,
    body: item.body,
    reservationId: item.reservationId,
    maintenanceId: item.maintenanceId,
    createdAt: item.createdAt,
    readAt: item.readAt,
  };
}

/** `GET /users/me/notifications` */
export function myNotifications(unreadOnly: boolean, page: number, size: number): NotificationPage {
  const userId = currentUser().id;
  const mine = allNotifications()
    .filter((item) => item.recipientId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const unreadCount = mine.filter((item) => item.readAt === null).length;
  const filtered = unreadOnly ? mine.filter((item) => item.readAt === null) : mine;
  const offset = page * size;
  return {
    content: filtered.slice(offset, offset + size).map(toPublic),
    page: {
      page,
      size,
      totalElements: filtered.length,
      totalPages: Math.ceil(filtered.length / size),
    },
    unreadCount,
  };
}

/** `POST /users/me/notifications/{id}/read`: idempotent, 404 pentru notificarea altcuiva. */
export function markNotificationRead(
  notificationId: number,
  now: Date,
): MockResult<NotificationItem> {
  const userId = currentUser().id;
  const current = allNotifications();
  const found = current.find((item) => item.id === notificationId && item.recipientId === userId);
  if (found === undefined) {
    return fail(404, 'NOT_FOUND', `Notificarea ${String(notificationId)} nu există.`);
  }
  const updated: SeedNotification =
    found.readAt === null ? { ...found, readAt: now.toISOString() } : found;
  setNotifications(current.map((item) => (item.id === updated.id ? updated : item)));
  return { ok: true, value: toPublic(updated) };
}

/** `POST /users/me/notifications/read-all` */
export function markAllNotificationsRead(now: Date): void {
  const userId = currentUser().id;
  const iso = now.toISOString();
  setNotifications(
    allNotifications().map((item) =>
      item.recipientId === userId && item.readAt === null ? { ...item, readAt: iso } : item,
    ),
  );
}
