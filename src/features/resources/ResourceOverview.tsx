import { Badge, Button, Card, Center, Group, Image, Stack, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconFileTypePdf } from '@tabler/icons-react';
import { useState } from 'react';

import type { ResourceDetail, ResourceFile } from '../../api/types';
import { formatFileSize } from './formatters';
import { InfoRow } from './InfoRow';
import { saveFile, useFileObjectUrl } from './useResourceFiles';

function PhotoPlaceholder(): React.JSX.Element {
  return (
    <Center h={240} bg="gray.1">
      <Text size="sm" c="dimmed">
        Fotografie resursă
      </Text>
    </Center>
  );
}

/**
 * Poza resursei, descărcată cu token-ul sesiunii (un `<img src>` simplu ar primi 401). Cât se
 * încarcă sau dacă nu se poate descărca, rămâne locul gol din prototip.
 */
function Photo({ file }: { file: ResourceFile }): React.JSX.Element {
  const { url } = useFileObjectUrl(file);
  const [failed, setFailed] = useState(false);
  if (url === null || failed) {
    return <PhotoPlaceholder />;
  }
  return (
    <Image
      src={url}
      alt={file.title}
      h={240}
      fit="cover"
      onError={() => {
        setFailed(true);
      }}
    />
  );
}

function openManual(file: ResourceFile): void {
  saveFile(file).catch((error: unknown) => {
    notifications.show({
      color: 'red',
      title: `Manualul „${file.title}” nu s-a putut descărca`,
      message: error instanceof Error ? error.message : 'A apărut o eroare neașteptată.',
    });
  });
}

function Manuals({ files }: { files: ResourceFile[] }): React.JSX.Element {
  if (files.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        Resursa nu are manuale încărcate.
      </Text>
    );
  }
  return (
    <Group gap="sm">
      {files.map((file) => (
        <Button
          key={file.id}
          variant="default"
          size="sm"
          leftSection={<IconFileTypePdf size={16} aria-hidden />}
          rightSection={
            <Text span size="xs" c="dimmed">
              {formatFileSize(file.sizeBytes)}
            </Text>
          }
          onClick={() => {
            openManual(file);
          }}
        >
          {file.title}
        </Button>
      ))}
    </Group>
  );
}

/** Fișa propriu-zisă: poza, descrierea, specificațiile, tag-urile și manualele PDF. */
export function ResourceOverview({ resource }: { resource: ResourceDetail }): React.JSX.Element {
  const photo = resource.files.find((file) => file.type === 'PHOTO');
  const manuals = resource.files.filter((file) => file.type === 'MANUAL');

  return (
    <Card withBorder padding="lg">
      <Card.Section>{photo ? <Photo file={photo} /> : <PhotoPlaceholder />}</Card.Section>
      <Stack gap="lg" mt="lg">
        {resource.description && <Text>{resource.description}</Text>}
        <div>
          <Title order={4} mb="sm">
            Specificații
          </Title>
          <Stack gap={8}>
            <InfoRow label="Categorie" value={resource.category.name} />
            <InfoRow label="Locație" value={resource.location ?? '—'} />
            <InfoRow label="Responsabil" value={resource.administrator.name} />
            {Object.entries(resource.specifications).map(([name, value]) => (
              <InfoRow key={name} label={name} value={value} />
            ))}
          </Stack>
        </div>
        {resource.tags.length > 0 && (
          <Group gap={6}>
            {resource.tags.map((tag) => (
              <Badge key={tag} variant="outline" color="gray" tt="none" fw={400}>
                {tag}
              </Badge>
            ))}
          </Group>
        )}
        <div>
          <Title order={4} mb="sm">
            Manuale
          </Title>
          <Manuals files={manuals} />
        </div>
      </Stack>
    </Card>
  );
}
