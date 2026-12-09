// Autentificarea în stratul mock (KAN-68), cu aceleași răspunsuri ca backend-ul (KAN-64–KAN-66).
//
// Toți utilizatorii din datele de test au parola `Test-RRM-2026!`. Pentru cei cu verificarea în
// 2 pași (1, 2, 3) mock-ul acceptă orice cod de 6 cifre, în afară de `000000`, care arată eroarea.
// Token-urile sunt texte cu id-ul utilizatorului (`mock-access-3`), nu JWT-uri.

import { http, HttpResponse } from 'msw';

import type { AuthTokens, LoginResult, Problem } from '../api/types';
import { findUser, setRequestUser } from './mockDb';
import { SEED_USERS } from './seedData';

/** Parola tuturor utilizatorilor din datele de test, ca în `seed.sql`. */
export const MOCK_PASSWORD = 'Test-RRM-2026!';
const WRONG_CODE = '000000';
const ACCESS_PREFIX = 'mock-access-';
const REFRESH_PREFIX = 'mock-refresh-';
const CHALLENGE_PREFIX = 'mock-challenge-';

function problem(status: number, code: string, detail: string): HttpResponse<Problem> {
  return HttpResponse.json(
    {
      type: 'about:blank',
      title: status === 401 ? 'Unauthorized' : 'Bad Request',
      status,
      code,
      detail,
    },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

const INVALID_CREDENTIALS = (): HttpResponse<Problem> =>
  problem(401, 'INVALID_CREDENTIALS', 'E-mailul sau parola nu sunt corecte.');
const TOKEN_INVALID = (): HttpResponse<Problem> =>
  problem(401, 'TOKEN_INVALID', 'Sesiunea a expirat. Autentifică-te din nou.');

function tokens(userId: number): AuthTokens {
  return {
    accessToken: `${ACCESS_PREFIX}${String(userId)}`,
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshToken: `${REFRESH_PREFIX}${String(userId)}`,
  };
}

/** Id-ul utilizatorului dintr-un token mock cu prefixul dat, dacă utilizatorul există. */
function userIdFrom(token: unknown, prefix: string): number | null {
  if (typeof token !== 'string' || !token.startsWith(prefix)) {
    return null;
  }
  const id = Number(token.slice(prefix.length));
  return findUser(id) === undefined ? null : id;
}

/** Utilizatorul din antetul `Authorization` al cererii, sau `null`. */
export function bearerUserId(request: Request): number | null {
  const header = request.headers.get('Authorization') ?? '';
  return userIdFrom(header.replace(/^Bearer /, ''), ACCESS_PREFIX);
}

/** Câmpurile citite din corpurile cererilor de autentificare; tipul fiecăruia se verifică. */
interface AuthBody {
  email?: unknown;
  password?: unknown;
  challengeId?: unknown;
  code?: unknown;
  refreshToken?: unknown;
}

async function jsonBody(request: Request): Promise<AuthBody> {
  const body: unknown = await request.json().catch(() => null);
  return typeof body === 'object' && body !== null ? body : {};
}

export const authHandlers = [
  // Rulează primul, pentru orice cerere: cererile cu token răspund în numele utilizatorului din
  // token; fără token, mock-ul folosește `VITE_MOCK_USER_ID` (testele componentelor).
  http.all('/api/*', ({ request }) => {
    setRequestUser(bearerUserId(request));
  }),

  http.post('/api/auth/login', async ({ request }) => {
    const body = await jsonBody(request);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const user = SEED_USERS.find((candidate) => candidate.email === email);
    if (user === undefined || body.password !== MOCK_PASSWORD) {
      return INVALID_CREDENTIALS();
    }
    const result: LoginResult = user.twoFactorEnabled
      ? { status: 'TWO_FACTOR_REQUIRED', challengeId: `${CHALLENGE_PREFIX}${String(user.id)}` }
      : { status: 'AUTHENTICATED', tokens: tokens(user.id) };
    return HttpResponse.json(result);
  }),

  http.post('/api/auth/2fa/verify', async ({ request }) => {
    const body = await jsonBody(request);
    const userId = userIdFrom(body.challengeId, CHALLENGE_PREFIX);
    if (userId === null) {
      return problem(401, 'CHALLENGE_INVALID', 'Autentificarea a expirat. Reia autentificarea.');
    }
    if (
      typeof body.code !== 'string' ||
      !/^[0-9]{6}$/.test(body.code) ||
      body.code === WRONG_CODE
    ) {
      return problem(400, 'INVALID_CODE', 'Codul nu este corect. Încearcă din nou.');
    }
    return HttpResponse.json(tokens(userId));
  }),

  http.post('/api/auth/refresh', async ({ request }) => {
    const body = await jsonBody(request);
    const userId = userIdFrom(body.refreshToken, REFRESH_PREFIX);
    return userId === null ? TOKEN_INVALID() : HttpResponse.json(tokens(userId));
  }),

  http.post('/api/auth/logout', ({ request }) =>
    bearerUserId(request) === null ? TOKEN_INVALID() : new HttpResponse(null, { status: 204 }),
  ),
];
