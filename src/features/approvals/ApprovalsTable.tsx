import { Anchor, Badge, Button, Group, Table, Text } from '@mantine/core';
import { Link } from 'react-router';

import type { ApprovalRequest } from '../../api/types';
import { formatTimeRange } from '../resources/formatters';
import { STAGE_BADGES } from './approvalLabels';

interface ApprovalsTableProps {
  requests: ApprovalRequest[];
  onOpen: (request: ApprovalRequest) => void;
}

/** Tabelul cererilor care așteaptă decizia aprobatorului curent (KAN-105). */
export function ApprovalsTable({ requests, onOpen }: ApprovalsTableProps): React.JSX.Element {
  const rows = requests.map((item) => {
    const stageBadge = STAGE_BADGES[item.stage];
    return (
      <Table.Tr key={item.reservationId}>
        <Table.Td>
          <Anchor component={Link} to={`/catalog/${String(item.resource.id)}`} fw={500}>
            {item.resource.name}
          </Anchor>
        </Table.Td>
        <Table.Td>{item.requester.name}</Table.Td>
        <Table.Td>{item.project.title}</Table.Td>
        <Table.Td>{formatTimeRange(item.start, item.end)}</Table.Td>
        <Table.Td>
          <Badge color={stageBadge.color} variant="light" miw="max-content">
            {stageBadge.label}
          </Badge>
        </Table.Td>
        <Table.Td>
          <Badge
            color={item.checks.canApprove ? 'teal' : 'orange'}
            variant="light"
            miw="max-content"
          >
            {item.checks.canApprove ? 'Eligibilă' : 'Blocată'}
          </Badge>
        </Table.Td>
        <Table.Td>
          <Group justify="flex-end" wrap="nowrap">
            <Button
              size="xs"
              variant="default"
              aria-label={`Analizează cererea ${String(item.reservationId)}`}
              onClick={() => {
                onOpen(item);
              }}
            >
              Analizează
            </Button>
          </Group>
        </Table.Td>
      </Table.Tr>
    );
  });

  return (
    <Table.ScrollContainer minWidth={820}>
      <Table verticalSpacing="sm" highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Resursă</Table.Th>
            <Table.Th>Solicitant</Table.Th>
            <Table.Th>Proiect</Table.Th>
            <Table.Th>Interval</Table.Th>
            <Table.Th>Etapă</Table.Th>
            <Table.Th>Verificări</Table.Th>
            <Table.Th>
              <Text size="sm" fw={700} ta="right">
                Acțiuni
              </Text>
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>{rows}</Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
