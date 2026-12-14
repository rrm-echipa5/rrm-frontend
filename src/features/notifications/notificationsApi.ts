import { apiRequest } from '../../api/client';
import type { NotificationItem, NotificationPage } from '../../api/types';

/** Parametrii listei de notificări (`GET /api/users/me/notifications`). */
export interface NotificationsParams {
  unreadOnly: boolean;
  page: number;
  size: number;
}

/** `GET /api/users/me/notifications`: notificările utilizatorului curent și `unreadCount`. */
export function listMyNotifications(params: NotificationsParams): Promise<NotificationPage> {
  const query = new URLSearchParams({
    unreadOnly: String(params.unreadOnly),
    page: String(params.page),
    size: String(params.size),
  });
  return apiRequest<NotificationPage>(`/users/me/notifications?${query.toString()}`);
}

/** `POST /api/users/me/notifications/{notificationId}/read`: marchează o notificare ca citită. */
export function markNotificationRead(notificationId: number): Promise<NotificationItem> {
  return apiRequest<NotificationItem>(`/users/me/notifications/${String(notificationId)}/read`, {
    method: 'POST',
  });
}

/** `POST /api/users/me/notifications/read-all`: marchează toate notificările ca citite. */
export function markAllNotificationsRead(): Promise<undefined> {
  return apiRequest<undefined>('/users/me/notifications/read-all', {
    method: 'POST',
  });
}
