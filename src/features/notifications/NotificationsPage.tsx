import {
  Alert,
  Button,
  Center,
  Group,
  Loader,
  Pagination,
  Stack,
  Switch,
  Text,
  Title,
} from '@mantine/core';
import { IconChecks } from '@tabler/icons-react';
import { useState } from 'react';

import type { Role } from '../../api/types';
import { errorMessage } from '../resources/resourceFormSchema';
import { useCurrentUser } from '../users/useCurrentUser';
import { NotificationsList } from './NotificationsList';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useMyNotifications,
} from './useNotifications';

const PAGE_SIZE = 10;

interface ContentProps {
  state: ReturnType<typeof useMyNotifications>;
  role: Role | null;
  unreadOnly: boolean;
  markingId: number | null;
  onMarkRead: (id: number) => void;
}

function NotificationsContent({
  state,
  role,
  unreadOnly,
  markingId,
  onMarkRead,
}: ContentProps): React.JSX.Element {
  if (state.isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (state.isError) {
    return (
      <Alert color="red" title="Notificările nu au putut fi încărcate">
        {errorMessage(state.error)}
      </Alert>
    );
  }
  if (state.data.content.length === 0) {
    return (
      <Text c="dimmed" ta="center" py="xl">
        {unreadOnly ? 'Nu ai notificări necitite.' : 'Nu ai încă notificări.'}
      </Text>
    );
  }
  return (
    <NotificationsList
      items={state.data.content}
      role={role}
      markingId={markingId}
      onMarkRead={onMarkRead}
    />
  );
}

/** Pagina „Notificări” (KAN-115): filtrare necitite, marcare citire și navigare la obiect. */
export function NotificationsPage(): React.JSX.Element {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const currentUser = useCurrentUser();
  const query = useMyNotifications({ unreadOnly, page: page - 1, size: PAGE_SIZE });
  const markOne = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const unreadCount = query.data?.unreadCount ?? 0;

  return (
    <Stack gap="md" py="md">
      <Group justify="space-between" align="flex-end" wrap="wrap">
        <div>
          <Title order={2}>Notificări</Title>
          <Text c="dimmed">
            {unreadCount === 0
              ? 'Toate notificările tale sunt citite.'
              : `${String(unreadCount)} ${unreadCount === 1 ? 'notificare necitită' : 'notificări necitite'}.`}
          </Text>
        </div>
        <Group gap="md">
          <Switch
            label="Doar necitite"
            checked={unreadOnly}
            onChange={(event) => {
              setUnreadOnly(event.currentTarget.checked);
              setPage(1);
            }}
          />
          <Button
            variant="light"
            size="sm"
            leftSection={<IconChecks size={16} />}
            disabled={unreadCount === 0}
            loading={markAll.isPending}
            onClick={() => {
              markAll.mutate();
            }}
          >
            Marchează toate ca citite
          </Button>
        </Group>
      </Group>
      <NotificationsContent
        state={query}
        role={currentUser.data?.role ?? null}
        unreadOnly={unreadOnly}
        markingId={markOne.isPending ? markOne.variables : null}
        onMarkRead={(id) => {
          markOne.mutate(id);
        }}
      />
      {query.data && query.data.page.totalPages > 1 && (
        <Center>
          <Pagination total={query.data.page.totalPages} value={page} onChange={setPage} />
        </Center>
      )}
    </Stack>
  );
}
