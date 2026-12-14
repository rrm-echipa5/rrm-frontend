import { Alert, Button, Center, Grid, Group, Loader, Stack, Text, Title } from '@mantine/core';
import { IconUserPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { useParams } from 'react-router';

import type { ProjectBudget, TeamDetail, TeamMember } from '../../api/types';
import { canManageTeam } from '../users/permissions';
import { useCurrentUser } from '../users/useCurrentUser';
import { AddMemberModal } from './AddMemberModal';
import { ProjectBudgetsCard } from './ProjectBudgetsCard';
import { ProjectFormModal } from './ProjectFormModal';
import { RemoveMemberModal } from './RemoveMemberModal';
import { TeamMembersTable } from './TeamMembersTable';
import { useTeam } from './useTeams';

/** Proiectul deschis în formular: `null` = închis, `'new'` = proiect nou. */
type ProjectEditing = ProjectBudget | 'new' | null;

/** Cheia formularului de proiect: alt proiect deschis înseamnă un formular nou. */
function projectFormKey(project: ProjectEditing): string {
  if (project === null || project === 'new') {
    return String(project);
  }
  return `project-${String(project.id)}`;
}

/**
 * Pagina echipei (prototipul 9.2): coordonatorul, membrii cu rolul lor și proiectele cu bugetul de
 * ore. Coordonatorul și `SYSTEM_ADMIN` adaugă și scot membri și adaugă sau modifică proiecte.
 */
export function TeamPage(): React.JSX.Element {
  const teamId = Number(useParams()['teamId']);
  const team = useTeam(teamId);

  if (team.isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (team.isError) {
    const title = team.error.status === 403 ? 'Acces refuzat' : 'Echipa nu poate fi afișată';
    return (
      <Alert color="red" title={title} mt="md">
        {team.error.message}
      </Alert>
    );
  }
  return <TeamContent team={team.data} />;
}

interface TeamContentProps {
  team: TeamDetail;
}

function TeamContent({ team }: TeamContentProps): React.JSX.Element {
  const user = useCurrentUser().data;
  const canManage = canManageTeam(user, team);
  const [addingMember, setAddingMember] = useState(false);
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const [project, setProject] = useState<ProjectEditing>(null);

  return (
    <Stack gap="lg" py="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={2}>{team.name}</Title>
          <Text c="dimmed">
            Coordonator: {team.coordinator.name} · {team.members.length} membri ·{' '}
            {team.projects.length} proiecte
          </Text>
        </div>
        {canManage && (
          <Button
            variant="default"
            leftSection={<IconUserPlus size={16} />}
            onClick={() => {
              setAddingMember(true);
            }}
          >
            Adaugă membru
          </Button>
        )}
      </Group>
      <Grid gap="lg">
        <Grid.Col span={{ base: 12, md: 7 }}>
          <Title order={4} mb="sm">
            Membri
          </Title>
          <TeamMembersTable members={team.members} canManage={canManage} onRemove={setRemoving} />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 5 }}>
          <ProjectBudgetsCard
            projects={team.projects}
            canManage={canManage}
            onAdd={() => {
              setProject('new');
            }}
            onEdit={setProject}
          />
        </Grid.Col>
      </Grid>
      <AddMemberModal
        team={team}
        opened={addingMember}
        onClose={() => {
          setAddingMember(false);
        }}
      />
      <RemoveMemberModal
        team={team}
        member={removing}
        onClose={() => {
          setRemoving(null);
        }}
      />
      <ProjectFormModal
        key={projectFormKey(project)}
        teamId={team.id}
        opened={project !== null}
        project={project === 'new' ? null : project}
        onClose={() => {
          setProject(null);
        }}
      />
    </Stack>
  );
}
