import {
  Alert,
  Badge,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Pagination,
  SegmentedControl,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';

import type { Certification, CertificationStatus } from '../../api/types';
import { formatDate } from '../resources/formatters';
import { CERTIFICATION_BADGES } from '../resources/resourceLabels';
import { CertificationFormModal } from './CertificationFormModal';
import { CertificationRowActions } from './CertificationRowActions';
import { RevokeCertificationModal } from './RevokeCertificationModal';
import { useResourceCertifications } from './useResourceAdmin';

const PAGE_SIZE = 10;

type StatusFilter = CertificationStatus | 'ALL';

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Toate' },
  { value: 'ACTIVE', label: 'Valide' },
  { value: 'EXPIRED', label: 'Expirate' },
  { value: 'REVOKED', label: 'Retrase' },
];

/** Fereastra de certificare deschisă: `null` = închisă, `'new'` = certificare nouă. */
type Editing = Certification | 'new' | null;

function editingKey(editing: Editing): string {
  if (editing === null || editing === 'new') {
    return String(editing);
  }
  return `certification-${String(editing.id)}`;
}

/**
 * Secțiunea „Certificări” din pagina resursei administrate (ecranul A3 din prototipul 9.2):
 * lista cu filtrul pe stare, acordarea, modificarea sau prelungirea și retragerea cu motiv.
 */
export function CertificationsSection({ resourceId }: { resourceId: number }): React.JSX.Element {
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Editing>(null);
  const [revoking, setRevoking] = useState<Certification | null>(null);
  const certifications = useResourceCertifications(resourceId, {
    page: page - 1,
    size: PAGE_SIZE,
    ...(filter === 'ALL' ? {} : { statuses: [filter] }),
  });

  return (
    <Card withBorder padding="lg" data-cy="certifications">
      <Group justify="space-between" mb="sm">
        <div>
          <Title order={4}>Certificări</Title>
          <Text size="sm" c="dimmed">
            Doar utilizatorii certificați pot rezerva o resursă care cere un nivel de certificare.
          </Text>
        </div>
        <Button
          leftSection={<IconPlus size={16} />}
          onClick={() => {
            setEditing('new');
          }}
        >
          Acordă certificare
        </Button>
      </Group>
      <SegmentedControl
        data={FILTERS}
        value={filter}
        onChange={(value) => {
          setFilter(value);
          setPage(1);
        }}
        mb="sm"
      />
      <CertificationsTable state={certifications} onEdit={setEditing} onRevoke={setRevoking} />
      {certifications.data !== undefined && certifications.data.page.totalPages > 1 && (
        <Center mt="sm">
          <Pagination total={certifications.data.page.totalPages} value={page} onChange={setPage} />
        </Center>
      )}
      <CertificationFormModal
        key={editingKey(editing)}
        resourceId={resourceId}
        certification={editing === 'new' ? null : editing}
        opened={editing !== null}
        onClose={() => {
          setEditing(null);
        }}
      />
      <RevokeCertificationModal
        resourceId={resourceId}
        certification={revoking}
        onClose={() => {
          setRevoking(null);
        }}
      />
    </Card>
  );
}

interface CertificationsTableProps {
  state: ReturnType<typeof useResourceCertifications>;
  onEdit: (certification: Certification) => void;
  onRevoke: (certification: Certification) => void;
}

function CertificationsTable({
  state,
  onEdit,
  onRevoke,
}: CertificationsTableProps): React.JSX.Element {
  if (state.isPending) {
    return (
      <Center py="lg">
        <Loader />
      </Center>
    );
  }
  if (state.isError) {
    return <Alert color="red">{state.error.message}</Alert>;
  }
  if (state.data.content.length === 0) {
    return (
      <Text c="dimmed" ta="center" py="lg">
        Nicio certificare în această listă.
      </Text>
    );
  }
  return (
    <Table verticalSpacing="sm">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Utilizator</Table.Th>
          <Table.Th>Nivel</Table.Th>
          <Table.Th>Valabilă până la</Table.Th>
          <Table.Th>Stare</Table.Th>
          <Table.Th aria-label="Acțiuni" />
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {state.data.content.map((certification) => (
          <Table.Tr key={certification.id}>
            <Table.Td>
              <Text fw={500}>{certification.user.name}</Text>
              {certification.revokeReason !== undefined && certification.revokeReason !== null && (
                <Text size="xs" c="dimmed">
                  Motiv: {certification.revokeReason}
                </Text>
              )}
            </Table.Td>
            <Table.Td>{certification.level}</Table.Td>
            <Table.Td>
              {certification.expiresAt ? formatDate(certification.expiresAt) : 'Nu expiră'}
            </Table.Td>
            <Table.Td>
              <Badge variant="light" color={CERTIFICATION_BADGES[certification.status].color}>
                {CERTIFICATION_BADGES[certification.status].label}
              </Badge>
            </Table.Td>
            <Table.Td align="right">
              <CertificationRowActions
                certification={certification}
                onEdit={onEdit}
                onRevoke={onRevoke}
              />
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}
