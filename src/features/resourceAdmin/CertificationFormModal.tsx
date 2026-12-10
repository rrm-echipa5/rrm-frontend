import { Alert, Button, Group, Modal, Select, Stack, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import dayjs from 'dayjs';

import type { Certification } from '../../api/types';
import { UserSearchSelect } from '../teams/UserSearchSelect';
import { useCertificationForm } from './useCertificationForm';

const LEVELS = [1, 2, 3, 4, 5].map((level) => ({
  value: String(level),
  label: `Nivel ${String(level)}`,
}));

interface CertificationFormModalProps {
  resourceId: number;
  /** Certificarea de modificat sau de prelungit; `null` pentru o certificare nouă. */
  certification: Certification | null;
  opened: boolean;
  onClose: () => void;
}

/**
 * Acordarea unei certificări (utilizatorul, nivelul, expirarea opțională) sau modificarea uneia
 * existente; o certificare expirată se prelungește alegând o dată nouă. Pagina schimbă `key` la
 * fiecare deschidere, deci valorile pornesc mereu de la certificarea aleasă. Erorile de la server
 * (de exemplu 409 `CERTIFICATION_EXISTS`) apar în fereastră.
 */
export function CertificationFormModal({
  resourceId,
  certification,
  opened,
  onClose,
}: CertificationFormModalProps): React.JSX.Element {
  const form = useCertificationForm(resourceId, certification, onClose);
  const isNew = certification === null;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={isNew ? 'Acordă certificare' : 'Modifică certificarea'}
    >
      <Stack>
        {form.error !== null && <Alert color="red">{form.error.message}</Alert>}
        {isNew ? (
          <UserSearchSelect
            label="Utilizator"
            roles={['STUDENT', 'RESEARCHER']}
            value={form.userId}
            onChange={form.setUserId}
            error={form.userError}
          />
        ) : (
          <Text>
            Utilizator: <b>{certification.user.name}</b>
          </Text>
        )}
        <Select
          label="Nivel"
          data={LEVELS}
          allowDeselect={false}
          value={form.level}
          onChange={(value) => {
            form.setLevel(value ?? '1');
          }}
        />
        <DatePickerInput
          label="Valabilă până la"
          placeholder="Fără dată de expirare"
          valueFormat="D MMM YYYY"
          clearable
          minDate={dayjs().format('YYYY-MM-DD')}
          value={form.expiresAt}
          onChange={form.setExpiresAt}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Renunță
          </Button>
          <Button loading={form.isSaving} onClick={form.submit}>
            {isNew ? 'Acordă' : 'Salvează'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
