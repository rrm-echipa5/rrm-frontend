import { ActionIcon, Badge, Card, Group, Table, Text, Tooltip } from '@mantine/core';
import { IconUserMinus } from '@tabler/icons-react';

import type { TeamMember } from '../../api/types';
import { formatDate } from '../resources/formatters';
import { ROLE_LABELS } from '../users/roleLabels';

interface TeamMembersTableProps {
  members: TeamMember[];
  /** Coordonatorul și `SYSTEM_ADMIN` pot scoate membri; ceilalți văd doar lista. */
  canManage: boolean;
  onRemove: (member: TeamMember) => void;
}

/** Membrii echipei, cu rolul lor; coordonatorul e marcat și nu poate fi scos. */
export function TeamMembersTable({
  members,
  canManage,
  onRemove,
}: TeamMembersTableProps): React.JSX.Element {
  return (
    <Card withBorder padding={0} radius="md">
      <Table verticalSpacing="sm" horizontalSpacing="md" data-cy="team-members">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Membru</Table.Th>
            <Table.Th>Rol</Table.Th>
            <Table.Th>În echipă din</Table.Th>
            {canManage && <Table.Th aria-label="Acțiuni" />}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {members.map((member) => (
            <Table.Tr key={member.user.id}>
              <Table.Td>
                <Group gap="xs">
                  <Text fw={500}>{member.user.name}</Text>
                  {member.coordinator && (
                    <Badge size="sm" variant="light">
                      Coordonator
                    </Badge>
                  )}
                </Group>
                {member.user.email !== undefined && member.user.email !== null && (
                  <Text size="xs" c="dimmed">
                    {member.user.email}
                  </Text>
                )}
              </Table.Td>
              <Table.Td>{ROLE_LABELS[member.role]}</Table.Td>
              <Table.Td>{formatDate(member.joinedAt)}</Table.Td>
              {canManage && (
                <Table.Td align="right">
                  {!member.coordinator && (
                    <Tooltip label="Scoate din echipă">
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        aria-label={`Scoate pe ${member.user.name} din echipă`}
                        onClick={() => {
                          onRemove(member);
                        }}
                      >
                        <IconUserMinus size={18} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </Table.Td>
              )}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Card>
  );
}
