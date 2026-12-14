import {
  Alert,
  Anchor,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Pagination,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { Link } from 'react-router';

import type { CurrentUser, TeamRef, TeamSummary } from '../../api/types';
import { canCreateTeam, canListTeams } from '../users/permissions';
import { useCurrentUser } from '../users/useCurrentUser';
import { CreateTeamModal } from './CreateTeamModal';
import { useTeamList } from './useTeams';

const PAGE_SIZE = 20;

/**
 * Echipele de cercetare. `SYSTEM_ADMIN` vede toate echipele și creează echipe cu coordonatorul ales,
 * un cercetător vede echipele lui și poate crea una pe care o coordonează, iar un student vede
 * echipele din profil.
 */
export function TeamsPage(): React.JSX.Element {
  const user = useCurrentUser();
  const [creating, setCreating] = useState(false);
  if (user.data === undefined) {
    return user.isError ? (
      <Alert color="red">{user.error.message}</Alert>
    ) : (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  const role = user.data.role;
  return (
    <Stack gap="lg" py="md">
      <Group justify="space-between">
        <div>
          <Title order={2}>Echipe de cercetare</Title>
          <Text c="dimmed">Membrii și bugetele de ore ale proiectelor fiecărei echipe.</Text>
        </div>
        {canCreateTeam(role) && (
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={() => {
              setCreating(true);
            }}
          >
            Echipă nouă
          </Button>
        )}
      </Group>
      {canListTeams(role) ? <TeamsTable /> : <MyTeams user={user.data} />}
      <CreateTeamModal
        opened={creating}
        choosesCoordinator={role === 'SYSTEM_ADMIN'}
        onClose={() => {
          setCreating(false);
        }}
      />
    </Stack>
  );
}

function teamLink(team: Pick<TeamRef, 'id' | 'name'>): React.JSX.Element {
  return (
    <Anchor component={Link} to={`/teams/${String(team.id)}`} fw={500}>
      {team.name}
    </Anchor>
  );
}

/** Lista paginată din `GET /teams`. */
function TeamsTable(): React.JSX.Element {
  const [page, setPage] = useState(0);
  const teams = useTeamList(page, PAGE_SIZE);
  if (teams.isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (teams.isError) {
    return <Alert color="red">{teams.error.message}</Alert>;
  }
  if (teams.data.content.length === 0) {
    return <Text c="dimmed">Nu există încă nicio echipă.</Text>;
  }
  return (
    <Stack>
      <Card withBorder padding={0} radius="md">
        <Table verticalSpacing="sm" horizontalSpacing="md" data-cy="teams-table">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Echipa</Table.Th>
              <Table.Th>Coordonator</Table.Th>
              <Table.Th>Membri</Table.Th>
              <Table.Th>Proiecte</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {teams.data.content.map((team: TeamSummary) => (
              <Table.Tr key={team.id}>
                <Table.Td>{teamLink(team)}</Table.Td>
                <Table.Td>{team.coordinator.name}</Table.Td>
                <Table.Td>{team.membersCount}</Table.Td>
                <Table.Td>{team.projectsCount}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card>
      {teams.data.page.totalPages > 1 && (
        <Pagination
          total={teams.data.page.totalPages}
          value={page + 1}
          onChange={(value) => {
            setPage(value - 1);
          }}
        />
      )}
    </Stack>
  );
}

/** Echipele unui student, din profilul lui (`GET /users/me`). */
function MyTeams({ user }: { user: CurrentUser }): React.JSX.Element {
  if (user.teams.length === 0) {
    return (
      <Text c="dimmed">
        Nu faci parte din nicio echipă. Coordonatorul echipei tale te poate adăuga.
      </Text>
    );
  }
  return (
    <Stack gap="xs">
      {user.teams.map((team) => (
        <Card key={team.id} withBorder radius="md">
          {teamLink(team)}
          {team.coordinator !== undefined && (
            <Text size="sm" c="dimmed">
              Coordonator: {team.coordinator.name}
            </Text>
          )}
        </Card>
      ))}
    </Stack>
  );
}
