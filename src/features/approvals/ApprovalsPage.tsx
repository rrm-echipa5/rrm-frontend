import { Alert, Card, Center, Loader, Pagination, Stack, Text, Title } from '@mantine/core';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import type { ApprovalRequest } from '../../api/types';
import { errorMessage } from '../resources/resourceFormSchema';
import { ApprovalDecisionDrawer } from './ApprovalDecisionDrawer';
import { ApprovalsTable } from './ApprovalsTable';
import { useApprovalRequests } from './useApprovals';

const PAGE_SIZE = 10;

function parseId(raw: string | undefined): number | null {
  if (raw === undefined) {
    return null;
  }
  const value = Number(raw);
  return Number.isInteger(value) && value >= 1 ? value : null;
}

interface ListContentProps {
  state: ReturnType<typeof useApprovalRequests>;
  onOpen: (request: ApprovalRequest) => void;
}

function ApprovalsList({ state, onOpen }: ListContentProps): React.JSX.Element {
  if (state.isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (state.isError) {
    return (
      <Alert color="red" m="md" title="Cererile nu au putut fi încărcate">
        {errorMessage(state.error)}
      </Alert>
    );
  }
  if (state.data.content.length === 0) {
    return (
      <Text c="dimmed" ta="center" py="xl">
        Nu există cereri care așteaptă decizia ta.
      </Text>
    );
  }
  return <ApprovalsTable requests={state.data.content} onOpen={onOpen} />;
}

/** Pagina „Aprobări” (KAN-105): lista cererilor în așteptare și panoul de decizie. */
export function ApprovalsPage(): React.JSX.Element {
  const navigate = useNavigate();
  const routeId = parseId(useParams()['reservationId']);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const activeId = routeId ?? selectedId;
  const requests = useApprovalRequests({ page: page - 1, size: PAGE_SIZE });

  const handleClose = (): void => {
    setSelectedId(null);
    if (routeId !== null) {
      void navigate('/approvals', { replace: true });
    }
  };

  return (
    <Stack gap="md" py="md">
      <div>
        <Title order={2}>Cereri de aprobare</Title>
        <Text c="dimmed">
          Cererile care așteaptă decizia ta, cu verificările automate ale regulilor și bugetului.
        </Text>
      </div>
      <Card withBorder p={0}>
        <ApprovalsList
          state={requests}
          onOpen={(request) => {
            setSelectedId(request.reservationId);
          }}
        />
      </Card>
      {requests.data && requests.data.page.totalPages > 1 && (
        <Center>
          <Pagination total={requests.data.page.totalPages} value={page} onChange={setPage} />
        </Center>
      )}
      <ApprovalDecisionDrawer reservationId={activeId} onClose={handleClose} />
    </Stack>
  );
}
