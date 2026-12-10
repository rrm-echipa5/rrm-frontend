import { Alert, Button, Group, Text } from '@mantine/core';
import dayjs from 'dayjs';

import type { MaintenanceBlock } from '../../api/types';
import { WORK_TYPE_LABELS } from '../resources/resourceLabels';

interface OverlapAlertProps {
  existing: MaintenanceBlock;
  onExtend: () => void;
}

/** Răspunsul 409: mentenanța existentă, cu propunerea de a o extinde în loc de una nouă. */
export function OverlapAlert({ existing, onExtend }: OverlapAlertProps): React.JSX.Element {
  const end = existing.end
    ? dayjs(existing.end).locale('ro').format('D MMM YYYY, HH:mm')
    : 'nedeterminat';
  return (
    <Alert color="orange" title="Intervalul se suprapune cu o mentenanță programată">
      <Text size="sm">
        {WORK_TYPE_LABELS[existing.workType]}:{' '}
        {dayjs(existing.start).locale('ro').format('D MMM YYYY, HH:mm')} – {end}
        {existing.reason ? ` (${existing.reason})` : ''}
      </Text>
      <Group mt="sm">
        <Button size="xs" variant="light" color="orange" onClick={onExtend}>
          Extinde mentenanța existentă
        </Button>
      </Group>
    </Alert>
  );
}
