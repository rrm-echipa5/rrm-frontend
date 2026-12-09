import { apiRequest } from '../../api/client';
import type {
  AuthTokens,
  LoginRequest,
  LoginResult,
  TwoFactorVerifyRequest,
} from '../../api/types';

/** `POST /api/auth/login`: primul pas, cu e-mailul și parola. */
export function login(body: LoginRequest): Promise<LoginResult> {
  return apiRequest<LoginResult>('/auth/login', { method: 'POST', body: JSON.stringify(body) });
}

/** `POST /api/auth/2fa/verify`: al doilea pas, cu codul din aplicația de autentificare. */
export function verifyTwoFactor(body: TwoFactorVerifyRequest): Promise<AuthTokens> {
  return apiRequest<AuthTokens>('/auth/2fa/verify', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** `POST /api/auth/logout`: închide sesiunea curentă pe server. */
export function logout(): Promise<void> {
  return apiRequest<undefined>('/auth/logout', { method: 'POST' });
}
