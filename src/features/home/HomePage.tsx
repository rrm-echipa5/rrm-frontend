import { Alert, Badge, Card, Group, Loader, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';

import { type ApiError, getHealth } from '../../api/client';
import type { DashboardSummary } from '../../api/types';
import { useCurrentUser } from '../users/useCurrentUser';
import { getDashboard } from './dashboardApi';
import {
  ApproverCards,
  MyActivityCards,
  NotificationsCard,
  SystemOverviewCard,
} from './DashboardCards';

/** Indicatorul de stare al backend-ului local (`GET /api/health`). */
function ServerStatus(): React.JSX.Element {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth, retry: false });

  if (health.isPending) {
    return <Badge color="gray">Se verifică...</Badge>;
  }
  if (health.isError) {
    return <Badge color="red">Serverul nu răspunde</Badge>;
  }
  const databaseOk = health.data.database === 'ok';
  return (
    <Group gap="xs">
      <Badge color="green">Server pornit</Badge>
      <Badge color={databaseOk ? 'green' : 'orange'}>
        {databaseOk ? 'Baza de date conectată' : 'Baza de date indisponibilă'}
      </Badge>
    </Group>
  );
}

/**
 * Cardurile rolului, în ordinea din cerință: activitatea proprie (studenți și cercetători), apoi
 * cererile de decis (coordonatori și administratori de resursă), notificările pentru toți și cifrele
 * generale pentru administratorul de sistem. Secțiunile `null` din rezumat nu au carduri.
 */
function DashboardGrid({ summary }: { summary: DashboardSummary }): React.JSX.Element {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} data-cy="dashboard">
      {summary.myActivity !== null && (
        <MyActivityCards activity={summary.myActivity} now={summary.generatedAt} />
      )}
      {summary.approvals !== null && <ApproverCards approvals={summary.approvals} />}
      <NotificationsCard count={summary.unreadNotifications} />
      {summary.system !== null && <SystemOverviewCard system={summary.system} />}
    </SimpleGrid>
  );
}

/** Pagina de start: dashboard-ul pe rol, din `GET /users/me/dashboard` (KAN-227). */
export function HomePage(): React.JSX.Element {
  const user = useCurrentUser().data;
  const dashboard = useQuery<DashboardSummary, ApiError>({
    queryKey: ['users', 'me', 'dashboard'],
    queryFn: getDashboard,
  });

  return (
    <Stack gap="lg" py="md">
      <Stack gap={4}>
        <Title order={2}>
          {user === undefined ? 'Bine ai venit' : `Bine ai venit, ${user.name}`}
        </Title>
        <Text c="dimmed">
          Rezervările, cererile și resursele tale, pe scurt. Restul se găsește în meniul de sus.
        </Text>
      </Stack>
      {dashboard.isPending && <Loader aria-label="Se încarcă rezumatul" />}
      {dashboard.isError && (
        <Alert color="red" title="Rezumatul nu a putut fi încărcat">
          {dashboard.error.message}
        </Alert>
      )}
      {dashboard.isSuccess && <DashboardGrid summary={dashboard.data} />}
      {dashboard.data?.role === 'SYSTEM_ADMIN' && (
        <Card withBorder>
          <Group justify="space-between">
            <Text fw={500}>Starea backend-ului</Text>
            <ServerStatus />
          </Group>
        </Card>
      )}
    </Stack>
  );
}
