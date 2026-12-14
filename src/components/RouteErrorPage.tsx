import { Button, Card, Center, Group, Stack, Text, Title } from '@mantine/core';
import { isRouteErrorResponse, useRouteError } from 'react-router';

/**
 * Ecranul pentru o eroare neprinsă dintr-o rută, în locul celui implicit din React Router (în
 * engleză, pentru dezvoltatori). Apare de exemplu când o pagină nu se mai poate încărca după o
 * versiune nouă a aplicației (KAN-239). Nu folosește antetul aplicației: eroarea poate veni chiar
 * din el.
 */
export function RouteErrorPage(): React.JSX.Element {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <Center mih="100vh" p="md">
      <Card withBorder padding="xl" maw={480}>
        <Stack gap="md">
          <Title order={2}>{notFound ? 'Pagina nu există' : 'A apărut o eroare'}</Title>
          <Text c="dimmed">
            {notFound
              ? 'Adresa nu corespunde niciunei pagini din aplicație.'
              : 'Pagina nu a putut fi afișată. Reîncarcă pagina; dacă eroarea se repetă, anunță administratorul aplicației.'}
          </Text>
          <Group>
            {!notFound && (
              <Button
                onClick={() => {
                  window.location.reload();
                }}
              >
                Reîncarcă pagina
              </Button>
            )}
            {/* Un link simplu, nu `Link`: aplicația pornește din nou, fără starea care a eșuat. */}
            <Button component="a" href="/" variant={notFound ? 'filled' : 'default'}>
              Înapoi la Acasă
            </Button>
          </Group>
        </Stack>
      </Card>
    </Center>
  );
}
