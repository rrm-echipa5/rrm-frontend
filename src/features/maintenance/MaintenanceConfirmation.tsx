import { Alert, Button, Card, Group, Stack, Table, Text, Title } from '@mantine/core';
import dayjs from 'dayjs';

import type { MaintenanceResult } from '../../api/types';
import { WORK_TYPE_LABELS } from '../resources/resourceLabels';
import { formatInterval } from './maintenanceForm';

interface MaintenanceConfirmationProps {
  result: MaintenanceResult;
  onDone: () => void;
}

/** Ecranul de confirmare: blocarea salvată, rezervările anulate și orele returnate. */
export function MaintenanceConfirmation({
  result,
  onDone,
}: MaintenanceConfirmationProps): React.JSX.Element {
  const { maintenance, cancelledReservations } = result;
  const hours = cancelledReservations.reduce((sum, item) => sum + (item.hoursReturned ?? 0), 0);
  const end = maintenance.end
    ? dayjs(maintenance.end).locale('ro').format('D MMM YYYY, HH:mm')
    : 'nedeterminat';
  return (
    <Card withBorder padding="lg" data-cy="maintenance-confirmation">
      <Stack>
        <Alert color="green" title="Resursa a fost blocată">
          {WORK_TYPE_LABELS[maintenance.workType]}:{' '}
          {dayjs(maintenance.start).locale('ro').format('D MMM YYYY, HH:mm')} – {end}.{' '}
          {cancelledReservations.length} rezervări și cereri anulate, {hours} h returnate în bugete,{' '}
          {result.notificationsQueued ?? 0} notificări trimise.
        </Alert>
        {cancelledReservations.length > 0 && (
          <div>
            <Title order={5} mb="xs">
              Rezervări anulate
            </Title>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Solicitant</Table.Th>
                  <Table.Th>Interval</Table.Th>
                  <Table.Th>Proiect</Table.Th>
                  <Table.Th>Ore returnate</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {cancelledReservations.map((item) => (
                  <Table.Tr key={item.id}>
                    <Table.Td>{item.requester.name}</Table.Td>
                    <Table.Td>{formatInterval(item)}</Table.Td>
                    <Table.Td>{item.project.title}</Table.Td>
                    <Table.Td>{item.hoursReturned ?? 0} h</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </div>
        )}
        <Text size="sm" c="dimmed">
          Utilizatorii afectați au primit motivul și sloturi alternative.
        </Text>
        <Group justify="flex-end">
          <Button onClick={onDone}>Înapoi la istoric</Button>
        </Group>
      </Stack>
    </Card>
  );
}
