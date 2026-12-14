import {
  keepPreviousData,
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { ApiError } from '../../api/client';
import type { NotificationItem, NotificationPage } from '../../api/types';
import { DASHBOARD_KEY } from '../home/dashboardApi';
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationsParams,
} from './notificationsApi';

const NOTIFICATIONS_KEY = ['notifications'] as const;
const POLL_INTERVAL_MS = 60_000;

/** Lista paginată a notificărilor utilizatorului curent. */
export function useMyNotifications(
  params: NotificationsParams,
): UseQueryResult<NotificationPage, ApiError> {
  return useQuery<NotificationPage, ApiError>({
    queryKey: [...NOTIFICATIONS_KEY, 'list', params],
    queryFn: () => listMyNotifications(params),
    placeholderData: keepPreviousData,
  });
}

/**
 * Numărul de notificări necitite, reîmprospătat periodic pentru insigna din antet (KAN-115).
 * Cere doar 1 element pe pagină, pentru că `unreadCount` vine întotdeauna pe pagina de notificări.
 */
export function useUnreadNotificationsCount(enabled: boolean): number {
  const query = useQuery<NotificationPage, ApiError>({
    queryKey: [...NOTIFICATIONS_KEY, 'unreadCount'],
    queryFn: () => listMyNotifications({ unreadOnly: true, page: 0, size: 1 }),
    enabled,
    refetchInterval: POLL_INTERVAL_MS,
  });
  return query.data?.unreadCount ?? 0;
}

/** Marchează o notificare ca citită și actualizează lista și insigna de necitite. */
export function useMarkNotificationRead(): UseMutationResult<NotificationItem, ApiError, number> {
  const queryClient = useQueryClient();
  return useMutation<NotificationItem, ApiError, number>({
    mutationFn: markNotificationRead,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY }),
      ]),
  });
}

/** Marchează toate notificările utilizatorului curent ca citite. */
export function useMarkAllNotificationsRead(): { mutate: () => void; isPending: boolean } {
  const queryClient = useQueryClient();
  const mutation = useMutation<undefined, ApiError>({
    mutationFn: markAllNotificationsRead,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY }),
      ]),
  });
  return {
    mutate: () => {
      mutation.mutate();
    },
    isPending: mutation.isPending,
  };
}
