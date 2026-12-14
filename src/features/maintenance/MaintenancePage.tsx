import {
  Alert,
  Anchor,
  Breadcrumbs,
  Center,
  Grid,
  Loader,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { Link, useParams } from 'react-router';

import type { ResourceDetail } from '../../api/types';
import { useResourceDetail } from '../resources/useResources';
import { useCurrentUser } from '../users/useCurrentUser';
import { AffectedCard } from './AffectedCard';
import { MaintenanceActions } from './MaintenanceActions';
import { MaintenanceConfirmation } from './MaintenanceConfirmation';
import { MaintenanceFormCard } from './MaintenanceFormCard';
import { MaintenanceHistory } from './MaintenanceHistory';
import { useMaintenanceEditor } from './useMaintenanceEditor';

/**
 * Ecranul de blocare pentru mentenanță (wireframe-ul 4.3, prototipul 9.3): formularul cu
 * previzualizarea, rezervările afectate și confirmarea; dedesubt, istoricul mentenanțelor. Doar
 * administratorul resursei blochează resursa.
 */
export function MaintenancePage(): React.JSX.Element {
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
      <Alert color="red" mt="md">
        {detail.error.message}
      </Alert>
    );
  }
  if (user !== undefined && detail.data.administrator.id !== user.id) {
    return (
      <Alert color="yellow" title="Nu administrezi această resursă" mt="md">
        Resursa o poate bloca pentru mentenanță doar administratorul ei (
        {detail.data.administrator.name}).
      </Alert>
    );
  }
  return <MaintenanceContent resource={detail.data} />;
}

function MaintenanceContent({ resource }: { resource: ResourceDetail }): React.JSX.Element {
  const editor = useMaintenanceEditor(resource.id);
  const preview = editor.preview;
  return (
    <Stack gap="lg" py="md">
      <Breadcrumbs>
        <Anchor component={Link} to="/resources">
          Resurse
        </Anchor>
        <Anchor component={Link} to={`/resources/${String(resource.id)}`}>
          {resource.name}
        </Anchor>
        <span>Blocare pentru mentenanță</span>
      </Breadcrumbs>
      <div>
        <Title order={2}>
          {editor.editing === null ? 'Blochează pentru mentenanță' : 'Modifică mentenanța'}:{' '}
          {resource.name}
        </Title>
        <Text c="dimmed">
          Rezervările și cererile din interval se anulează, iar utilizatorii primesc sloturi
          alternative.
        </Text>
      </div>
      {editor.result !== null ? (
        <MaintenanceConfirmation result={editor.result} onDone={editor.reset} />
      ) : (
        <Grid gap="lg">
          <Grid.Col span={{ base: 12, md: 8 }}>
            <MaintenanceFormCard
              values={editor.values}
              errors={editor.errors}
              onChange={editor.setValues}
              startLocked={editor.editing?.status === 'ACTIVE'}
              preview={
                preview === undefined
                  ? null
                  : {
                      start: preview.start,
                      end: preview.end ?? null,
                      affected: preview.affectedReservations,
                    }
              }
            />
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Stack>
              <AffectedCard
                preview={editor.editing === null ? preview : undefined}
                loading={editor.previewLoading}
                handling={editor.values.inProgressHandling}
                onHandlingChange={(inProgressHandling) => {
                  editor.setValues({ ...editor.values, inProgressHandling });
                }}
              />
              <MaintenanceActions editor={editor} onCancel={editor.reset} />
            </Stack>
          </Grid.Col>
        </Grid>
      )}
      <MaintenanceHistory resourceId={resource.id} onEdit={editor.edit} />
    </Stack>
  );
}
