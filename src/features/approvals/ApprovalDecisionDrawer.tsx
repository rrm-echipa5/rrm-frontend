import {
  Alert,
  Anchor,
  Badge,
  Center,
  Divider,
  Drawer,
  Group,
  Loader,
  Stack,
  Text,
  Timeline,
  Title,
} from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import { Link } from 'react-router';

import type { ApprovalRequest } from '../../api/types';
import { APPROVAL_STAGE_LABELS } from '../reservations/reservationLabels';
import { formatDateTime, formatTimeRange } from '../resources/formatters';
import { InfoRow } from '../resources/InfoRow';
import { errorMessage } from '../resources/resourceFormSchema';
import { ApprovalChecksCard } from './ApprovalChecksCard';
import { ApprovalDecisionActions } from './ApprovalDecisionActions';
import { formatHours, STAGE_BADGES } from './approvalLabels';
import { useApprovalRequest } from './useApprovals';

function PreviousApprovalsList({
  request,
}: {
  request: ApprovalRequest;
}): React.JSX.Element | null {
  if (request.previousApprovals.length === 0) {
    return null;
  }
  return (
    <Stack gap="xs">
      <Title order={5}>Decizii anterioare</Title>
      <Timeline bulletSize={22} lineWidth={2} active={request.previousApprovals.length - 1}>
        {request.previousApprovals.map((item) => (
          <Timeline.Item
            key={item.id}
            title={`Aprobată de ${item.approver.name} (${APPROVAL_STAGE_LABELS[item.stage]})`}
            bullet={<IconCheck size={14} />}
            color="green"
          >
            <Text size="xs" c="dimmed">
              {formatDateTime(item.decidedAt)}
            </Text>
            {item.comment && <Text size="sm">Comentariu: {item.comment}</Text>}
          </Timeline.Item>
        ))}
      </Timeline>
    </Stack>
  );
}

function ApprovalRequestContent({
  request,
  onDecided,
}: {
  request: ApprovalRequest;
  onDecided: () => void;
}): React.JSX.Element {
  const stageBadge = STAGE_BADGES[request.stage];
  return (
    <Stack gap="md">
      <Group justify="space-between" wrap="nowrap">
        <Anchor component={Link} to={`/catalog/${String(request.resource.id)}`} fw={600}>
          {request.resource.name}
        </Anchor>
        <Badge color={stageBadge.color} variant="light">
          {stageBadge.label}
        </Badge>
      </Group>
      <Stack gap={6}>
        <InfoRow label="Solicitant" value={request.requester.name} />
        <InfoRow label="Interval" value={formatTimeRange(request.start, request.end)} />
        <InfoRow label="Durată" value={formatHours(request.hours)} />
        <InfoRow label="Proiect" value={request.project.title} />
        <InfoRow label="Echipă" value={request.project.team.name} />
        <InfoRow label="Trimisă la" value={formatDateTime(request.createdAt)} />
      </Stack>
      <div>
        <Text size="sm" c="dimmed">
          Scopul utilizării
        </Text>
        <Text size="sm">{request.purpose}</Text>
      </div>
      <ApprovalChecksCard checks={request.checks} hours={request.hours} />
      <PreviousApprovalsList request={request} />
      <Divider />
      <ApprovalDecisionActions
        key={request.reservationId}
        request={request}
        onDecided={onDecided}
      />
    </Stack>
  );
}

interface ApprovalDecisionDrawerProps {
  reservationId: number | null;
  onClose: () => void;
}

/** Panoul lateral de decizie pentru o cerere în așteptare (`GET /approval-requests/{id}`). */
export function ApprovalDecisionDrawer({
  reservationId,
  onClose,
}: ApprovalDecisionDrawerProps): React.JSX.Element {
  const request = useApprovalRequest(reservationId);
  return (
    <Drawer
      opened={reservationId !== null}
      onClose={onClose}
      position="right"
      size="lg"
      title={`Cererea #${String(reservationId ?? '')}`}
    >
      {request.isPending && (
        <Center py="xl">
          <Loader />
        </Center>
      )}
      {request.isError && (
        <Alert
          color={request.error.status === 409 ? 'orange' : 'red'}
          title={
            request.error.status === 409
              ? 'Cererea nu mai este în așteptare'
              : 'Cererea nu a putut fi încărcată'
          }
        >
          {errorMessage(request.error)}
        </Alert>
      )}
      {request.data && <ApprovalRequestContent request={request.data} onDecided={onClose} />}
    </Drawer>
  );
}
