import {
  Alert,
  Badge,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Modal,
  Pagination,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import dayjs from 'dayjs';
import { useState } from 'react';

import type { MaintenanceBlock, MaintenanceStatus } from '../../api/types';
import { WORK_TYPE_LABELS } from '../resources/resourceLabels';
import { useCloseMaintenance, useMaintenanceHistory } from './useMaintenance';

const STATUS_BADGES: Record<MaintenanceStatus, { label: string; color: string }> = {
  SCHEDULED: { label: 'Programată', color: 'blue' },
  ACTIVE: { label: 'În curs', color: 'orange' },
  ENDED: { label: 'Încheiată', color: 'gray' },
  CANCELLED: { label: 'Anulată', color: 'red' },
};

type Closing = { block: MaintenanceBlock; action: 'end' | 'cancel' } | null;

interface MaintenanceHistoryProps {
  resourceId: number;
  onEdit: (block: MaintenanceBlock) => void;
}

/** Istoricul mentenanțelor resursei, cu modificarea, încheierea și anularea. */
export function MaintenanceHistory({
  resourceId,
  onEdit,
}: MaintenanceHistoryProps): React.JSX.Element {
  const [page, setPage] = useState(1);
  const [closing, setClosing] = useState<Closing>(null);
  const history = useMaintenanceHistory(resourceId, page - 1);

  return (
    <Card withBorder padding="lg" data-cy="maintenance-history">
      <Title order={4} mb="sm">
        Istoricul mentenanțelor
      </Title>
      {history.isPending && (
        <Center py="md">
          <Loader />
        </Center>
      )}
      {history.isError && <Alert color="red">{history.error.message}</Alert>}
      {history.data?.content.length === 0 && (
        <Text c="dimmed">Resursa nu a avut încă mentenanțe.</Text>
      )}
      {history.data !== undefined && history.data.content.length > 0 && (
        <HistoryTable
          blocks={history.data.content}
          onEdit={onEdit}
          onClose={(block, action) => {
            setClosing({ block, action });
          }}
        />
      )}
      {history.data !== undefined && history.data.page.totalPages > 1 && (
        <Center mt="sm">
          <Pagination total={history.data.page.totalPages} value={page} onChange={setPage} />
        </Center>
      )}
      <CloseModal
        resourceId={resourceId}
        closing={closing}
        onClose={() => {
          setClosing(null);
        }}
      />
    </Card>
  );
}

interface HistoryTableProps {
  blocks: MaintenanceBlock[];
  onEdit: (block: MaintenanceBlock) => void;
  onClose: (block: MaintenanceBlock, action: 'end' | 'cancel') => void;
}

function HistoryTable({ blocks, onEdit, onClose }: HistoryTableProps): React.JSX.Element {
  return (
    <Table verticalSpacing="sm">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Lucrare</Table.Th>
          <Table.Th>Interval</Table.Th>
          <Table.Th>Motiv</Table.Th>
          <Table.Th>Anulate</Table.Th>
          <Table.Th>Stare</Table.Th>
          <Table.Th aria-label="Acțiuni" />
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {blocks.map((block) => (
          <Table.Tr key={block.id}>
            <Table.Td>{WORK_TYPE_LABELS[block.workType]}</Table.Td>
            <Table.Td>
              {dayjs(block.start).locale('ro').format('D MMM YYYY, HH:mm')} –{' '}
              {block.end
                ? dayjs(block.end).locale('ro').format('D MMM YYYY, HH:mm')
                : 'nedeterminat'}
            </Table.Td>
            <Table.Td>{block.reason}</Table.Td>
            <Table.Td>{block.cancelledReservationsCount ?? 0}</Table.Td>
            <Table.Td>
              <Badge variant="light" color={STATUS_BADGES[block.status].color}>
                {STATUS_BADGES[block.status].label}
              </Badge>
            </Table.Td>
            <Table.Td>
              <BlockActions block={block} onEdit={onEdit} onClose={onClose} />
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}

interface BlockActionsProps {
  block: MaintenanceBlock;
  onEdit: (block: MaintenanceBlock) => void;
  onClose: (block: MaintenanceBlock, action: 'end' | 'cancel') => void;
}

/** Programată: modifică sau anulează; în curs: modifică sau încheie (și reactivează). */
function BlockActions({ block, onEdit, onClose }: BlockActionsProps): React.JSX.Element | null {
  if (block.status !== 'SCHEDULED' && block.status !== 'ACTIVE') {
    return null;
  }
  const action = block.status === 'ACTIVE' ? 'end' : 'cancel';
  return (
    <Group gap="xs" justify="flex-end" wrap="nowrap">
      <Button
        size="xs"
        variant="default"
        onClick={() => {
          onEdit(block);
        }}
      >
        Modifică
      </Button>
      <Button
        size="xs"
        variant="default"
        color={action === 'end' ? 'gray' : 'red'}
        onClick={() => {
          onClose(block, action);
        }}
      >
        {action === 'end' ? 'Încheie acum' : 'Anulează'}
      </Button>
    </Group>
  );
}

interface CloseModalProps {
  resourceId: number;
  closing: Closing;
  onClose: () => void;
}

/** Confirmarea încheierii unei mentenanțe în curs sau a anulării uneia programate. */
function CloseModal({ resourceId, closing, onClose }: CloseModalProps): React.JSX.Element {
  const close = useCloseMaintenance(resourceId);
  const ending = closing?.action === 'end';
  const confirm = (): void => {
    if (closing === null) {
      return;
    }
    close.mutate(closing, {
      onSuccess: () => {
        notifications.show({
          color: 'green',
          message: ending
            ? 'Mentenanța s-a încheiat, iar resursa este din nou activă.'
            : 'Mentenanța a fost anulată; utilizatorii afectați au fost anunțați.',
        });
        onClose();
      },
      onError: (error) => {
        notifications.show({ color: 'red', title: 'Operația nu a reușit', message: error.message });
        onClose();
      },
    });
  };
  return (
    <Modal
      opened={closing !== null}
      onClose={onClose}
      title={ending ? 'Închei mentenanța acum?' : 'Anulezi mentenanța programată?'}
    >
      <Text size="sm">
        {ending
          ? 'Resursa revine în starea Activă, iar restul intervalului devine liber.'
          : 'Intervalul redevine liber. Rezervările anulate nu se refac automat; utilizatorii afectați sunt anunțați că pot rezerva din nou.'}
      </Text>
      <Group justify="flex-end" mt="lg">
        <Button variant="default" onClick={onClose}>
          Renunță
        </Button>
        <Button color={ending ? 'blue' : 'red'} loading={close.isPending} onClick={confirm}>
          {ending ? 'Încheie acum' : 'Anulează mentenanța'}
        </Button>
      </Group>
    </Modal>
  );
}
