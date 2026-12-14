import { AppShell, Button, Container, Group, Text, Title } from '@mantine/core';
import { IconLogout } from '@tabler/icons-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { NavLink, Outlet, useNavigate } from 'react-router';

import type { CurrentUser } from '../api/types';
import { logout } from '../features/auth/authApi';
import { clearSession } from '../features/auth/session';
import { NotificationBell } from '../features/notifications/NotificationBell';
import { canApprove, canReserve, canViewReports } from '../features/users/permissions';
import { RESOURCE_MANAGER_ROLES, ROLE_LABELS, TEAM_ROLES } from '../features/users/roleLabels';
import { useCurrentUser } from '../features/users/useCurrentUser';
import { useScrollToTopOnNavigate } from './useScrollToTopOnNavigate';

type LinkAudience =
  'all' | 'reservations' | 'approvals' | 'teams' | 'reports' | 'resourceManagers' | 'systemAdmins';

/** Legăturile din meniu și cui îi sunt afișate. */
const NAV_LINKS: { to: string; label: string; audience: LinkAudience; cy: string }[] = [
  { to: '/', label: 'Acasă', audience: 'all', cy: 'nav-home' },
  { to: '/catalog', label: 'Catalog resurse', audience: 'all', cy: 'nav-catalog' },
  { to: '/calendar', label: 'Calendar laborator', audience: 'all', cy: 'nav-lab-calendar' },
  {
    to: '/reservations',
    label: 'Rezervările mele',
    audience: 'reservations',
    cy: 'nav-reservations',
  },
  { to: '/approvals', label: 'Aprobări', audience: 'approvals', cy: 'nav-approvals' },
  { to: '/teams', label: 'Echipe', audience: 'teams', cy: 'nav-teams' },
  { to: '/reports', label: 'Rapoarte', audience: 'reports', cy: 'nav-reports' },
  { to: '/resources', label: 'Resurse', audience: 'resourceManagers', cy: 'nav-resources' },
  { to: '/admin/users', label: 'Utilizatori', audience: 'systemAdmins', cy: 'nav-users' },
  { to: '/admin/settings', label: 'Setări', audience: 'systemAdmins', cy: 'nav-settings' },
];

/** Cui îi apare fiecare grup de legături, după utilizatorul curent (necunoscut cât se încarcă). */
const AUDIENCE_RULES: Record<LinkAudience, (user: CurrentUser | undefined) => boolean> = {
  all: () => true,
  reservations: (user) => canReserve(user?.role ?? null),
  approvals: (user) => canApprove(user?.role ?? null),
  teams: (user) => user !== undefined && TEAM_ROLES.includes(user.role),
  reports: canViewReports,
  resourceManagers: (user) => user !== undefined && RESOURCE_MANAGER_ROLES.includes(user.role),
  systemAdmins: (user) => user?.role === 'SYSTEM_ADMIN',
};

/**
 * Cadrul comun al paginilor: antetul cu numele aplicației, meniul pe rol, utilizatorul curent și
 * butonul „Ieșire”. „Rezervările mele” apare doar pentru studenți și cercetători (administratorii
 * nu au rezervări proprii), „Echipe” pentru membrii echipelor și `SYSTEM_ADMIN`, „Rapoarte”
 * pentru administratori și coordonatorii de echipă, „Resurse” doar pentru administratorii
 * catalogului, iar „Utilizatori” și „Setări” doar pentru administratorii de sistem.
 */
export function AppLayout(): React.JSX.Element {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useCurrentUser().data;
  useScrollToTopOnNavigate();
  const links = NAV_LINKS.filter((link) => AUDIENCE_RULES[link.audience](user));
  const signOut = useMutation({
    mutationFn: logout,
    // Sesiunea se închide local oricum, chiar dacă serverul nu răspunde.
    onSettled: () => {
      clearSession('logout');
      queryClient.clear();
      void navigate('/login', { replace: true });
    },
  });

  return (
    <AppShell header={{ height: 60 }} padding="md">
      <AppShell.Header>
        <Container size="lg" h="100%">
          <Group h="100%" justify="space-between">
            <Title order={3}>Research Resource Manager</Title>
            <Group gap="lg" component="nav">
              {links.map((link) => (
                <Text key={link.to} component={NavLink} to={link.to} fw={500} data-cy={link.cy}>
                  {link.label}
                </Text>
              ))}
              <NotificationBell enabled={user !== undefined} />
              {user !== undefined && (
                <Text
                  component={NavLink}
                  to="/profile"
                  size="sm"
                  c="dimmed"
                  title="Profilul meu"
                  data-cy="current-user"
                >
                  {user.name} · {ROLE_LABELS[user.role]}
                </Text>
              )}
              <Button
                variant="subtle"
                size="compact-sm"
                leftSection={<IconLogout size={16} />}
                loading={signOut.isPending}
                onClick={() => {
                  signOut.mutate();
                }}
                data-cy="logout"
              >
                Ieșire
              </Button>
            </Group>
          </Group>
        </Container>
      </AppShell.Header>
      <AppShell.Main>
        <Container size="lg">
          <Outlet />
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
