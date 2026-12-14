import { Anchor, Badge, Button, Card, Group, Stack, Text } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import { Link } from 'react-router';

import type { NotificationItem, Role } from '../../api/types';
import { formatDateTime } from '../resources/formatters';
import { notificationTarget, notificationTypeBadge } from './notificationLabels';

interface NotificationsListProps {
  items: NotificationItem[];
  role: Role | null;
  markingId: number | null;
  onMarkRead: (id: number) => void;
}

/** Lista de notificări cu marcaj vizual pentru necitite, acțiune de citire și navigare. */
export function NotificationsList({
  items,
  role,
  markingId,
  onMarkRead,
}: NotificationsListProps): React.JSX.Element {
  return (
    <Stack gap="sm">
      {items.map((item) => {
        const unread = item.readAt === null;
        const badge = notificationTypeBadge(item.type);
        const target = notificationTarget(item, role);
        return (
          <Card
            key={item.id}
            withBorder
            padding="md"
            style={unread ? { borderLeft: '4px solid var(--mantine-color-blue-6)' } : undefined}
          >
            <Stack gap="xs">
              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <Group gap="xs">
                  <Badge color={badge.color} variant="light">
                    {badge.label}
                  </Badge>
                  {unread && (
                    <Badge color="blue" variant="filled" size="xs">
                      Necitită
                    </Badge>
                  )}
                </Group>
                <Text size="xs" c="dimmed">
                  {formatDateTime(item.createdAt)}
                </Text>
              </Group>
              <Text fw={unread ? 600 : 400}>{item.title}</Text>
              <Text size="sm" {...(unread ? {} : { c: 'dimmed' })}>
                {item.body}
              </Text>
              <Group justify="space-between" align="center">
                {target ? (
                  <Anchor
                    component={Link}
                    to={target.to}
                    size="sm"
                    onClick={() => {
                      if (unread) {
                        onMarkRead(item.id);
                      }
                    }}
                  >
                    {target.label}
                  </Anchor>
                ) : (
                  <span />
                )}
                {unread && (
                  <Button
                    size="xs"
                    variant="subtle"
                    leftSection={<IconCheck size={14} />}
                    loading={markingId === item.id}
                    aria-label={`Marchează ca citită notificarea ${String(item.id)}`}
                    onClick={() => {
                      onMarkRead(item.id);
                    }}
                  >
                    Marchează ca citită
                  </Button>
                )}
              </Group>
            </Stack>
          </Card>
        );
      })}
    </Stack>
  );
}
