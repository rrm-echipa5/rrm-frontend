import { Alert, Button, Group, Stack, Textarea } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconX } from '@tabler/icons-react';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { ApiError } from '../../api/client';
import type { ApprovalRequest } from '../../api/types';
import { errorMessage } from '../resources/resourceFormSchema';
import { useApproveReservation, useRejectReservation } from './useApprovals';

const REASON_MIN_LENGTH = 3;
const TEXT_MAX_LENGTH = 500;

function decisionAlertTitle(error: ApiError): string {
  if (error.status === 409) {
    return 'Cererea nu mai este în așteptare';
  }
  if (error.status === 422) {
    return 'Aprobarea este blocată de reguli';
  }
  return 'Decizia nu a putut fi salvată';
}

interface ApproveFormProps {
  canApprove: boolean;
  isPending: boolean;
  comment: string;
  onCommentChange: (value: string) => void;
  onStartReject: () => void;
  onApprove: () => void;
}

function ApproveForm({
  canApprove,
  isPending,
  comment,
  onCommentChange,
  onStartReject,
  onApprove,
}: ApproveFormProps): React.JSX.Element {
  return (
    <>
      <Textarea
        label="Comentariu aprobare (opțional)"
        placeholder="Ex.: Respectă procedura de pornire a echipamentului."
        maxLength={TEXT_MAX_LENGTH}
        autosize
        minRows={2}
        value={comment}
        onChange={(event) => {
          onCommentChange(event.currentTarget.value);
        }}
      />
      <Group justify="space-between">
        <Button
          color="red"
          variant="light"
          leftSection={<IconX size={16} />}
          disabled={isPending}
          onClick={onStartReject}
        >
          Respinge
        </Button>
        <Button
          color="teal"
          leftSection={<IconCheck size={16} />}
          disabled={!canApprove}
          loading={isPending}
          onClick={onApprove}
        >
          Aprobă cererea
        </Button>
      </Group>
    </>
  );
}

interface RejectFormProps {
  reason: string;
  isPending: boolean;
  onReasonChange: (value: string) => void;
  onBack: () => void;
  onConfirm: () => void;
}

function RejectForm({
  reason,
  isPending,
  onReasonChange,
  onBack,
  onConfirm,
}: RejectFormProps): React.JSX.Element {
  const trimmed = reason.trim();
  const reasonError =
    reason.length > 0 && trimmed.length < REASON_MIN_LENGTH
      ? 'Motivul trebuie să aibă cel puțin 3 caractere.'
      : null;

  return (
    <Stack gap="xs">
      <Textarea
        label="Motivul respingerii (obligatoriu)"
        placeholder="Explică motivul respingerii (minim 3 caractere)..."
        required
        maxLength={TEXT_MAX_LENGTH}
        autosize
        minRows={3}
        value={reason}
        error={reasonError}
        onChange={(event) => {
          onReasonChange(event.currentTarget.value);
        }}
      />
      <Group justify="flex-end">
        <Button variant="default" disabled={isPending} onClick={onBack}>
          Înapoi
        </Button>
        <Button
          color="red"
          disabled={trimmed.length < REASON_MIN_LENGTH}
          loading={isPending}
          onClick={onConfirm}
        >
          Confirmă respingerea
        </Button>
      </Group>
    </Stack>
  );
}

function notifyApproved(request: ApprovalRequest, nextStatus: string): void {
  const next =
    nextStatus === 'PENDING_ADMIN'
      ? 'a fost trimisă spre avizul administratorului resursei'
      : 'a fost confirmată';
  notifications.show({
    color: 'teal',
    message: `Cererea #${String(request.reservationId)} pentru „${request.resource.name}” ${next}.`,
  });
}

function notifyRejected(request: ApprovalRequest): void {
  notifications.show({
    color: 'red',
    message: `Cererea #${String(request.reservationId)} pentru „${request.resource.name}” a fost respinsă.`,
  });
}

/** Acțiunile de aprobare și respingere pentru cererea deschisă (KAN-105). */
export function ApprovalDecisionActions({
  request,
  onDecided,
}: {
  request: ApprovalRequest;
  onDecided: () => void;
}): React.JSX.Element {
  const queryClient = useQueryClient();
  const approve = useApproveReservation();
  const reject = useRejectReservation();
  const [comment, setComment] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const activeError = approve.error ?? reject.error;

  const refreshOnConflict = (error: ApiError): void => {
    if (error.status === 409 || error.status === 422) {
      void queryClient.invalidateQueries({ queryKey: ['approvals'] });
    }
  };

  const submitApprove = (): void => {
    reject.reset();
    approve.mutate(
      { reservationId: request.reservationId, comment },
      {
        onSuccess: (updated) => {
          notifyApproved(request, updated.status);
          onDecided();
        },
        onError: refreshOnConflict,
      },
    );
  };

  const submitReject = (): void => {
    approve.reset();
    reject.mutate(
      { reservationId: request.reservationId, reason: reason.trim() },
      {
        onSuccess: () => {
          notifyRejected(request);
          onDecided();
        },
        onError: refreshOnConflict,
      },
    );
  };

  return (
    <Stack gap="sm">
      {activeError && (
        <Alert color="red" title={decisionAlertTitle(activeError)}>
          {errorMessage(activeError)}
        </Alert>
      )}
      {!rejecting ? (
        <ApproveForm
          canApprove={request.checks.canApprove}
          isPending={approve.isPending}
          comment={comment}
          onCommentChange={setComment}
          onStartReject={() => {
            setRejecting(true);
          }}
          onApprove={submitApprove}
        />
      ) : (
        <RejectForm
          reason={reason}
          isPending={reject.isPending}
          onReasonChange={setReason}
          onBack={() => {
            setRejecting(false);
            reject.reset();
          }}
          onConfirm={submitReject}
        />
      )}
    </Stack>
  );
}
