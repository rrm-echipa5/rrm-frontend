import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';

import { startMockServer } from '../../test/mockServer';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '../notifications/useNotifications';
import { useCancelReservation } from '../reservations/useMyReservations';
import { DASHBOARD_KEY } from './dashboardApi';

startMockServer();

/** Un client cu dashboard-ul deja în cache, proaspăt, ca după o vizită pe pagina de start. */
function clientWithDashboard(): {
  queryClient: QueryClient;
  wrapper: (props: { children: ReactNode }) => React.JSX.Element;
} {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  });
  queryClient.setQueryData(DASHBOARD_KEY, { stale: false });
  const wrapper = ({ children }: { children: ReactNode }): React.JSX.Element => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

function dashboardInvalidated(queryClient: QueryClient): boolean {
  return queryClient.getQueryState(DASHBOARD_KEY)?.isInvalidated ?? false;
}

// KAN-235: după o mutație, dashboard-ul nu mai arată datele din cache (30 s).
describe('invalidarea dashboard-ului', () => {
  it('după ce o notificare e marcată ca citită', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '2');
    const { queryClient, wrapper } = clientWithDashboard();
    const { result } = renderHook(() => useMarkNotificationRead(), { wrapper });

    await result.current.mutateAsync(4);

    expect(dashboardInvalidated(queryClient)).toBe(true);
  });

  it('după ce toate notificările sunt marcate ca citite', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '2');
    const { queryClient, wrapper } = clientWithDashboard();
    const { result } = renderHook(() => useMarkAllNotificationsRead(), { wrapper });

    result.current.mutate();

    await vi.waitFor(() => {
      expect(dashboardInvalidated(queryClient)).toBe(true);
    });
  });

  it('după anularea unei rezervări', async () => {
    // Ana Popescu (3) a cerut rezervarea 1042 (12.11.2026, 10:00); o anulează cu o zi înainte.
    vi.stubEnv('VITE_MOCK_USER_ID', '3');
    vi.stubEnv('VITE_MOCK_NOW', '2026-11-11T12:00:00+02:00');
    const { queryClient, wrapper } = clientWithDashboard();
    const { result } = renderHook(() => useCancelReservation(), { wrapper });

    await result.current.mutateAsync({ reservationId: 1042, reason: '' });

    expect(dashboardInvalidated(queryClient)).toBe(true);
  });
});
