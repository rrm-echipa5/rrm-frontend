import { Button, FileInput, Group, SegmentedControl, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconUpload } from '@tabler/icons-react';
import { useState } from 'react';

import type { ResourceFileType } from '../../api/types';
import { ACCEPTED_TYPES, FILE_TYPE_LABELS, fileError } from './resourceFileRules';
import { useUploadResourceFile } from './useResourceFiles';

interface ResourceFileUploadFormProps {
  resourceId: number;
}

/** Încărcarea unui manual PDF sau a unei poze (JPEG / PNG / WebP) de cel mult 20 MB. */
export function ResourceFileUploadForm({
  resourceId,
}: ResourceFileUploadFormProps): React.JSX.Element {
  const [type, setType] = useState<ResourceFileType>('MANUAL');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const upload = useUploadResourceFile(resourceId);

  const submit = (): void => {
    const invalid = fileError(file, type);
    if (invalid !== null || file === null) {
      setError(invalid);
      return;
    }
    upload.mutate(
      { file, type, title },
      {
        onSuccess: (saved) => {
          notifications.show({ color: 'green', message: `„${saved.title}” a fost încărcat.` });
          setFile(null);
          setTitle('');
          setError(null);
        },
        onError: (apiError) => {
          setError(apiError.fieldErrors[0]?.message ?? apiError.message);
        },
      },
    );
  };

  return (
    <Stack gap="xs" data-cy="file-upload">
      <SegmentedControl
        value={type}
        onChange={(value) => {
          setType(value);
          setError(null);
        }}
        data={(['MANUAL', 'PHOTO'] as const).map((value) => ({
          value,
          label: FILE_TYPE_LABELS[value],
        }))}
      />
      <Group align="flex-start" grow>
        <FileInput
          label="Fișier"
          placeholder={type === 'MANUAL' ? 'Alege un PDF' : 'Alege o poză'}
          accept={ACCEPTED_TYPES[type].join(',')}
          value={file}
          onChange={(value) => {
            setFile(value);
            setError(null);
          }}
          clearable
          error={error}
        />
        <TextInput
          label="Titlu afișat"
          placeholder="Implicit, numele fișierului"
          maxLength={200}
          value={title}
          onChange={(event) => {
            setTitle(event.currentTarget.value);
          }}
        />
      </Group>
      <Group justify="flex-end">
        <Button
          variant="light"
          leftSection={<IconUpload size={16} />}
          loading={upload.isPending}
          onClick={submit}
        >
          Încarcă
        </Button>
      </Group>
    </Stack>
  );
}
