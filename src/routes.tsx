import { createBrowserRouter } from 'react-router';

import { AppLayout } from './components/AppLayout';
import { NotFoundPage } from './components/NotFoundPage';
import { RouteErrorPage } from './components/RouteErrorPage';
import { RequireAuth, RequireRole } from './features/auth/RequireAuth';
import {
  APPROVER_ROLES,
  RESOURCE_MANAGER_ROLES,
  SYSTEM_ADMIN_ROLES,
  TEAM_ROLES,
} from './features/users/roleLabels';

/**
 * Rutele aplicației; fiecare grup de pagini vine din folderul lui din `features/`. Paginile se
 * încarcă la prima vizită (`lazy`), ca bundle-ul inițial să conțină doar cadrul aplicației, iar
 * calendarul (`@mantine/schedule`) și formularele să vină doar pe paginile care le folosesc.
 * Toate paginile, în afară de autentificare, cer o sesiune (`RequireAuth`, KAN-68). O adresă
 * necunoscută arată „Pagina nu există”, iar o eroare neprinsă `RouteErrorPage` (KAN-239).
 */
export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: 'login',
        lazy: async () => ({ Component: (await import('./features/auth/LoginPage')).LoginPage }),
      },
      {
        path: 'login/2fa',
        lazy: async () => ({
          Component: (await import('./features/auth/TwoFactorPage')).TwoFactorPage,
        }),
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('./features/home/HomePage')).HomePage,
                }),
              },
              {
                path: 'catalog',
                lazy: async () => ({
                  Component: (await import('./features/resources/CatalogPage')).CatalogPage,
                }),
              },
              {
                path: 'catalog/:resourceId',
                lazy: async () => ({
                  Component: (await import('./features/resources/ResourceDetailPage'))
                    .ResourceDetailPage,
                }),
              },
              {
                path: 'catalog/:resourceId/request',
                lazy: async () => ({
                  Component: (await import('./features/reservations/ReservationRequestPage'))
                    .ReservationRequestPage,
                }),
              },
              {
                path: 'calendar',
                lazy: async () => ({
                  Component: (await import('./features/reservations/LabCalendarPage'))
                    .LabCalendarPage,
                }),
              },
              {
                path: 'reservations',
                lazy: async () => ({
                  Component: (await import('./features/reservations/MyReservationsPage'))
                    .MyReservationsPage,
                }),
              },
              {
                path: 'reservations/:reservationId/sent',
                lazy: async () => ({
                  Component: (await import('./features/reservations/ReservationSentPage'))
                    .ReservationSentPage,
                }),
              },
              {
                path: 'notifications',
                lazy: async () => ({
                  Component: (await import('./features/notifications/NotificationsPage'))
                    .NotificationsPage,
                }),
              },
              {
                path: 'reports',
                lazy: async () => ({
                  Component: (await import('./features/reports/ReportsPage')).ReportsPage,
                }),
              },
              {
                element: <RequireRole roles={APPROVER_ROLES} />,
                children: [
                  {
                    path: 'approvals',
                    lazy: async () => ({
                      Component: (await import('./features/approvals/ApprovalsPage')).ApprovalsPage,
                    }),
                  },
                  {
                    path: 'approvals/:reservationId',
                    lazy: async () => ({
                      Component: (await import('./features/approvals/ApprovalsPage')).ApprovalsPage,
                    }),
                  },
                ],
              },
              {
                path: 'profile',
                lazy: async () => ({
                  Component: (await import('./features/users/ProfilePage')).ProfilePage,
                }),
              },
              {
                element: <RequireRole roles={TEAM_ROLES} />,
                children: [
                  {
                    path: 'teams',
                    lazy: async () => ({
                      Component: (await import('./features/teams/TeamsPage')).TeamsPage,
                    }),
                  },
                  {
                    path: 'teams/:teamId',
                    lazy: async () => ({
                      Component: (await import('./features/teams/TeamPage')).TeamPage,
                    }),
                  },
                ],
              },
              {
                element: <RequireRole roles={RESOURCE_MANAGER_ROLES} />,
                children: [
                  {
                    path: 'resources',
                    lazy: async () => ({
                      Component: (await import('./features/resources/ResourcesPage')).ResourcesPage,
                    }),
                  },
                  {
                    path: 'resources/:resourceId',
                    lazy: async () => ({
                      Component: (await import('./features/resourceAdmin/ManagedResourcePage'))
                        .ManagedResourcePage,
                    }),
                  },
                  {
                    path: 'resources/:resourceId/maintenance',
                    lazy: async () => ({
                      Component: (await import('./features/maintenance/MaintenancePage'))
                        .MaintenancePage,
                    }),
                  },
                ],
              },
              {
                element: <RequireRole roles={SYSTEM_ADMIN_ROLES} />,
                children: [
                  {
                    path: 'admin/users',
                    lazy: async () => ({
                      Component: (await import('./features/admin/UsersPage')).UsersPage,
                    }),
                  },
                  {
                    path: 'admin/settings',
                    lazy: async () => ({
                      Component: (await import('./features/admin/SettingsPage')).SettingsPage,
                    }),
                  },
                ],
              },
              {
                path: '*',
                Component: NotFoundPage,
              },
            ],
          },
        ],
      },
    ],
  },
]);
