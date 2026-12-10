import { ActionIcon, Indicator, Tooltip } from '@mantine/core';
import { IconBell } from '@tabler/icons-react';
import { Link } from 'react-router';

import { useUnreadNotificationsCount } from './useNotifications';

/** Clopoțelul din antet cu insigna numărului de notificări necitite (KAN-115). */
export function NotificationBell({ enabled }: { enabled: boolean }): React.JSX.Element {
  const unread = useUnreadNotificationsCount(enabled);
  const badgeLabel = unread > 99 ? '99+' : String(unread);
  const ariaLabel = unread > 0 ? `Notificări (${String(unread)} necitite)` : 'Notificări';

  return (
    <Tooltip label={ariaLabel}>
      <Indicator inline color="red" size={16} label={badgeLabel} disabled={unread === 0} offset={4}>
        <ActionIcon
          component={Link}
          to="/notifications"
          variant="subtle"
          color="gray"
          size="lg"
          aria-label={ariaLabel}
          data-cy="nav-notifications"
        >
          <IconBell size={20} />
        </ActionIcon>
      </Indicator>
    </Tooltip>
  );
}
