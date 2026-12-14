import {
  Anchor,
  AppShell,
  Burger,
  Button,
  Container,
  Group,
  NavLink as MantineNavLink,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useDisclosure, useMediaQuery } from '@mantine/hooks';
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
const NAV_LINKS: readonly { to: string; label: string; audience: LinkAudience; cy: string }[] = [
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

type NavItem = (typeof NAV_LINKS)[number];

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
 * De la `xl` din tema Mantine (88em, 1408 px) meniul încape pe un rând în antet chiar și pentru
 * administratorul de sistem, care are cele mai multe legături; sub această lățime legăturile trec
 * în panoul lateral (KAN-238, KAN-241).
 */
const WIDE_BREAKPOINT = 'xl';
const WIDE_QUERY = '(min-width: 88em)';

/** Clopoțelul, utilizatorul curent (pe ecranele înguste e în panoul lateral) și „Ieșire”. */
function HeaderActions({
  user,
  wide,
}: {
  user: CurrentUser | undefined;
  wide: boolean;
}): React.JSX.Element {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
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
    <Group gap="md" wrap="nowrap">
      <NotificationBell enabled={user !== undefined} />
      {wide && user !== undefined && (
        // Numele și, sub el, rolul: pe două rânduri scurte, ca antetul să rămână pe un rând.
        <Anchor
          component={NavLink}
          to="/profile"
          underline="never"
          c="dimmed"
          title="Profilul meu"
          // Cititoarele de ecran citesc „Nume · Rol”, ca în panoul lateral.
          aria-label={`${user.name} · ${ROLE_LABELS[user.role]}`}
          data-cy="current-user"
          style={{ whiteSpace: 'nowrap', lineHeight: 1.2 }}
        >
          <Text size="sm" inherit>
            {user.name}
          </Text>
          <Text size="xs" inherit>
            {ROLE_LABELS[user.role]}
          </Text>
        </Anchor>
      )}
      <Button
        variant="subtle"
        size="compact-sm"
        style={{ flexShrink: 0 }}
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
  );
}

/** Panoul lateral cu meniul, pe ecranele înguste (sub `xl`). */
function SideMenu({
  links,
  user,
  onNavigate,
}: {
  links: NavItem[];
  user: CurrentUser | undefined;
  onNavigate: () => void;
}): React.JSX.Element {
  return (
    <AppShell.Navbar p="md" component="nav" aria-label="Meniu">
      <Stack gap={4}>
        {user !== undefined && (
          <Text
            component={NavLink}
            to="/profile"
            size="sm"
            c="dimmed"
            mb="sm"
            title="Profilul meu"
            onClick={onNavigate}
          >
            {user.name} · {ROLE_LABELS[user.role]}
          </Text>
        )}
        {links.map((link) => (
          <MantineNavLink
            key={link.to}
            component={NavLink}
            to={link.to}
            end={link.to === '/'}
            label={link.label}
            onClick={onNavigate}
          />
        ))}
      </Stack>
    </AppShell.Navbar>
  );
}

/**
 * Cadrul comun al paginilor: antetul cu numele aplicației, meniul pe rol, utilizatorul curent și
 * butonul „Ieșire”. „Rezervările mele” apare doar pentru studenți și cercetători (administratorii
 * nu au rezervări proprii), „Echipe” pentru membrii echipelor și `SYSTEM_ADMIN`, „Rapoarte”
 * pentru administratori și coordonatorii de echipă, „Resurse” doar pentru administratorii
 * catalogului, iar „Utilizatori” și „Setări” doar pentru administratorii de sistem.
 *
 * Sub lățimea `xl` meniul nu mai încape pe un rând lângă titlu: legăturile trec într-un panou
 * lateral deschis din butonul burger, iar antetul rămâne pe un rând (KAN-238). Antetul folosește
 * toată lățimea ferestrei, iar legăturile nu se rup pe două rânduri (KAN-241).
 */
export function AppLayout(): React.JSX.Element {
  const user = useCurrentUser().data;
  const [menuOpened, menu] = useDisclosure(false);
  const wide = useMediaQuery(WIDE_QUERY, true);
  useScrollToTopOnNavigate();
  const links = NAV_LINKS.filter((link) => AUDIENCE_RULES[link.audience](user));

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 260,
        breakpoint: WIDE_BREAKPOINT,
        collapsed: { mobile: !menuOpened, desktop: true },
      }}
      padding="md"
    >
      <AppShell.Header>
        <Container fluid px="lg" h="100%">
          <Group h="100%" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              {!wide && (
                <Burger
                  opened={menuOpened}
                  onClick={menu.toggle}
                  size="sm"
                  aria-label={menuOpened ? 'Închide meniul' : 'Deschide meniul'}
                />
              )}
              <Title order={3} style={{ whiteSpace: 'nowrap' }}>
                Research Resource Manager
              </Title>
            </Group>
            {wide && (
              <Group gap="md" wrap="nowrap" component="nav">
                {links.map((link) => (
                  <Text
                    key={link.to}
                    component={NavLink}
                    to={link.to}
                    fw={500}
                    style={{ whiteSpace: 'nowrap' }}
                    data-cy={link.cy}
                  >
                    {link.label}
                  </Text>
                ))}
              </Group>
            )}
            <HeaderActions user={user} wide={wide} />
          </Group>
        </Container>
      </AppShell.Header>
      {!wide && menuOpened && <SideMenu links={links} user={user} onNavigate={menu.close} />}
      <AppShell.Main>
        <Container size="lg">
          <Outlet />
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
