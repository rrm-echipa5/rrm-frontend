import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Group, PasswordInput, Select, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Controller, useForm, type UseFormReturn } from 'react-hook-form';

import type { ApiError } from '../../api/client';
import type { UserAccount } from '../../api/types';
import { ROLE_LABELS } from '../users/roleLabels';
import { useSaveUser } from './useAdmin';
import {
  createUserSchema,
  EMPTY_USER_FORM,
  serverFieldErrors,
  toCreateRequest,
  toUpdateRequest,
  toUserFormValues,
  updateUserSchema,
  type UserFormValues,
} from './userFormSchema';

const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

interface UserFormProps {
  /** Contul modificat; `null` la creare. */
  user: UserAccount | null;
  onDone: () => void;
}

/** Formularul unui cont: la creare cere și parola inițială. */
export function UserForm({ user, onDone }: UserFormProps): React.JSX.Element {
  const form = useForm<UserFormValues>({
    resolver: zodResolver(user ? updateUserSchema : createUserSchema),
    defaultValues: user ? toUserFormValues(user) : EMPTY_USER_FORM,
  });
  const save = useSaveUser();
  const { errors } = form.formState;

  const showServerErrors = (error: ApiError): void => {
    const matched = serverFieldErrors(error);
    for (const { field, message } of matched) {
      form.setError(field, { message });
    }
    if (matched.length === 0) {
      form.setError('root', { message: error.message });
    }
  };

  const submit = form.handleSubmit((values) => {
    const input = user
      ? { userId: user.id, body: toUpdateRequest(values, user.isActive) }
      : { userId: null, body: toCreateRequest(values) };
    save.mutate(input, {
      onSuccess: (saved) => {
        notifications.show({
          color: 'green',
          message: `Contul lui ${saved.name} a fost ${user ? 'modificat' : 'creat'}.`,
        });
        onDone();
      },
      onError: showServerErrors,
    });
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void submit(event);
      }}
    >
      <Stack gap="sm">
        {errors.root?.message && <Alert color="red">{errors.root.message}</Alert>}
        <UserFormFields form={form} isCreate={user === null} />
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={onDone}>
            Renunță
          </Button>
          <Button type="submit" loading={save.isPending} data-cy="user-submit">
            {user ? 'Salvează modificările' : 'Creează contul'}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

interface UserFormFieldsProps {
  form: UseFormReturn<UserFormValues>;
  /** La creare apare și parola inițială. */
  isCreate: boolean;
}

function UserFormFields({ form, isCreate }: UserFormFieldsProps): React.JSX.Element {
  const { errors } = form.formState;
  return (
    <>
      <TextInput
        label="Nume"
        required
        {...form.register('name')}
        error={errors.name?.message}
        data-cy="user-name"
      />
      <TextInput
        label="E-mail"
        required
        {...form.register('email')}
        error={errors.email?.message}
        data-cy="user-email"
      />
      <Controller
        control={form.control}
        name="role"
        render={({ field }) => (
          <Select
            label="Rol"
            required
            data={ROLE_OPTIONS}
            allowDeselect={false}
            value={field.value}
            onChange={(value) => {
              field.onChange(value);
            }}
            error={errors.role?.message}
            data-cy="user-role"
          />
        )}
      />
      {isCreate && (
        <PasswordInput
          label="Parola inițială"
          description="Cel puțin 8 caractere; utilizatorul o poate schimba după autentificare."
          required
          {...form.register('password')}
          error={errors.password?.message}
          data-cy="user-password"
        />
      )}
    </>
  );
}
