import { Alert, Button, Group, Modal, Stack } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';

import type { TeamDetail } from '../../api/types';
import { UserSearchSelect } from './UserSearchSelect';
import { useAddTeamMember } from './useTeams';

interface AddMemberModalProps {
  team: TeamDetail;
  opened: boolean;
  onClose: () => void;
}

/** Adaugă în echipă un student sau un cercetător activ (`POST /teams/{teamId}/members`). */
export function AddMemberModal({ team, opened, onClose }: AddMemberModalProps): React.JSX.Element {
  const [userId, setUserId] = useState<number | null>(null);
  const add = useAddTeamMember(team.id);

  const close = (): void => {
    setUserId(null);
    add.reset();
    onClose();
  };

  const submit = (): void => {
    if (userId === null) {
      return;
    }
    add.mutate(userId, {
      onSuccess: (member) => {
        notifications.show({
          color: 'green',
          message: `${member.user.name} a fost adăugat în echipa „${team.name}”.`,
        });
        close();
      },
    });
  };

  return (
    <Modal opened={opened} onClose={close} title="Adaugă un membru">
      <Stack>
        {add.error !== null && <Alert color="red">{add.error.message}</Alert>}
        <UserSearchSelect
          label="Student sau cercetător"
          roles={['STUDENT', 'RESEARCHER']}
          value={userId}
          onChange={setUserId}
          excludeIds={team.members.map((member) => member.user.id)}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={close}>
            Renunță
          </Button>
          <Button disabled={userId === null} loading={add.isPending} onClick={submit}>
            Adaugă în echipă
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
