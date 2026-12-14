import { ActionIcon, Badge, Group, Table, Text, Tooltip } from '@mantine/core';
import { IconPencil, IconUserCheck, IconUserOff } from '@tabler/icons-react';

import type { UserAccount } from '../../api/types';
import { ROLE_LABELS } from '../users/roleLabels';

interface UsersTableProps {
  users: UserAccount[];
  onEdit: (user: UserAccount) => void;
  onToggleActive: (user: UserAccount) => void;
}

/** Tabelul conturilor, cu rolul, starea, verificarea în 2 pași și echipele fiecăruia. */
export function UsersTable({ users, onEdit, onToggleActive }: UsersTableProps): React.JSX.Element {
  const rows = users.map((user) => (
    <Table.Tr key={user.id} data-cy={`user-row-${String(user.id)}`}>
      <Table.Td>
        <Text fw={500}>{user.name}</Text>
        <Text size="sm" c="dimmed">
          {user.email}
        </Text>
      </Table.Td>
      <Table.Td>{ROLE_LABELS[user.role]}</Table.Td>
      <Table.Td style={{ whiteSpace: 'nowrap' }}>
        <Badge color={user.isActive ? 'green' : 'gray'} variant="light" style={{ flexShrink: 0 }}>
          {user.isActive ? 'Activ' : 'Dezactivat'}
        </Badge>
      </Table.Td>
      <Table.Td style={{ whiteSpace: 'nowrap' }}>
        <Badge
          color={user.twoFactorEnabled ? 'blue' : 'gray'}
          variant="outline"
          style={{ flexShrink: 0 }}
        >
          {user.twoFactorEnabled ? 'Activă' : 'Inactivă'}
        </Badge>
      </Table.Td>
      <Table.Td>{user.teams.map((team) => team.name).join(', ') || '-'}</Table.Td>
      <Table.Td>
        <Group gap={4} wrap="nowrap">
          <Tooltip label="Modifică">
            <ActionIcon
              variant="subtle"
              aria-label={`Modifică ${user.name}`}
              onClick={() => {
                onEdit(user);
              }}
            >
              <IconPencil size={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={user.isActive ? 'Dezactivează' : 'Reactivează'}>
            <ActionIcon
              variant="subtle"
              color={user.isActive ? 'red' : 'green'}
              aria-label={`${user.isActive ? 'Dezactivează' : 'Reactivează'} ${user.name}`}
              onClick={() => {
                onToggleActive(user);
              }}
            >
              {user.isActive ? <IconUserOff size={18} /> : <IconUserCheck size={18} />}
            </ActionIcon>
          </Tooltip>
        </Group>
      </Table.Td>
    </Table.Tr>
  ));

  return (
    <Table.ScrollContainer minWidth={860}>
      <Table striped highlightOnHover verticalSpacing="sm">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Utilizator</Table.Th>
            <Table.Th>Rol</Table.Th>
            <Table.Th miw={120}>Stare</Table.Th>
            <Table.Th>Verificare în 2 pași</Table.Th>
            <Table.Th>Echipe</Table.Th>
            <Table.Th />
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>{rows}</Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
