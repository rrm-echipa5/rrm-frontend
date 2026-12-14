import { Alert, Card, Center, Loader, Stack, Text, Title } from '@mantine/core';

import type { SettingKey } from '../../api/types';
import { SettingField } from './SettingField';
import { SETTING_LABELS } from './settingLabels';
import { useSettings } from './useAdmin';

const ORDER = Object.keys(SETTING_LABELS) as SettingKey[];

/** Pagina „Setări globale” (prototipul 9.2, doar `SYSTEM_ADMIN`): câte un câmp pentru fiecare setare. */
export function SettingsPage(): React.JSX.Element {
  const settings = useSettings();

  const renderBody = (): React.JSX.Element => {
    if (settings.isPending) {
      return (
        <Center py="xl">
          <Loader />
        </Center>
      );
    }
    if (settings.isError) {
      return (
        <Alert color="red" title="Setările nu au putut fi încărcate">
          {settings.error.message}
        </Alert>
      );
    }
    const sorted = [...settings.data].sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
    return (
      <Stack gap="lg">
        {sorted.map((setting) => (
          // Cheia include momentul salvării, ca după reîncărcare câmpul să pornească de la noua valoare.
          <SettingField key={`${setting.key}-${setting.updatedAt}`} setting={setting} />
        ))}
      </Stack>
    );
  };

  return (
    <Stack gap="md" py="md">
      <Title order={2}>Setări globale</Title>
      <Text c="dimmed">
        Valorile se aplică imediat în toată aplicația. Listele se scriu cu virgulă, de exemplu „24,
        1”.
      </Text>
      <Card withBorder p="lg">
        {renderBody()}
      </Card>
    </Stack>
  );
}
