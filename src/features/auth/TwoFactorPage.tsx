import {
  Alert,
  Button,
  Card,
  Center,
  Checkbox,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';

import type { ApiError } from '../../api/client';
import type { AuthTokens } from '../../api/types';
import { verifyTwoFactor } from './authApi';
import type { TwoFactorState } from './LoginPage';
import { redirectTarget } from './redirect';
import { saveDeviceToken, saveSession } from './session';

const CODE_PATTERN = /^[0-9]{6}$/;

function isTwoFactorState(value: unknown): value is TwoFactorState {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as TwoFactorState).challengeId === 'string' &&
    typeof (value as TwoFactorState).email === 'string'
  );
}

/**
 * Pasul 2 al autentificării: codul de 6 cifre din aplicația de autentificare. Cu „Ține minte
 * dispozitivul”, următoarele autentificări de pe acest browser nu mai cer codul 5 zile.
 */
export function TwoFactorPage(): React.JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [rememberDevice, setRememberDevice] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const state: unknown = location.state;
  const verify = useMutation<AuthTokens, ApiError, TwoFactorState>({
    mutationFn: (current) =>
      verifyTwoFactor({ challengeId: current.challengeId, code, rememberDevice }),
    onSuccess: (tokens, current) => {
      if (tokens.deviceToken !== undefined) {
        saveDeviceToken(current.email, tokens.deviceToken);
      }
      queryClient.clear();
      saveSession(tokens);
      void navigate(redirectTarget(current.from), { replace: true });
    },
  });

  if (!isTwoFactorState(state)) {
    // Fără `challengeId` (de exemplu după reîncărcarea paginii) se reia autentificarea.
    return <Navigate to="/login" replace />;
  }
  const submit = (event: React.SyntheticEvent): void => {
    event.preventDefault();
    if (!CODE_PATTERN.test(code)) {
      setCodeError('Codul are exact 6 cifre.');
      return;
    }
    setCodeError(null);
    verify.mutate(state);
  };

  return (
    <Center mih="80vh">
      <Card withBorder shadow="sm" padding="xl" w={420} maw="100%">
        <form noValidate onSubmit={submit} data-cy="totp-form">
          <Stack gap="md">
            <div>
              <Title order={2}>Verificarea în 2 pași</Title>
              <Text c="dimmed" size="sm">
                Introdu codul de 6 cifre din aplicația de autentificare pentru {state.email}.
              </Text>
            </div>
            {verify.error !== null && (
              <Alert color="red" data-cy="totp-error" role="alert">
                {verify.error.message}
              </Alert>
            )}
            <TextInput
              label="Cod"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              data-cy="totp-code"
              value={code}
              error={codeError}
              onChange={(event) => {
                setCode(event.currentTarget.value.replace(/\D/g, ''));
              }}
            />
            <Checkbox
              label="Ține minte dispozitivul 5 zile"
              checked={rememberDevice}
              onChange={(event) => {
                setRememberDevice(event.currentTarget.checked);
              }}
            />
            <Button type="submit" loading={verify.isPending} data-cy="totp-submit">
              Verifică
            </Button>
            <Text size="sm">
              <Link to="/login">Înapoi la autentificare</Link>
            </Text>
          </Stack>
        </form>
      </Card>
    </Center>
  );
}
