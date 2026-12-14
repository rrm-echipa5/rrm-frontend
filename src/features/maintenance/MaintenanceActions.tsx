import { Alert, Button, Card, Checkbox, Group, Stack, Text, Title } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';

import { OverlapAlert } from './OverlapAlert';
import type { MaintenanceEditor } from './useMaintenanceEditor';

interface MaintenanceActionsProps {
  editor: MaintenanceEditor;
  onCancel: () => void;
}

/** Notificările, erorile (inclusiv 409 cu propunerea de extindere) și confirmarea. */
export function MaintenanceActions({
  editor,
  onCancel,
}: MaintenanceActionsProps): React.JSX.Element {
  const existing = editor.error?.existingMaintenance ?? null;
  return (
    <Stack>
      <Card withBorder padding="lg">
        <Title order={4} mb="sm">
          Notificări
        </Title>
        <Checkbox
          label="Trimite pe e-mail și în aplicație"
          description="Fără bifă, utilizatorii afectați primesc doar notificarea în aplicație."
          checked={editor.values.notifyByEmail}
          onChange={(event) => {
            editor.setValues({ ...editor.values, notifyByEmail: event.currentTarget.checked });
          }}
        />
        <Text size="xs" c="dimmed" mt="xs">
          Solicitanții primesc motivul și sloturi alternative; coordonatorii lor sunt anunțați.
        </Text>
      </Card>
      {existing !== null && (
        <OverlapAlert
          existing={existing}
          onExtend={() => {
            editor.extend(existing);
          }}
        />
      )}
      {editor.error !== null && existing === null && (
        <Alert color="red">{editor.error.message}</Alert>
      )}
      {editor.sessionError !== null && <Alert color="red">{editor.sessionError}</Alert>}
      <Alert color="yellow" icon={<IconInfoCircle size={18} />}>
        Dacă închei mentenanța mai devreme, rezervările anulate nu se refac automat; utilizatorii
        sunt anunțați că pot rezerva din nou.
      </Alert>
      <Group grow>
        <Button variant="default" onClick={onCancel}>
          Renunță
        </Button>
        <Button loading={editor.saving} onClick={editor.submit}>
          {editor.editing === null ? 'Confirmă blocarea' : 'Salvează modificarea'}
        </Button>
      </Group>
    </Stack>
  );
}
