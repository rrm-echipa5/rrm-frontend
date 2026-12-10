import { Button, Group } from '@mantine/core';

import type { Certification } from '../../api/types';

interface CertificationRowActionsProps {
  certification: Certification;
  onEdit: (certification: Certification) => void;
  onRevoke: (certification: Certification) => void;
}

/**
 * Acțiunile unui rând: o certificare expirată se prelungește, una validă se modifică sau se
 * retrage, iar una retrasă nu mai are acțiuni (se acordă una nouă).
 */
export function CertificationRowActions({
  certification,
  onEdit,
  onRevoke,
}: CertificationRowActionsProps): React.JSX.Element | null {
  if (certification.status === 'REVOKED') {
    return null;
  }
  const name = certification.user.name;
  return (
    <Group gap="xs" justify="flex-end" wrap="nowrap">
      {certification.status === 'EXPIRED' ? (
        <Button
          size="xs"
          aria-label={`Prelungește certificarea lui ${name}`}
          onClick={() => {
            onEdit(certification);
          }}
        >
          Prelungește
        </Button>
      ) : (
        <Button
          size="xs"
          variant="default"
          aria-label={`Modifică certificarea lui ${name}`}
          onClick={() => {
            onEdit(certification);
          }}
        >
          Modifică
        </Button>
      )}
      <Button
        size="xs"
        variant="default"
        color="red"
        aria-label={`Retrage certificarea lui ${name}`}
        onClick={() => {
          onRevoke(certification);
        }}
      >
        Retrage
      </Button>
    </Group>
  );
}
