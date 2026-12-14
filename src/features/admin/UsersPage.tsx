import {
  Alert,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Modal,
  Pagination,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconPlus, IconSearch } from '@tabler/icons-react';
import { useState } from 'react';

import type { Role, UserAccount } from '../../api/types';
import { ROLE_LABELS } from '../users/roleLabels';
import type { UserListParams } from './adminApi';
import { useUserList } from './useAdmin';
import { UserForm } from './UserForm';
import { UsersTable } from './UsersTable';
import { UserStatusModal } from './UserStatusModal';

const PAGE_SIZE = 10;
const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));
const STATUS_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Dezactivate' },
];

type FormState = { open: false } | { open: true; user: UserAccount | null };

/** Parametrii cererii din filtrele paginii. */
function listParams(
  page: number,
  search: string,
  role: string | null,
  status: string | null,
): UserListParams {
  return {
    page: page - 1,
    size: PAGE_SIZE,
    ...(search ? { q: search } : {}),
    ...(role ? { role: role as Role } : {}),
    ...(status ? { active: status === 'true' } : {}),
  };
}

/**
 * Pagina „Utilizatori și roluri” (prototipul 9.2, doar `SYSTEM_ADMIN`): lista conturilor cu căutare
 * și filtre pe rol și stare, crearea și modificarea unui cont și dezactivarea lui, cu confirmare.
 */
export function UsersPage(): React.JSX.Element {
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search.trim(), 300);
  const [role, setRole] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [formState, setFormState] = useState<FormState>({ open: false });
  const [toToggle, setToToggle] = useState<UserAccount | null>(null);
  const users = useUserList(listParams(page, debouncedSearch, role, status));
  const closeForm = (): void => {
    setFormState({ open: false });
  };

  return (
    <Stack gap="md" py="md">
      <Group justify="space-between">
        <Title order={2}>Utilizatori și roluri</Title>
        <Button
          leftSection={<IconPlus size={16} />}
          onClick={() => {
            setFormState({ open: true, user: null });
          }}
          data-cy="user-create"
        >
          Adaugă utilizator
        </Button>
      </Group>
      <UserFilters
        search={search}
        role={role}
        status={status}
        onChange={(next) => {
          setSearch(next.search);
          setRole(next.role);
          setStatus(next.status);
          setPage(1);
        }}
      />
      <Card withBorder p={0}>
        <UserListContent
          state={users}
          onEdit={(user) => {
            setFormState({ open: true, user });
          }}
          onToggleActive={setToToggle}
        />
      </Card>
      {users.data && users.data.page.totalPages > 1 && (
        <Center>
          <Pagination total={users.data.page.totalPages} value={page} onChange={setPage} />
        </Center>
      )}
      <Modal
        opened={formState.open}
        onClose={closeForm}
        title={formState.open && formState.user ? 'Modifică contul' : 'Adaugă un utilizator'}
      >
        {formState.open && (
          <UserForm key={formState.user?.id ?? 'new'} user={formState.user} onDone={closeForm} />
        )}
      </Modal>
      <UserStatusModal
        user={toToggle}
        onClose={() => {
          setToToggle(null);
        }}
      />
    </Stack>
  );
}

interface UserListContentProps {
  state: ReturnType<typeof useUserList>;
  onEdit: (user: UserAccount) => void;
  onToggleActive: (user: UserAccount) => void;
}

function UserListContent({
  state,
  onEdit,
  onToggleActive,
}: UserListContentProps): React.JSX.Element {
  if (state.isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (state.isError) {
    return (
      <Alert color="red" m="md" title="Utilizatorii nu au putut fi încărcați">
        {state.error.message}
      </Alert>
    );
  }
  if (state.data.content.length === 0) {
    return (
      <Text c="dimmed" ta="center" py="xl">
        Niciun cont nu corespunde căutării.
      </Text>
    );
  }
  return <UsersTable users={state.data.content} onEdit={onEdit} onToggleActive={onToggleActive} />;
}

interface Filters {
  search: string;
  role: string | null;
  status: string | null;
}

interface UserFiltersProps extends Filters {
  onChange: (filters: Filters) => void;
}

/** Căutarea după nume sau e-mail și filtrele pe rol și stare. */
function UserFilters({ search, role, status, onChange }: UserFiltersProps): React.JSX.Element {
  const current = { search, role, status };
  return (
    <Group grow align="flex-end">
      <TextInput
        label="Caută"
        placeholder="Nume sau e-mail"
        leftSection={<IconSearch size={16} />}
        value={search}
        onChange={(event) => {
          onChange({ ...current, search: event.currentTarget.value });
        }}
        data-cy="user-search"
      />
      <Select
        label="Rol"
        placeholder="Toate rolurile"
        data={ROLE_OPTIONS}
        clearable
        value={role}
        onChange={(value) => {
          onChange({ ...current, role: value });
        }}
      />
      <Select
        label="Stare"
        placeholder="Toate conturile"
        data={STATUS_OPTIONS}
        clearable
        value={status}
        onChange={(value) => {
          onChange({ ...current, status: value });
        }}
      />
    </Group>
  );
}
