import { Alert, Center, Loader, Modal } from '@mantine/core';

import { canEditResource } from '../users/permissions';
import { useCurrentUser } from '../users/useCurrentUser';
import { ResourceForm } from './ResourceForm';
import { errorMessage } from './resourceFormSchema';
import { useResourceDetail } from './useResources';

interface ResourceFormModalProps {
  opened: boolean;
  /** Id-ul resursei modificate; `null` la adăugare. */
  resourceId: number | null;
  onClose: () => void;
}

/** Fereastra cu formularul fișei; la modificare încarcă întâi fișa din API. */
export function ResourceFormModal({
  opened,
  resourceId,
  onClose,
}: ResourceFormModalProps): React.JSX.Element {
  const detail = useResourceDetail(opened ? resourceId : null);
  const currentUser = useCurrentUser().data;
  const isEdit = resourceId !== null;

  const renderBody = (): React.JSX.Element => {
    if (!isEdit) {
      return <ResourceForm resource={null} onDone={onClose} />;
    }
    if (detail.isError) {
      return <Alert color="red">{errorMessage(detail.error)}</Alert>;
    }
    if (detail.isPending) {
      return (
        <Center py="xl">
          <Loader />
        </Center>
      );
    }
    if (!canEditResource(currentUser, detail.data)) {
      return (
        <Alert color="yellow" title="Nu poți modifica această resursă">
          Fișa o pot modifica doar administratorul resursei ({detail.data.administrator.name}) și
          administratorii de sistem.
        </Alert>
      );
    }
    return <ResourceForm key={detail.data.updatedAt} resource={detail.data} onDone={onClose} />;
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={isEdit ? 'Modifică fișa resursei' : 'Adaugă o resursă'}
      size="lg"
    >
      {opened && renderBody()}
    </Modal>
  );
}
