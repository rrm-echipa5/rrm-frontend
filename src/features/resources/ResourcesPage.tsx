import {
  Alert,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Pagination,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';

import type { ResourceSummary, Role } from '../../api/types';
import { type ResourcePermissions, resourcePermissions } from '../users/permissions';
import { RESOURCE_MANAGER_ROLES } from '../users/roleLabels';
import { useCurrentUser } from '../users/useCurrentUser';
import { DeleteResourceModal } from './DeleteResourceModal';
import { ResourceFilters } from './ResourceFilters';
import { ResourceFormModal } from './ResourceFormModal';
import { errorMessage } from './resourceFormSchema';
import type { ResourceListParams } from './resourcesApi';
import { ResourcesTable } from './ResourcesTable';
import { useResourceList } from './useResources';

const PAGE_SIZE = 10;

type FormState = { open: false } | { open: true; resourceId: number | null };

/** Resursele afișate: cele administrate de utilizatorul curent sau tot catalogul. */
type ResourceScope = 'mine' | 'all';

/**
 * Alegerea listei: administratorul de resursă pornește de la „Resursele mele”
 * (`administeredByMe=true`), administratorul de sistem de la tot catalogul. Până se încarcă
 * profilul, lista e tot catalogul; alegerea făcută de utilizator rămâne.
 */
function useResourceScope(role: Role | null): [ResourceScope, (scope: ResourceScope) => void] {
  const [chosen, setChosen] = useState<ResourceScope | null>(null);
  const initial: ResourceScope = role === 'RESOURCE_ADMIN' ? 'mine' : 'all';
  return [chosen ?? initial, setChosen];
}

/** Parametrii listei, din căutare, categorie și alegerea „Resursele mele / Toate”. */
function listParams(
  page: number,
  search: string,
  categoryId: string | null,
  scope: ResourceScope,
): ResourceListParams {
  return {
    page: page - 1,
    size: PAGE_SIZE,
    ...(search ? { q: search } : {}),
    ...(categoryId ? { categoryId: Number(categoryId) } : {}),
    ...(scope === 'mine' ? { administeredByMe: true } : {}),
  };
}

interface ResourceScopeControlProps {
  role: Role | null;
  scope: ResourceScope;
  onChange: (scope: ResourceScope) => void;
}

/** Comutatorul „Resursele mele / Toate resursele”, doar pentru administratorii catalogului. */
function ResourceScopeControl({
  role,
  scope,
  onChange,
}: ResourceScopeControlProps): React.JSX.Element | null {
  if (role === null || !RESOURCE_MANAGER_ROLES.includes(role)) {
    return null;
  }
  return (
    <SegmentedControl
      value={scope}
      onChange={(value) => {
        onChange(value);
      }}
      data={[
        { value: 'mine', label: 'Resursele mele' },
        { value: 'all', label: 'Toate resursele' },
      ]}
      w="fit-content"
    />
  );
}

/**
 * Pagina „Resurse”: catalogul, cu adăugarea, modificarea și ștergerea resurselor. Administratorul
 * de resursă vede implicit „Resursele mele”.
 */
export function ResourcesPage(): React.JSX.Element {
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search.trim(), 300);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [formState, setFormState] = useState<FormState>({ open: false });
  const [toDelete, setToDelete] = useState<ResourceSummary | null>(null);
  const role = useCurrentUser().data?.role ?? null;
  const permissions = resourcePermissions(role);
  const [scope, setScope] = useResourceScope(role);

  const resources = useResourceList(listParams(page, debouncedSearch, categoryId, scope));

  return (
    <Stack gap="md" py="md">
      <PageHeader
        title={scope === 'mine' ? 'Resursele mele' : 'Resurse'}
        canCreate={permissions.canCreate}
        onCreate={() => {
          setFormState({ open: true, resourceId: null });
        }}
      />
      <ResourceScopeControl
        role={role}
        scope={scope}
        onChange={(value) => {
          setScope(value);
          setPage(1);
        }}
      />
      <ResourceFilters
        search={search}
        categoryId={categoryId}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        onCategoryChange={(value) => {
          setCategoryId(value);
          setPage(1);
        }}
      />
      <Card withBorder p={0}>
        <ResourceListContent
          state={resources}
          permissions={permissions}
          onEdit={(resource) => {
            setFormState({ open: true, resourceId: resource.id });
          }}
          onDelete={setToDelete}
        />
      </Card>
      {resources.data && resources.data.page.totalPages > 1 && (
        <Center>
          <Pagination total={resources.data.page.totalPages} value={page} onChange={setPage} />
        </Center>
      )}
      <ResourceFormModal
        opened={formState.open}
        resourceId={formState.open ? formState.resourceId : null}
        onCreated={(resourceId) => {
          setFormState({ open: true, resourceId });
        }}
        onClose={() => {
          setFormState({ open: false });
        }}
      />
      <DeleteResourceModal
        resource={toDelete}
        onClose={() => {
          setToDelete(null);
        }}
      />
    </Stack>
  );
}

interface PageHeaderProps {
  title: string;
  canCreate: boolean;
  onCreate: () => void;
}

/** Titlul paginii, cu butonul de adăugare dacă rolul curent poate adăuga resurse. */
function PageHeader({ title, canCreate, onCreate }: PageHeaderProps): React.JSX.Element {
  return (
    <Group justify="space-between">
      <Title order={2}>{title}</Title>
      {canCreate && (
        <Button leftSection={<IconPlus size={16} />} onClick={onCreate}>
          Adaugă resursă
        </Button>
      )}
    </Group>
  );
}

interface ResourceListContentProps {
  state: ReturnType<typeof useResourceList>;
  permissions: ResourcePermissions;
  onEdit: (resource: ResourceSummary) => void;
  onDelete: (resource: ResourceSummary) => void;
}

function ResourceListContent({
  state,
  permissions,
  onEdit,
  onDelete,
}: ResourceListContentProps): React.JSX.Element {
  if (state.isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (state.isError) {
    return (
      <Alert color="red" m="md" title="Catalogul nu a putut fi încărcat">
        {errorMessage(state.error)}
      </Alert>
    );
  }
  if (state.data.content.length === 0) {
    return (
      <Text c="dimmed" ta="center" py="xl">
        Nicio resursă nu corespunde căutării.
      </Text>
    );
  }
  return (
    <ResourcesTable
      resources={state.data.content}
      onEdit={permissions.canEdit ? onEdit : null}
      onDelete={permissions.canDelete ? onDelete : null}
    />
  );
}
