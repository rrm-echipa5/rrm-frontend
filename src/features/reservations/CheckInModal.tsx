import {
  Alert,
  Button,
  Group,
  Modal,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';

import type { CheckInMethod, ReservationSummary } from '../../api/types';
import { formatTimeRange } from '../resources/formatters';
import { errorMessage } from '../resources/resourceFormSchema';
import { useCheckInReservation } from './useMyReservations';

interface CheckInModalProps {
  reservation: ReservationSummary | null;
  onClose: () => void;
}

/** Dialogul de check-in (`WEB` sau `QR`) pentru o rezervare confirmată (KAN-79, KAN-204). */
export function CheckInModal({ reservation, onClose }: CheckInModalProps): React.JSX.Element {
  const checkIn = useCheckInReservation();
  const [method, setMethod] = useState<CheckInMethod>('WEB');
  const [qrCode, setQrCode] = useState('');

  const close = (): void => {
    setMethod('WEB');
    setQrCode('');
    checkIn.reset();
    onClose();
  };

  const submit = (): void => {
    if (reservation === null) {
      return;
    }
    const body = method === 'QR' ? { method, qrCode: qrCode.trim() } : { method };
    checkIn.mutate(
      { reservationId: reservation.id, body },
      {
        onSuccess: () => {
          notifications.show({
            color: 'teal',
            message: `Check-in înregistrat pentru „${reservation.resource.name}”.`,
          });
          close();
        },
      },
    );
  };

  const disabled = method === 'QR' && qrCode.trim() === '';

  return (
    <Modal opened={reservation !== null} onClose={close} title="Check-in rezervare">
      {reservation && (
        <Stack gap="md">
          <Text size="sm">
            Confirmă prezența la <strong>{reservation.resource.name}</strong> (
            {formatTimeRange(reservation.start, reservation.end)}).
          </Text>
          <SegmentedControl
            value={method}
            onChange={(value) => {
              setMethod(value);
              checkIn.reset();
            }}
            data={[
              { value: 'WEB', label: 'Din aplicație (WEB)' },
              { value: 'QR', label: 'Cod QR resursă' },
            ]}
          />
          {method === 'QR' && (
            <TextInput
              label="Codul QR de pe resursă"
              placeholder="Ex.: RRM-R7-6f1c2a"
              required
              maxLength={64}
              value={qrCode}
              onChange={(event) => {
                setQrCode(event.currentTarget.value);
              }}
            />
          )}
          {checkIn.isError && (
            <Alert color="red" title="Check-in-ul a eșuat">
              {errorMessage(checkIn.error)}
            </Alert>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={close} disabled={checkIn.isPending}>
              Renunță
            </Button>
            <Button color="teal" disabled={disabled} loading={checkIn.isPending} onClick={submit}>
              Confirmă check-in
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}
