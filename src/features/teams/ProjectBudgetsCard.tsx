import { Button, Card, Group, Progress, Stack, Text, Title } from '@mantine/core';
import { IconPencil, IconPlus } from '@tabler/icons-react';

import type { ProjectBudget } from '../../api/types';
import { formatHours, usedPercent } from './teamFormSchema';

interface ProjectBudgetsCardProps {
  projects: ProjectBudget[];
  canManage: boolean;
  onAdd: () => void;
  onEdit: (project: ProjectBudget) => void;
}

/** Culoarea barei: roșie la buget epuizat, portocalie peste 80%. */
function barColor(percent: number): string {
  if (percent >= 100) {
    return 'red';
  }
  return percent >= 80 ? 'orange' : 'blue';
}

/** Proiectele active ale echipei, fiecare cu bara bugetului de ore (consumat / rămas). */
export function ProjectBudgetsCard({
  projects,
  canManage,
  onAdd,
  onEdit,
}: ProjectBudgetsCardProps): React.JSX.Element {
  return (
    <Card withBorder radius="md" padding="lg" data-cy="team-projects">
      <Group justify="space-between" mb="md">
        <Title order={4}>Proiecte și bugete de ore</Title>
        {canManage && (
          <Button variant="default" size="xs" leftSection={<IconPlus size={14} />} onClick={onAdd}>
            Adaugă proiect
          </Button>
        )}
      </Group>
      {projects.length === 0 && (
        <Text c="dimmed" size="sm">
          Echipa nu are încă proiecte. Fără un proiect cu buget, membrii nu pot cere rezervări.
        </Text>
      )}
      <Stack gap="md">
        {projects.map((project) => {
          const percent = usedPercent(project);
          return (
            <div key={project.id} data-cy="project-budget">
              <Group justify="space-between" wrap="nowrap" gap="xs">
                <Text fw={600} size="sm">
                  {project.title}
                </Text>
                {canManage && (
                  <Button
                    variant="subtle"
                    size="compact-xs"
                    leftSection={<IconPencil size={12} />}
                    aria-label={`Modifică proiectul ${project.title}`}
                    onClick={() => {
                      onEdit(project);
                    }}
                  >
                    Modifică
                  </Button>
                )}
              </Group>
              <Progress
                value={percent}
                color={barColor(percent)}
                mt={6}
                aria-label={`Buget consumat: ${project.title}`}
              />
              <Text size="xs" c="dimmed" mt={4}>
                {formatHours(project.usedHours)} h folosite din {formatHours(project.budgetHours)} h
                · rămân {formatHours(project.remainingHours)} h
              </Text>
            </div>
          );
        })}
      </Stack>
    </Card>
  );
}
