import { http, HttpResponse } from 'msw';

import { catalogMoment } from './mockClock';
import {
  markAllNotificationsRead,
  markNotificationRead,
  myNotifications,
} from './notificationMocks';

/** Handlerele MSW pentru notificările utilizatorului curent (KAN-113, KAN-115). */
export const notificationHandlers = [
  http.get('/api/users/me/notifications', ({ request }) => {
    const params = new URL(request.url).searchParams;
    const unreadOnly = params.get('unreadOnly') === 'true';
    const page = Number(params.get('page') ?? 0);
    const size = Number(params.get('size') ?? 20);
    return HttpResponse.json(myNotifications(unreadOnly, page, size));
  }),

  // Înaintea rutei cu `:notificationId`, ca „read-all” să nu fie citit ca id.
  http.post('/api/users/me/notifications/read-all', () => {
    markAllNotificationsRead(catalogMoment());
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/users/me/notifications/:notificationId/read', ({ params }) => {
    const result = markNotificationRead(Number(params['notificationId']), catalogMoment());
    if (result.ok) {
      return HttpResponse.json(result.value);
    }
    return HttpResponse.json(
      { type: 'about:blank', ...result.problem },
      { status: result.problem.status, headers: { 'Content-Type': 'application/problem+json' } },
    );
  }),
];
