import {
  Alert,
  Anchor,
  Badge,
  Card,
  Center,
  Loader,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { Link } from 'react-router';

import { formatDate } from '../resources/formatters';
import { CERTIFICATION_BADGES } from '../resources/resourceLabels';
import { useMyCertifications } from '../resources/useResources';
import { ROLE_LABELS } from './roleLabels';
import { useCurrentUser } from './useCurrentUser';

/** Profilul utilizatorului curent: datele contului și certificările lui pentru resurse. */
export function ProfilePage(): React.JSX.Element {
  const user = useCurrentUser();
  const certifications = useMyCertifications();

  if (user.isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (user.isError) {
    return <Alert color="red">{user.error.message}</Alert>;
  }
  return (
    <Stack gap="lg" py="md">
      <div>
        <Title order={2}>{user.data.name}</Title>
        <Text c="dimmed">
          {user.data.email} · {ROLE_LABELS[user.data.role]}
        </Text>
      </div>
      <Card withBorder padding="lg" data-cy="my-certifications">
        <Title order={4} mb="sm">
          Certificările mele
        </Title>
        {certifications.isError && <Alert color="red">{certifications.error.message}</Alert>}
        {certifications.data?.length === 0 && (
          <Text c="dimmed">Nu ai încă nicio certificare pentru resurse.</Text>
        )}
        {certifications.data !== undefined && certifications.data.length > 0 && (
          <Table verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Resursă</Table.Th>
                <Table.Th>Nivel</Table.Th>
                <Table.Th>Valabilă până la</Table.Th>
                <Table.Th>Stare</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {certifications.data.map((certification) => (
                <Table.Tr key={certification.id}>
                  <Table.Td>
                    <Anchor component={Link} to={`/catalog/${String(certification.resource.id)}`}>
                      {certification.resource.name}
                    </Anchor>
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
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>
    </Stack>
  );
}
