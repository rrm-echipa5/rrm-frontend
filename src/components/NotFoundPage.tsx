import { Button, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

/** Pagina pentru o adresă care nu există în aplicație (ruta `*`, KAN-239). */
export function NotFoundPage(): React.JSX.Element {
  return (
    <Stack gap="md" py="xl" align="flex-start">
      <Title order={2}>Pagina nu există</Title>
      <Text c="dimmed">
        Adresa nu corespunde niciunei pagini din aplicație. Poate linkul e vechi sau are o greșeală.
      </Text>
      <Button component={Link} to="/">
        Înapoi la Acasă
      </Button>
    </Stack>
  );
}
