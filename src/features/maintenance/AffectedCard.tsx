import { Badge, Card, Group, Radio, Stack, Text, Title } from '@mantine/core';

import type { AffectedReservation, InProgressHandling, MaintenancePreview } from '../../api/types';
import { RESERVATION_STATUS_BADGES } from '../reservations/reservationLabels';
import { formatInterval } from './maintenanceForm';

function AffectedRow({ item }: { item: AffectedReservation }): React.JSX.Element {
  const badge = RESERVATION_STATUS_BADGES[item.status];
  const hours = item.hoursReturned ?? 0;
  return (
    <Group justify="space-between" wrap="nowrap" p="sm" bg="gray.0" style={{ borderRadius: 8 }}>
      <div>
        <Text size="sm" fw={600}>
          {item.requester.name} · {formatInterval(item)}
        </Text>
        <Text size="xs" c="dimmed">
          {hours > 0
            ? `${String(hours)} h revin în bugetul „${item.project.title}”`
            : 'cererea se anulează'}
        </Text>
      </div>
      <Badge variant="light" color={badge.color} style={{ flexShrink: 0 }}>
        {badge.label}
      </Badge>
    </Group>
  );
}

interface AffectedCardProps {
  preview: MaintenancePreview | undefined;
  loading: boolean;
  handling: InProgressHandling | null;
  onHandlingChange: (handling: InProgressHandling) => void;
}

/**
 * Rezervările și cererile care vor fi anulate și, dacă există, sesiunea în desfășurare, cu
 * alegerea între amânarea mentenanței și întreruperea sesiunii.
 */
export function AffectedCard({
  preview,
  loading,
  handling,
  onHandlingChange,
}: AffectedCardProps): React.JSX.Element {
  const affected = preview?.affectedReservations ?? [];
  const session = preview?.inProgressReservation ?? null;
  return (
    <Card withBorder padding="lg" data-cy="maintenance-affected">
      <Title order={4} mb="sm">
        Afectate de blocare{preview === undefined ? '' : ` (${String(affected.length)})`}
      </Title>
      <EmptyState preview={preview} loading={loading} />
      <Stack gap="xs">
        {affected.map((item) => (
          <AffectedRow key={item.id} item={item} />
        ))}
      </Stack>
      {preview !== undefined && preview.totalHoursReturned > 0 && (
        <Text size="sm" mt="sm">
          În total revin în bugete {preview.totalHoursReturned} h.
        </Text>
      )}
      {session !== null && (
        <SessionChoice session={session} handling={handling} onChange={onHandlingChange} />
      )}
    </Card>
  );
}

function EmptyState({
  preview,
  loading,
}: {
  preview: MaintenancePreview | undefined;
  loading: boolean;
}): React.JSX.Element | null {
  if (preview === undefined) {
    return (
      <Text size="sm" c="dimmed">
        {loading ? 'Se verifică intervalul…' : 'Completează intervalul și motivul.'}
      </Text>
    );
  }
  if (preview.affectedReservations.length > 0) {
    return null;
  }
  return (
    <Text size="sm" c="dimmed">
      Nicio rezervare sau cerere nu se suprapune cu intervalul.
    </Text>
  );
}

interface SessionChoiceProps {
  session: AffectedReservation;
  handling: InProgressHandling | null;
  onChange: (handling: InProgressHandling) => void;
}

/** Alegerea pentru sesiunea în desfășurare: amânarea mentenanței sau întreruperea sesiunii. */
function SessionChoice({ session, handling, onChange }: SessionChoiceProps): React.JSX.Element {
  return (
    <Radio.Group
      mt="md"
      label={`${session.requester.name} folosește resursa acum (${formatInterval(session)})`}
      value={handling}
      onChange={(value) => {
        onChange(value);
      }}
      withAsterisk
    >
      <Stack gap={6} mt={6}>
        <Radio value="POSTPONE_START" label="Amână începutul până la sfârșitul sesiunii" />
        <Radio value="INTERRUPT" label="Întrerupe sesiunea acum" />
      </Stack>
    </Radio.Group>
  );
}
