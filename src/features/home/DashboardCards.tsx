import { Anchor, Badge, Button, Card, Group, Progress, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

import type {
  ApproverActivity,
  MyActivity,
  ProjectBudget,
  ReservationSummary,
  ResourceRef,
  SystemOverview,
} from '../../api/types';
import { formatTimeRange } from '../resources/formatters';
import { isCheckInTime } from './checkIn';

/**
 * Cadrul comun al unui card: titlul, conținutul și, opțional, legătura din colțul de jos. Un card
 * fără date rămâne pe pagină, cu un mesaj scurt, ca pagina să nu „sară” între încărcări.
 */
function DashboardCard({
  title,
  cy,
  children,
  link,
}: {
  title: string;
  cy: string;
  children: React.ReactNode;
  link?: { to: string; label: string };
}): React.JSX.Element {
  return (
    <Card withBorder padding="lg" data-cy={cy}>
      <Stack gap="sm" h="100%">
        <Title order={4}>{title}</Title>
        <Stack gap="xs" style={{ flexGrow: 1 }}>
          {children}
        </Stack>
        {link !== undefined && (
          <Anchor component={Link} to={link.to} size="sm">
            {link.label}
          </Anchor>
        )}
      </Stack>
    </Card>
  );
}

function EmptyText({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <Text size="sm" c="dimmed">
      {children}
    </Text>
  );
}

/** Un număr mare, cu eticheta sub el. */
function Figure({ value, label }: { value: number; label: string }): React.JSX.Element {
  return (
    <Stack gap={0}>
      <Text fz={32} fw={700} lh={1.1}>
        {value}
      </Text>
      <Text size="sm" c="dimmed">
        {label}
      </Text>
    </Stack>
  );
}

/** Rezervările confirmate următoare, cu legătura la „Rezervările mele”. */
export function UpcomingReservationsCard({
  reservations,
  now,
}: {
  reservations: ReservationSummary[];
  now: string;
}): React.JSX.Element {
  return (
    <DashboardCard
      title="Rezervările următoare"
      cy="dashboard-upcoming"
      link={{ to: '/reservations', label: 'Toate rezervările mele' }}
    >
      {reservations.length === 0 ? (
        <EmptyText>Nu ai rezervări confirmate în perioada următoare.</EmptyText>
      ) : (
        reservations.map((reservation) => (
          <Group key={reservation.id} justify="space-between" wrap="nowrap" align="flex-start">
            <Stack gap={0}>
              <Anchor component={Link} to={`/catalog/${String(reservation.resource.id)}`} fw={500}>
                {reservation.resource.name}
              </Anchor>
              <Text size="xs" c="dimmed">
                {formatTimeRange(reservation.start, reservation.end)} · {reservation.project.title}
              </Text>
            </Stack>
            {isCheckInTime(reservation, now) && (
              <Button component={Link} to="/reservations" size="compact-xs" color="green">
                Check-in
              </Button>
            )}
          </Group>
        ))
      )}
    </DashboardCard>
  );
}

/** Cererile proprii care așteaptă o decizie. */
export function PendingRequestsCard({ count }: { count: number }): React.JSX.Element {
  return (
    <DashboardCard
      title="Cererile mele în așteptare"
      cy="dashboard-pending"
      link={{ to: '/reservations', label: 'Vezi cererile' }}
    >
      {count === 0 ? (
        <EmptyText>Nu ai cereri care așteaptă aprobarea.</EmptyText>
      ) : (
        <Figure value={count} label={count === 1 ? 'cerere în așteptare' : 'cereri în așteptare'} />
      )}
    </DashboardCard>
  );
}

function ProjectBudgetRow({ project }: { project: ProjectBudget }): React.JSX.Element {
  const used = project.budgetHours > 0 ? (project.usedHours / project.budgetHours) * 100 : 100;
  return (
    <Stack gap={4}>
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <Text size="sm" fw={500} truncate>
          {project.title}
        </Text>
        <Text size="sm" style={{ whiteSpace: 'nowrap' }}>
          {project.remainingHours} h rămase din {project.budgetHours} h
        </Text>
      </Group>
      <Progress
        value={Math.min(used, 100)}
        color={project.remainingHours <= 0 ? 'red' : 'blue'}
        aria-label={`Bugetul proiectului ${project.title}`}
      />
      <Text size="xs" c="dimmed">
        {project.team.name}
      </Text>
    </Stack>
  );
}

/** Bugetul de ore al proiectelor din echipele utilizatorului. */
export function ProjectBudgetsCard({ projects }: { projects: ProjectBudget[] }): React.JSX.Element {
  return (
    <DashboardCard title="Bugetul proiectelor" cy="dashboard-projects">
      {projects.length === 0 ? (
        <EmptyText>Nu faci parte din niciun proiect cu buget de ore.</EmptyText>
      ) : (
        projects.map((project) => <ProjectBudgetRow key={project.id} project={project} />)
      )}
    </DashboardCard>
  );
}

/** Cererile care așteaptă decizia utilizatorului (coordonator sau administrator de resursă). */
export function AwaitingDecisionCard({ count }: { count: number }): React.JSX.Element {
  return (
    <DashboardCard title="Cereri de aprobat" cy="dashboard-approvals">
      {count === 0 ? (
        <EmptyText>Nicio cerere nu așteaptă decizia ta.</EmptyText>
      ) : (
        <Figure
          value={count}
          label={count === 1 ? 'cerere așteaptă decizia ta' : 'cereri așteaptă decizia ta'}
        />
      )}
    </DashboardCard>
  );
}

/** Resursele administrate de utilizator care sunt în mentenanță. */
export function MaintenanceCard({ resources }: { resources: ResourceRef[] }): React.JSX.Element {
  return (
    <DashboardCard title="Resurse în mentenanță" cy="dashboard-maintenance">
      {resources.length === 0 ? (
        <EmptyText>Nicio resursă administrată de tine nu e în mentenanță.</EmptyText>
      ) : (
        resources.map((resource) => (
          <Anchor key={resource.id} component={Link} to={`/catalog/${String(resource.id)}`}>
            {resource.name}
          </Anchor>
        ))
      )}
    </DashboardCard>
  );
}

/** Notificările necitite ale utilizatorului. */
export function NotificationsCard({ count }: { count: number }): React.JSX.Element {
  return (
    <DashboardCard title="Notificări" cy="dashboard-notifications">
      {count === 0 ? (
        <EmptyText>Nu ai notificări necitite.</EmptyText>
      ) : (
        <Figure value={count} label={count === 1 ? 'notificare necitită' : 'notificări necitite'} />
      )}
    </DashboardCard>
  );
}

/** Cifrele generale pentru administratorul de sistem. */
export function SystemOverviewCard({ system }: { system: SystemOverview }): React.JSX.Element {
  const { active, maintenance, faulty } = system.resourcesByStatus;
  return (
    <DashboardCard
      title="Pe scurt"
      cy="dashboard-system"
      link={{ to: '/resources', label: 'Administrează resursele' }}
    >
      <Group gap="xl">
        <Figure value={system.activeUsers} label="utilizatori activi" />
        <Figure value={system.reservationsThisWeek} label="rezervări săptămâna aceasta" />
      </Group>
      <Group gap="xs">
        <Badge color="green" variant="light">
          {active} active
        </Badge>
        <Badge color="orange" variant="light">
          {maintenance} în mentenanță
        </Badge>
        <Badge color="red" variant="light">
          {faulty} defecte
        </Badge>
      </Group>
    </DashboardCard>
  );
}

/** Secțiunea solicitantului: rezervările, cererile și proiectele. */
export function MyActivityCards({
  activity,
  now,
}: {
  activity: MyActivity;
  now: string;
}): React.JSX.Element {
  return (
    <>
      <UpcomingReservationsCard reservations={activity.upcomingReservations} now={now} />
      <PendingRequestsCard count={activity.pendingRequests} />
      <ProjectBudgetsCard projects={activity.projects} />
    </>
  );
}

/** Secțiunea aprobatorului: cererile de decis și resursele în mentenanță. */
export function ApproverCards({ approvals }: { approvals: ApproverActivity }): React.JSX.Element {
  return (
    <>
      <AwaitingDecisionCard count={approvals.awaitingMyDecision} />
      <MaintenanceCard resources={approvals.resourcesInMaintenance} />
    </>
  );
}
