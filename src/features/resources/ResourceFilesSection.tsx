import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal,
  Stack,
  Text,
  Title,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconTrash } from '@tabler/icons-react';
import { useState } from 'react';

import type { ResourceDetail, ResourceFile } from '../../api/types';
import { formatFileSize } from './formatters';
import { FILE_TYPE_LABELS } from './resourceFileRules';
import { ResourceFileUploadForm } from './ResourceFileUploadForm';
import { useDeleteResourceFile } from './useResourceFiles';

interface ResourceFilesSectionProps {
  resource: ResourceDetail;
}

/**
 * Manualele și pozele resursei, în fereastra fișei: lista, încărcarea și ștergerea cu confirmare.
 * Fișierele se salvează imediat, separat de câmpurile fișei.
 */
export function ResourceFilesSection({ resource }: ResourceFilesSectionProps): React.JSX.Element {
  const [toDelete, setToDelete] = useState<ResourceFile | null>(null);

  return (
    <Stack gap="sm" mt="xl" data-cy="resource-files">
      <Title order={5}>Manuale și poze</Title>
      {resource.files.length === 0 ? (
        <Text size="sm" c="dimmed">
          Resursa nu are încă manuale sau poze.
        </Text>
      ) : (
        <Stack gap={6}>
          {resource.files.map((file) => (
            <Group key={file.id} justify="space-between" wrap="nowrap">
              <Group gap="xs" wrap="nowrap">
                <Badge variant="light" color={file.type === 'MANUAL' ? 'blue' : 'grape'}>
                  {FILE_TYPE_LABELS[file.type]}
                </Badge>
                <Text size="sm">{file.title}</Text>
                <Text size="xs" c="dimmed">
                  {file.fileName} · {formatFileSize(file.sizeBytes)}
                </Text>
              </Group>
              <Tooltip label="Șterge fișierul">
                <ActionIcon
                  variant="subtle"
                  color="red"
                  aria-label={`Șterge ${file.title}`}
                  onClick={() => {
                    setToDelete(file);
                  }}
                >
                  <IconTrash size={16} />
                </ActionIcon>
              </Tooltip>
            </Group>
          ))}
        </Stack>
      )}
      <ResourceFileUploadForm resourceId={resource.id} />
      <DeleteFileModal
        resourceId={resource.id}
        file={toDelete}
        onClose={() => {
          setToDelete(null);
        }}
      />
    </Stack>
  );
}

interface DeleteFileModalProps {
  resourceId: number;
  file: ResourceFile | null;
  onClose: () => void;
}

/** Confirmarea ștergerii unui fișier (`DELETE /resources/{resourceId}/files/{fileId}`). */
function DeleteFileModal({ resourceId, file, onClose }: DeleteFileModalProps): React.JSX.Element {
  const remove = useDeleteResourceFile(resourceId);

  const confirm = (): void => {
    if (file === null) {
      return;
    }
    remove.mutate(file.id, {
      onSuccess: () => {
        notifications.show({ color: 'green', message: `„${file.title}” a fost șters.` });
        onClose();
      },
      onError: (error) => {
        notifications.show({ color: 'red', title: 'Nu s-a putut șterge', message: error.message });
        onClose();
      },
    });
  };

  return (
    <Modal opened={file !== null} onClose={onClose} title="Ștergi fișierul?">
      <Text>
        <b>{file?.title}</b> nu va mai apărea în fișa resursei. Ștergerea nu poate fi anulată.
      </Text>
      <Group justify="flex-end" mt="lg">
        <Button variant="default" onClick={onClose}>
          Renunță
        </Button>
        <Button color="red" loading={remove.isPending} onClick={confirm}>
          Șterge
        </Button>
      </Group>
    </Modal>
  );
}
