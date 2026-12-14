import { Button, Group, NumberInput, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';

import type { AppSetting } from '../../api/types';
import { formatList, parseList, SETTING_LABELS } from './settingLabels';
import { useSaveSetting } from './useAdmin';

interface SettingFieldProps {
  setting: AppSetting;
}

/** Valoarea din câmp, sau mesajul de eroare dacă nu e validă. */
function readValue(isList: boolean, text: string): number | number[] | string {
  if (isList) {
    return parseList(text) ?? 'Scrie numere întregi pozitive, separate prin virgulă.';
  }
  const value = Number(text);
  return Number.isInteger(value) && value > 0 ? value : 'Scrie un număr întreg pozitiv.';
}

/** Câmpul unei setări globale, cu unitatea și butonul de salvare. */
export function SettingField({ setting }: SettingFieldProps): React.JSX.Element {
  const isList = Array.isArray(setting.value);
  const initial = Array.isArray(setting.value) ? formatList(setting.value) : String(setting.value);
  const [text, setText] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const save = useSaveSetting();
  const meta = SETTING_LABELS[setting.key];

  const submit = (): void => {
    const value = readValue(isList, text);
    if (typeof value === 'string') {
      setError(value);
      return;
    }
    setError(null);
    save.mutate(
      { key: setting.key, value },
      {
        onSuccess: () => {
          notifications.show({
            color: 'green',
            message: `Setarea „${meta.label}” a fost salvată.`,
          });
        },
        onError: (apiError) => {
          setError(apiError.fieldErrors[0]?.message ?? apiError.message);
        },
      },
    );
  };

  const common = {
    label: meta.label,
    description: meta.description,
    error,
    rightSection: (
      <Text size="sm" c="dimmed" pr="xs">
        {meta.unit}
      </Text>
    ),
    rightSectionWidth: 70,
    style: { flex: 1 },
    'data-cy': `setting-${setting.key}`,
  };

  return (
    <Group align="flex-end" wrap="nowrap">
      {isList ? (
        <TextInput
          {...common}
          value={text}
          onChange={(event) => {
            setText(event.currentTarget.value);
          }}
        />
      ) : (
        <NumberInput
          {...common}
          min={1}
          allowDecimal={false}
          allowNegative={false}
          hideControls
          value={text}
          onChange={(value) => {
            setText(String(value));
          }}
        />
      )}
      <Button
        variant="light"
        loading={save.isPending}
        disabled={text === initial}
        onClick={submit}
        mb={error ? 22 : 0}
        data-cy={`setting-save-${setting.key}`}
      >
        Salvează
      </Button>
    </Group>
  );
}
