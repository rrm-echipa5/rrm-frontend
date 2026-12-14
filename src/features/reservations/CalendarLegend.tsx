import { Badge, Group } from '@mantine/core';

import { ENTRY_STYLES, OWN_ENTRY_STYLE, SELECTION_STYLE } from './calendarLabels';

/** Legenda culorilor, ca sub calendarul din wireframe-ul 4.1. */
export function CalendarLegend(): React.JSX.Element {
  const items = [...Object.values(ENTRY_STYLES), OWN_ENTRY_STYLE, SELECTION_STYLE];
  return (
    <Group gap="xs">
      {items.map((item) => (
        <Badge key={item.label} color={item.color} variant="light" tt="none" fw={500}>
          {item.label}
        </Badge>
      ))}
    </Group>
  );
}
