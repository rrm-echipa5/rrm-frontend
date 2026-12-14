import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import { Controller, useForm } from 'react-hook-form';

import { teamFormSchema, type TeamFormValues } from './teamFormSchema';
import { UserSearchSelect } from './UserSearchSelect';
import { useTeamFormSubmit } from './useTeamFormSubmit';

interface CreateTeamModalProps {
  opened: boolean;
  /** `SYSTEM_ADMIN` alege coordonatorul; un cercetător devine el însuși coordonatorul. */
  choosesCoordinator: boolean;
  onClose: () => void;
}

/** Creează o echipă de cercetare (`POST /teams`), apoi deschide pagina ei. */
export function CreateTeamModal({
  opened,
  choosesCoordinator,
  onClose,
}: CreateTeamModalProps): React.JSX.Element {
  const form = useForm<TeamFormValues>({
    resolver: zodResolver(teamFormSchema),
    defaultValues: { name: '', coordinatorId: null },
  });
  const close = (): void => {
    form.reset();
    onClose();
  };
  const { onSubmit, isSaving } = useTeamFormSubmit(form, choosesCoordinator, close);
  const { errors } = form.formState;

  return (
    <Modal opened={opened} onClose={close} title="Echipă nouă">
      <form noValidate onSubmit={onSubmit}>
        <Stack>
          {errors.root?.message !== undefined && <Alert color="red">{errors.root.message}</Alert>}
          <TextInput
            label="Numele echipei"
            withAsterisk
            {...form.register('name')}
            error={errors.name?.message}
          />
          {choosesCoordinator ? (
            <Controller
              control={form.control}
              name="coordinatorId"
              render={({ field }) => (
                <UserSearchSelect
                  label="Coordonator (cercetător)"
                  roles={['RESEARCHER']}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.coordinatorId?.message}
                />
              )}
            />
          ) : (
            <Text size="sm" c="dimmed">
              Vei fi coordonatorul echipei și primul ei membru.
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={close}>
              Renunță
            </Button>
            <Button type="submit" loading={isSaving}>
              Creează echipa
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
