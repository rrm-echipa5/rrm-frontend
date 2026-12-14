import { Box, Group, SimpleGrid, Text } from '@mantine/core';
import dayjs from 'dayjs';

import type { AffectedReservation } from '../../api/types';
import { MAX_SLOTS, previewSlots } from './previewSlots';

interface PreviewStripProps {
  start: string;
  end: string | null;
  affected: AffectedReservation[];
}

/**
 * Previzualizarea în calendar (wireframe-ul 4.3): orele blocate din prima zi a intervalului, cu
 * rezervările care vor fi anulate marcate separat.
 */
export function PreviewStrip({ start, end, affected }: PreviewStripProps): React.JSX.Element {
  const slots = previewSlots(start, end, affected);
  return (
    <div data-cy="maintenance-preview">
      <Text fw={600} size="sm" mb={6}>
        Previzualizare în calendar · {dayjs(start).locale('ro').format('dddd, D MMMM')}
      </Text>
      <SimpleGrid cols={{ base: 5, sm: MAX_SLOTS }} spacing={6}>
        {slots.map((slot) => (
          <div key={slot.start.toISOString()}>
            <Text size="xs" c="dimmed">
              {slot.start.format('HH:mm')}
            </Text>
            <Box
              py={6}
              px={2}
              ta="center"
              bg={slot.cancelled ? 'red.0' : 'dark.6'}
              c={slot.cancelled ? 'red.8' : 'white'}
              bd={slot.cancelled ? '1px solid var(--mantine-color-red-3)' : undefined}
              style={{ borderRadius: 'var(--mantine-radius-sm)' }}
            >
              <Text fz={10} truncate>
                {slot.cancelled ? 'Anulată' : 'Mentenanță'}
              </Text>
            </Box>
          </div>
        ))}
      </SimpleGrid>
      {end === null && (
        <Group mt={6}>
          <Text size="xs" c="dimmed">
            Durată nedeterminată: resursa rămâne blocată până la reactivare.
          </Text>
        </Group>
      )}
    </div>
  );
}
