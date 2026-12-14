import { Alert, Card, Group, Loader, Progress, Stack, Table, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';

import type { ApiError } from '../../api/client';
import type { ProjectHoursItem, ProjectHoursReport, TeamProjectHours } from '../../api/types';
import { ExportButtons } from './ExportButtons';
import { budgetColor, budgetPercent, formatHours } from './reportFormat';
import type { ReportPeriod } from './reportPeriod';
import { getProjectHours } from './reportsApi';

/** Bara bugetului: orele consumate din buget, cu procentul ca text pentru cititoarele de ecran. */
function BudgetBar({ item }: { item: ProjectHoursItem }): React.JSX.Element {
  const percent = budgetPercent(item.usedHours, item.budgetHours);
  return (
    <Stack gap={2} miw={140}>
      <Progress
        value={percent}
        color={budgetColor(item.usedHours, item.budgetHours)}
        aria-label={`${item.projectTitle}: ${String(Math.round(percent))}% din buget consumat`}
      />
      <Text size="xs" c="dimmed">
        {formatHours(item.usedHours)} din {formatHours(item.budgetHours)}
      </Text>
    </Stack>
  );
}

function TeamTable({ team }: { team: TeamProjectHours }): React.JSX.Element {
  return (
    <Stack gap="xs" data-cy={`team-${String(team.teamId)}`}>
      <Group justify="space-between">
        <Title order={4}>{team.teamName}</Title>
        <Text size="sm" c="dimmed">
          Rămase: {formatHours(team.totalRemainingHours)} din {formatHours(team.totalBudgetHours)}
        </Text>
      </Group>
      <Table.ScrollContainer minWidth={720}>
        <Table striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Proiect</Table.Th>
              <Table.Th ta="right">În perioadă</Table.Th>
              <Table.Th ta="right">Rezervări</Table.Th>
              <Table.Th>Bugetul consumat</Table.Th>
              <Table.Th ta="right">Rămase</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {team.projects.map((item) => (
              <Table.Tr key={item.projectId}>
                <Table.Td>{item.projectTitle}</Table.Td>
                <Table.Td ta="right">{formatHours(item.periodHours)}</Table.Td>
                <Table.Td ta="right">{item.reservationsCount}</Table.Td>
                <Table.Td>
                  <BudgetBar item={item} />
                </Table.Td>
                <Table.Td ta="right">{formatHours(item.remainingHours)}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Stack>
  );
}

function ProjectHoursContent({ report }: { report: ProjectHoursReport }): React.JSX.Element {
  if (report.teams.length === 0) {
    return <Text c="dimmed">Nu există proiecte active pentru echipele tale.</Text>;
  }
  return (
    <Stack gap="lg">
      <Text size="sm">
        În perioada aleasă: <b>{formatHours(report.totalPeriodHours)}</b> rezervate. Bugetul total:{' '}
        {formatHours(report.totalBudgetHours)}, consumate {formatHours(report.totalUsedHours)},
        rămase {formatHours(report.totalRemainingHours)}.
      </Text>
      {report.teams.map((team) => (
        <TeamTable key={team.teamId} team={team} />
      ))}
    </Stack>
  );
}

/** Secțiunea „Orele pe proiecte” (`GET /reports/project-hours`). */
export function ProjectHoursSection({ period }: { period: ReportPeriod }): React.JSX.Element {
  const hours = useQuery<ProjectHoursReport, ApiError>({
    queryKey: ['reports', 'project-hours', period],
    queryFn: () => getProjectHours(period),
  });

  return (
    <Card withBorder component="section" data-cy="project-hours">
      <Stack gap="md">
        <Group justify="space-between">
          <Title order={3}>Orele pe proiecte</Title>
          <ExportButtons kind="project-hours" period={period} />
        </Group>
        {hours.isPending && <Loader aria-label="Se încarcă orele pe proiecte" />}
        {hours.isError && (
          <Alert color="red" title="Raportul nu a putut fi încărcat">
            {hours.error.message}
          </Alert>
        )}
        {hours.isSuccess && <ProjectHoursContent report={hours.data} />}
      </Stack>
    </Card>
  );
}
