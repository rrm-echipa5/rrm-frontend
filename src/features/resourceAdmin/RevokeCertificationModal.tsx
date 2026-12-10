import { Alert, Button, Group, Modal, Stack, Text, Textarea } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';

import type { Certification } from '../../api/types';
import { useRevokeCertification } from './useResourceAdmin';

interface RevokeCertificationModalProps {
  resourceId: number;
  /** Certificarea de retras; `null` când fereastra e închisă. */
  certification: Certification | null;
  onClose: () => void;
}

/** Retragerea unei certificări, cu motiv (3-500 de caractere); utilizatorul e notificat. */
export function RevokeCertificationModal({
  resourceId,
  certification,
  onClose,
}: RevokeCertificationModalProps): React.JSX.Element {
  const [reason, setReason] = useState('');
  const [tooShort, setTooShort] = useState(false);
  const revoke = useRevokeCertification(resourceId, certification?.id ?? 0);

  const close = (): void => {
    setReason('');
    setTooShort(false);
    revoke.reset();
    onClose();
  };

  const confirm = (): void => {
    if (reason.trim().length < 3) {
      setTooShort(true);
      return;
    }
    revoke.mutate(reason.trim(), {
      onSuccess: (saved) => {
        notifications.show({
          color: 'green',
          message: `Certificarea lui ${saved.user.name} a fost retrasă.`,
        });
        close();
      },
    });
  };

  return (
    <Modal opened={certification !== null} onClose={close} title="Retragi certificarea?">
      <Stack>
        {revoke.error !== null && <Alert color="red">{revoke.error.message}</Alert>}
        <Text>
          <b>{certification?.user.name}</b> nu va mai putea rezerva resursa, iar cererile lui în
          așteptare nu vor mai putea fi aprobate. Rezervările deja confirmate rămân.
        </Text>
        <Textarea
          label="Motivul retragerii"
          withAsterisk
          autosize
          minRows={2}
          maxLength={500}
          value={reason}
          onChange={(event) => {
            setReason(event.currentTarget.value);
            setTooShort(false);
          }}
          error={tooShort ? 'Motivul trebuie să aibă cel puțin 3 caractere.' : undefined}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={close}>
            Renunță
          </Button>
          <Button color="red" loading={revoke.isPending} onClick={confirm}>
            Retrage certificarea
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
