import { Button, Group, Modal, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';

import type { TeamDetail, TeamMember } from '../../api/types';
import { useRemoveTeamMember } from './useTeams';

interface RemoveMemberModalProps {
  team: TeamDetail;
  /** Membrul de scos; `null` când fereastra e închisă. */
  member: TeamMember | null;
  onClose: () => void;
}

/** Confirmarea scoaterii unui membru (`DELETE /teams/{teamId}/members/{userId}`). */
export function RemoveMemberModal({
  team,
  member,
  onClose,
}: RemoveMemberModalProps): React.JSX.Element {
  const remove = useRemoveTeamMember(team.id);

  const confirm = (): void => {
    if (member === null) {
      return;
    }
    remove.mutate(member.user.id, {
      onSuccess: () => {
        notifications.show({
          color: 'green',
          message: `${member.user.name} nu mai face parte din echipa „${team.name}”.`,
        });
        onClose();
      },
      onError: (error) => {
        notifications.show({ color: 'red', title: 'Nu s-a putut scoate', message: error.message });
        onClose();
      },
    });
  };

  return (
    <Modal opened={member !== null} onClose={onClose} title="Scoți membrul din echipă?">
      <Text>
        <b>{member?.user.name}</b> nu va mai putea rezerva pe proiectele echipei. Rezervările lui
        confirmate rămân valabile.
      </Text>
      <Group justify="flex-end" mt="lg">
        <Button variant="default" onClick={onClose}>
          Renunță
        </Button>
        <Button color="red" loading={remove.isPending} onClick={confirm}>
          Scoate din echipă
        </Button>
      </Group>
    </Modal>
  );
}
