import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Button,
  Card,
  Center,
  Checkbox,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useMutation, type UseMutationResult, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';

import type { ApiError } from '../../api/client';
import type { LoginResult } from '../../api/types';
import { login } from './authApi';
import { type RedirectState, redirectTarget } from './redirect';
import {
  deviceTokenFor,
  rememberedEmail,
  rememberEmail,
  saveSession,
  sessionEndReason,
  useSession,
} from './session';

/** Aceleași limite ca `LoginRequest` din `rrm-api.yaml`. */
const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Completează e-mailul.')
    .max(254, 'E-mailul poate avea cel mult 254 de caractere.')
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'E-mailul nu are un format valid.'),
  password: z
    .string()
    .min(8, 'Parola are cel puțin 8 caractere.')
    .max(128, 'Parola poate avea cel mult 128 de caractere.'),
  rememberEmail: z.boolean(),
});

type LoginValues = z.infer<typeof loginSchema>;

/** Starea trimisă paginii de verificare în 2 pași. */
export interface TwoFactorState extends RedirectState {
  challengeId: string;
  email: string;
}

/**
 * Trimite e-mailul și parola. Fără verificare în 2 pași sesiunea începe imediat și utilizatorul
 * revine la pagina cerută; altfel urmează pagina codului, cu `challengeId`.
 */
function useLogin(from: string | undefined): UseMutationResult<LoginResult, ApiError, LoginValues> {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMutation<LoginResult, ApiError, LoginValues>({
    mutationFn: (values) => {
      const deviceToken = deviceTokenFor(values.email);
      return login({
        email: values.email.trim(),
        password: values.password,
        ...(deviceToken === undefined ? {} : { deviceToken }),
      });
    },
    onSuccess: (result, values) => {
      rememberEmail(values.rememberEmail ? values.email.trim() : null);
      if (result.status === 'TWO_FACTOR_REQUIRED' && result.challengeId !== undefined) {
        const state: TwoFactorState = {
          challengeId: result.challengeId,
          email: values.email.trim(),
          ...(from === undefined ? {} : { from }),
        };
        void navigate('/login/2fa', { state });
        return;
      }
      if (result.tokens !== undefined) {
        queryClient.clear();
        saveSession(result.tokens);
        void navigate(redirectTarget(from), { replace: true });
      }
    },
  });
}

/**
 * Pagina de autentificare (ecranul din prototipul 9.1): e-mail și parolă. Fără verificare în 2
 * pași, sesiunea începe imediat; altfel urmează pagina codului. Mesajele de eroare vin din API.
 */
export function LoginPage(): React.JSX.Element {
  const location = useLocation();
  const session = useSession();
  const saved = rememberedEmail();
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: saved, password: '', rememberEmail: saved !== '' },
  });
  const from = (location.state as RedirectState | null)?.from;
  const submit = useLogin(from);

  if (session !== null) {
    // Deja autentificat (sau tocmai autentificat): pagina cerută, nu formularul.
    return <Navigate to={redirectTarget(from)} replace />;
  }
  const expired = sessionEndReason() === 'expired';

  return (
    <Center mih="80vh">
      <Card withBorder shadow="sm" padding="xl" w={420} maw="100%">
        <form
          data-cy="login-form"
          noValidate
          onSubmit={(event) => {
            void form.handleSubmit((values) => {
              submit.mutate(values);
            })(event);
          }}
        >
          <Stack gap="md">
            <div>
              <Title order={2}>Autentificare</Title>
              <Text c="dimmed" size="sm">
                Research Resource Manager – contul instituțional
              </Text>
            </div>
            {expired && submit.error === null && (
              <Alert color="yellow" data-cy="session-expired">
                Sesiunea a expirat. Autentifică-te din nou.
              </Alert>
            )}
            {submit.error !== null && (
              <Alert color="red" data-cy="login-error" role="alert">
                {submit.error.message}
              </Alert>
            )}
            <TextInput
              label="E-mail"
              type="email"
              autoComplete="username"
              data-cy="login-email"
              error={form.formState.errors.email?.message}
              {...form.register('email')}
            />
            <PasswordInput
              label="Parolă"
              autoComplete="current-password"
              data-cy="login-password"
              error={form.formState.errors.password?.message}
              {...form.register('password')}
            />
            <Checkbox label="Ține minte e-mailul" {...form.register('rememberEmail')} />
            <Button type="submit" loading={submit.isPending} data-cy="login-submit">
              Autentificare
            </Button>
          </Stack>
        </form>
      </Card>
    </Center>
  );
}
