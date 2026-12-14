import { BarChart } from '@mantine/charts';
import { Alert, Card, Group, Loader, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';

import type { ApiError } from '../../api/client';
import type { ResourceUsageReport } from '../../api/types';
import { ExportButtons } from './ExportButtons';
import { formatHours, formatRate } from './reportFormat';
import type { ReportPeriod } from './reportPeriod';
import { getResourceUsage, type ReportFilters } from './reportsApi';

interface ResourceUsageSectionProps {
  period: ReportPeriod;
  filters: ReportFilters;
}

function Stat({ label, value }: { label: string; value: string }): React.JSX.Element {
  return (
    <Card withBorder padding="sm">
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text fw={700} size="lg">
        {value}
      </Text>
    </Card>
  );
}

/** Graficul orelor rezervate pe săptămâni (`weeklySeries`), cu eticheta „săpt. 02.11”. */
function WeeklyChart({ report }: { report: ResourceUsageReport }): React.JSX.Element {
  if (report.weeklySeries.length === 0) {
    return <Text c="dimmed">Nu există rezervări în perioada aleasă.</Text>;
  }
  const data = report.weeklySeries.map((point) => ({
    week: `săpt. ${dayjs(point.weekStart).format('DD.MM')}`,
    bookedHours: point.bookedHours,
  }));
  return (
    <BarChart
      h={240}
      data={data}
      dataKey="week"
      series={[{ name: 'bookedHours', label: 'Ore rezervate', color: 'blue.6' }]}
      valueFormatter={formatHours}
      data-cy="usage-chart"
    />
  );
}

function UsageTable({ report }: { report: ResourceUsageReport }): React.JSX.Element {
  return (
    <Table.ScrollContainer minWidth={760}>
      <Table striped data-cy="usage-table">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Resursă</Table.Th>
            <Table.Th>Categorie</Table.Th>
            <Table.Th ta="right">Ore rezervate</Table.Th>
            <Table.Th ta="right">Ore disponibile</Table.Th>
            <Table.Th ta="right">Utilizare</Table.Th>
            <Table.Th ta="right">Neprezentări</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {report.resources.map((item) => (
            <Table.Tr key={item.resourceId}>
              <Table.Td>{item.resourceName}</Table.Td>
              <Table.Td>{item.categoryName}</Table.Td>
              <Table.Td ta="right">{formatHours(item.bookedHours)}</Table.Td>
              <Table.Td ta="right">{formatHours(item.availableHours)}</Table.Td>
              <Table.Td ta="right">{formatRate(item.utilizationRate)}</Table.Td>
              <Table.Td ta="right">
                {item.noShowCount} din {item.confirmedCount} ({formatRate(item.noShowRate)})
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

function UsageContent({ report }: { report: ResourceUsageReport }): React.JSX.Element {
  return (
    <Stack gap="md">
      <SimpleGrid cols={{ base: 2, sm: 4 }} data-cy="usage-totals">
        <Stat label="Ore rezervate" value={formatHours(report.totalBookedHours)} />
        <Stat label="Ore disponibile" value={formatHours(report.totalAvailableHours)} />
        <Stat label="Rata de utilizare" value={formatRate(report.averageUtilizationRate)} />
        <Stat label="Rata de neprezentare" value={formatRate(report.overallNoShowRate)} />
      </SimpleGrid>
      <WeeklyChart report={report} />
      {report.resources.length === 0 ? (
        <Text c="dimmed">Nicio resursă nu se potrivește cu filtrele alese.</Text>
      ) : (
        <UsageTable report={report} />
      )}
    </Stack>
  );
}

/** Secțiunea „Utilizarea resurselor” (`GET /reports/resource-usage`). */
export function ResourceUsageSection({
  period,
  filters,
}: ResourceUsageSectionProps): React.JSX.Element {
  const usage = useQuery<ResourceUsageReport, ApiError>({
    queryKey: ['reports', 'resource-usage', period, filters],
    queryFn: () => getResourceUsage(period, filters),
  });

  return (
    <Card withBorder component="section" data-cy="resource-usage">
      <Stack gap="md">
        <Group justify="space-between">
          <Title order={3}>Utilizarea resurselor</Title>
          <ExportButtons kind="resource-usage" period={period} filters={filters} />
        </Group>
        {usage.isPending && <Loader aria-label="Se încarcă utilizarea resurselor" />}
        {usage.isError && (
          <Alert color="red" title="Raportul nu a putut fi încărcat">
            {usage.error.message}
          </Alert>
        )}
        {usage.isSuccess && <UsageContent report={usage.data} />}
      </Stack>
    </Card>
  );
}
