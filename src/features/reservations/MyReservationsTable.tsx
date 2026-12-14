import { Anchor, Badge, Button, Group, Table, Text } from '@mantine/core';
import { Link } from 'react-router';

import type { ReservationSummary } from '../../api/types';
import { formatTimeRange } from '../resources/formatters';
import {
  CANCELLABLE_STATUSES,
  checkInWindow,
  RESERVATION_STATUS_BADGES,
} from './reservationLabels';

const TIME_FORMAT = new Intl.DateTimeFormat('ro-RO', { hour: '2-digit', minute: '2-digit' });

/** Rezervarea confirmată începe azi, mai târziu: rândul spune de la ce oră se face check-in. */
function startsLaterToday(reservation: ReservationSummary): boolean {
  const start = new Date(reservation.start);
  return (
    checkInWindow(reservation) === 'NOT_YET' && start.toDateString() === new Date().toDateString()
  );
}

interface CheckInActionProps {
  reservation: ReservationSummary;
  onCheckIn: (reservation: ReservationSummary) => void;
}

/** Butonul „Check-in” cât se poate face check-in; înainte, în ziua rezervării, de la ce oră. */
function CheckInAction({ reservation, onCheckIn }: CheckInActionProps): React.JSX.Element | null {
  if (reservation.status !== 'CONFIRMED') {
    return null;
  }
  if (startsLaterToday(reservation)) {
    return (
      <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
        Check-in de la {TIME_FORMAT.format(new Date(reservation.start))}
      </Text>
    );
  }
  if (checkInWindow(reservation) !== 'OPEN') {
    return null;
  }
  return (
    <Button
      size="xs"
      color="teal"
      variant="light"
      aria-label={`Check-in rezervarea ${String(reservation.id)}`}
      onClick={() => {
        onCheckIn(reservation);
      }}
    >
      Check-in
    </Button>
  );
}

interface RowActionsProps {
  reservation: ReservationSummary;
  onOpen: (reservation: ReservationSummary) => void;
  onCancel: (reservation: ReservationSummary) => void;
  onCheckIn: (reservation: ReservationSummary) => void;
  onCheckOut: (reservation: ReservationSummary) => void;
}

function ReservationRow({
  reservation,
  onOpen,
  onCancel,
  onCheckIn,
  onCheckOut,
}: RowActionsProps): React.JSX.Element {
  const badge = RESERVATION_STATUS_BADGES[reservation.status];
  return (
    <Table.Tr>
      <Table.Td>
        <Anchor component={Link} to={`/catalog/${String(reservation.resource.id)}`} fw={500}>
          {reservation.resource.name}
        </Anchor>
      </Table.Td>
      <Table.Td>{formatTimeRange(reservation.start, reservation.end)}</Table.Td>
      <Table.Td>{reservation.project.title}</Table.Td>
      <Table.Td>
        {/* `max-content`: celula nu mai taie „Anulată automat” la lățimea obișnuită a ferestrei. */}
        <Badge color={badge.color} variant="light" miw="max-content">
          {badge.label}
        </Badge>
      </Table.Td>
      <Table.Td>
        <Group gap="xs" wrap="nowrap" justify="flex-end">
          <Button
            size="xs"
            variant="default"
            aria-label={`Detalii rezervarea ${String(reservation.id)}`}
            onClick={() => {
              onOpen(reservation);
            }}
          >
            Detalii
          </Button>
          <CheckInAction reservation={reservation} onCheckIn={onCheckIn} />
          {reservation.status === 'IN_PROGRESS' && (
            <Button
              size="xs"
              color="blue"
              variant="light"
              aria-label={`Check-out rezervarea ${String(reservation.id)}`}
              onClick={() => {
                onCheckOut(reservation);
              }}
            >
              Check-out
            </Button>
          )}
          {CANCELLABLE_STATUSES.includes(reservation.status) && (
            <Button
              size="xs"
              color="red"
              variant="light"
              aria-label={`Anulează rezervarea ${String(reservation.id)}`}
              onClick={() => {
                onCancel(reservation);
              }}
            >
              Anulează
            </Button>
          )}
        </Group>
      </Table.Td>
    </Table.Tr>
  );
}

interface MyReservationsTableProps {
  reservations: ReservationSummary[];
  onOpen: (reservation: ReservationSummary) => void;
  onCancel: (reservation: ReservationSummary) => void;
  onCheckIn: (reservation: ReservationSummary) => void;
  onCheckOut: (reservation: ReservationSummary) => void;
}

/** Tabelul „Rezervările mele”, cu statusul colorat, detaliile, check-in/out și anularea. */
export function MyReservationsTable({
  reservations,
  onOpen,
  onCancel,
  onCheckIn,
  onCheckOut,
}: MyReservationsTableProps): React.JSX.Element {
  return (
    <Table.ScrollContainer minWidth={760}>
      <Table verticalSpacing="sm" highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Resursă</Table.Th>
            <Table.Th>Interval</Table.Th>
            <Table.Th>Proiect</Table.Th>
            <Table.Th>Stare</Table.Th>
            <Table.Th>
              <Text size="sm" fw={700} ta="right">
                Acțiuni
              </Text>
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {reservations.map((reservation) => (
            <ReservationRow
              key={reservation.id}
              reservation={reservation}
              onOpen={onOpen}
              onCancel={onCancel}
              onCheckIn={onCheckIn}
              onCheckOut={onCheckOut}
            />
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
