import { AppShell, Container, Group, Text, Title } from '@mantine/core';
import { NavLink, Outlet } from 'react-router';

import { canReserve } from '../features/users/permissions';
import { useCurrentUser } from '../features/users/useCurrentUser';

/** Legăturile din meniu; `reservations` le marchează pe cele doar pentru cine are rezervări proprii. */
const NAV_LINKS = [
  { to: '/', label: 'Acasă' },
  { to: '/catalog', label: 'Catalog resurse' },
  { to: '/reservations', label: 'Rezervările mele', reservations: true },
  { to: '/resources', label: 'Resurse' },
];

/**
 * Cadrul comun al paginilor: antetul cu numele aplicației și meniul. „Rezervările mele” apare doar
 * pentru studenți și cercetători; administratorii nu au rezervări proprii.
 */
export function AppLayout(): React.JSX.Element {
  const reserves = canReserve(useCurrentUser().data?.role ?? null);
  const links = NAV_LINKS.filter((link) => reserves || link.reservations !== true);
  return (
    <AppShell header={{ height: 60 }} padding="md">
      <AppShell.Header>
        <Container size="lg" h="100%">
          <Group h="100%" justify="space-between">
            <Title order={3}>Research Resource Manager</Title>
            <Group gap="lg" component="nav">
              {links.map((link) => (
                <Text key={link.to} component={NavLink} to={link.to} fw={500}>
                  {link.label}
                </Text>
              ))}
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
