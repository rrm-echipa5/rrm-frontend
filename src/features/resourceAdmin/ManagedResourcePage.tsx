import {
  Alert,
  Anchor,
  Badge,
  Breadcrumbs,
  Button,
  Center,
  Group,
  Loader,
  Stack,
  Title,
} from '@mantine/core';
import { Link, useParams } from 'react-router';

import { STATUS_BADGES } from '../resources/resourceLabels';
import { useResourceDetail } from '../resources/useResources';
import { canEditResource } from '../users/permissions';
import { useCurrentUser } from '../users/useCurrentUser';
import { CertificationsSection } from './CertificationsSection';
import { UsageRulesForm } from './UsageRulesForm';

/**
 * Pagina resursei administrate (prototipul 9.3): regulile de utilizare cu fluxul de aprobare și
 * certificările utilizatorilor. O văd administratorul resursei și `SYSTEM_ADMIN`.
 */
export function ManagedResourcePage(): React.JSX.Element {
  const resourceId = Number(useParams()['resourceId']);
  const detail = useResourceDetail(Number.isInteger(resourceId) ? resourceId : null);
  const user = useCurrentUser().data;

  if (detail.isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (detail.isError) {
    return (
      <Alert color="red" title="Resursa nu poate fi afișată" mt="md">
        {detail.error.message}
      </Alert>
    );
  }
  const resource = detail.data;
  if (!canEditResource(user, resource)) {
    return (
      <Alert color="yellow" title="Nu administrezi această resursă" mt="md">
        Regulile și certificările le gestionează administratorul resursei (
        {resource.administrator.name}) și administratorii de sistem.
      </Alert>
    );
  }
  return (
    <Stack gap="lg" py="md">
      <Breadcrumbs>
        <Anchor component={Link} to="/resources">
          Resurse
        </Anchor>
        <span>{resource.name}</span>
      </Breadcrumbs>
      <Group justify="space-between">
        <Group gap="sm">
          <Title order={2}>{resource.name}</Title>
          <Badge color={STATUS_BADGES[resource.status].color} variant="light">
            {STATUS_BADGES[resource.status].label}
          </Badge>
        </Group>
        <Group gap="md">
          <Anchor component={Link} to={`/catalog/${String(resource.id)}`}>
            Vezi fișa din catalog
          </Anchor>
          <Button
            component={Link}
            to={`/resources/${String(resource.id)}/maintenance`}
            variant="default"
          >
            Blochează pentru mentenanță
          </Button>
        </Group>
      </Group>
      <UsageRulesForm key={resource.usageRule.updatedAt ?? 'rules'} resource={resource} />
      <CertificationsSection resourceId={resource.id} />
    </Stack>
  );
}
