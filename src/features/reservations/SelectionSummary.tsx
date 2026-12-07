import { Alert, Button, Group, Text, Tooltip } from '@mantine/core';
import dayjs from 'dayjs';

import { formatMinutes, formatWeekdayTime } from '../resources/formatters';
import type { TimeRange } from './calendarSelection';

interface SelectionSummaryProps {
  selection: TimeRange | null;
  error: string | null;
}

function describe(range: TimeRange): string {
  const minutes = dayjs(range.end).diff(dayjs(range.start), 'minute');
  const end = dayjs(range.end).format('HH:mm');
  return `${formatWeekdayTime(range.start)} – ${end} (${formatMinutes(minutes)})`;
}

/** Intervalul ales în calendar, motivul pentru care nu e valid sau pasul următor (cererea). */
export function SelectionSummary({ selection, error }: SelectionSummaryProps): React.JSX.Element {
  if (error !== null) {
    return (
      <Alert color="red" title="Intervalul nu poate fi ales" data-cy="selection-summary">
        {error}
      </Alert>
    );
  }
  if (selection === null) {
    return (
      <Text size="sm" c="dimmed" data-cy="selection-summary">
        Alege un interval liber: click pe un slot (durata minimă) sau trage peste mai multe sloturi.
      </Text>
    );
  }
  return (
    <Group justify="space-between" data-cy="selection-summary">
      <Text size="sm">
        Selecția ta: <strong>{describe(selection)}</strong>
      </Text>
      <Tooltip label="Formularul cererii, cu intervalul completat, urmează (KAN-76).">
        <Button
          data-disabled
          aria-disabled
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Continuă cu cererea
        </Button>
      </Tooltip>
    </Group>
  );
}
