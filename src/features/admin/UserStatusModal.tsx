import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';

import type { UserAccount } from '../../api/types';
import { useSaveUser } from './useAdmin';
import { toStatusRequest } from './userFormSchema';

interface UserStatusModalProps {
  /** Contul a cărui stare se schimbă; `null` când fereastra e închisă. */
  user: UserAccount | null;
  onClose: () => void;
}

/**
 * Confirmarea dezactivării sau reactivării unui cont (`PUT /users/{id}` cu `isActive`). Un cont
 * dezactivat nu se mai poate autentifica, iar sesiunile deschise ale contului se închid.
 */
export function UserStatusModal({ user, onClose }: UserStatusModalProps): React.JSX.Element {
  const save = useSaveUser();
  const deactivate = user?.isActive ?? true;

  const close = (): void => {
    save.reset();
    onClose();
  };

  const confirm = (): void => {
    if (user === null) {
      return;
    }
    save.mutate(
      { userId: user.id, body: toStatusRequest(user, !user.isActive) },
      {
        onSuccess: (saved) => {
          notifications.show({
            color: 'green',
            message: `Contul lui ${saved.name} a fost ${saved.isActive ? 'reactivat' : 'dezactivat'}.`,
          });
          close();
        },
      },
    );
  };

  return (
    <Modal
      opened={user !== null}
      onClose={close}
      title={deactivate ? 'Dezactivezi contul?' : 'Reactivezi contul?'}
    >
      <Stack gap="md">
        {save.error && (
          <Alert color="red" title="Starea contului nu s-a schimbat" data-cy="status-error">
            {save.error.message}
          </Alert>
        )}
        <Text>
          {deactivate ? (
            <>
              <b>{user?.name}</b> nu se va mai putea autentifica, iar sesiunile deschise ale
              contului se închid. Rezervările și istoricul contului rămân în aplicație.
            </>
          ) : (
            <>
              <b>{user?.name}</b> se va putea autentifica din nou cu parola contului.
            </>
          )}
        </Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={close}>
            Renunță
          </Button>
          <Button
            color={deactivate ? 'red' : 'green'}
            loading={save.isPending}
            onClick={confirm}
            data-cy="status-confirm"
          >
            {deactivate ? 'Dezactivează' : 'Reactivează'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
