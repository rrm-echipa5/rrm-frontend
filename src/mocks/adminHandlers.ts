import { http, HttpResponse, type JsonBodyType } from 'msw';

import type { Role } from '../api/types';
import {
  type AdminResult,
  createAccount,
  findAccounts,
  listSettings,
  updateAccount,
  updateSetting,
} from './adminMocks';

function respond<T extends JsonBodyType>(result: AdminResult<T>, status = 200): Response {
  if (!result.ok) {
    return HttpResponse.json(
      { type: 'about:blank', ...result.problem },
      {
        status: result.problem.status,
        headers: { 'Content-Type': 'application/problem+json' },
      },
    );
  }
  return HttpResponse.json(result.value, { status });
}

async function jsonBody(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
}

/** Handlerele ecranelor de administrare: `/users` și `/settings` (KAN-108). */
export const adminHandlers = [
  http.get('/api/users', ({ request }) => {
    const params = new URL(request.url).searchParams;
    const page = Number(params.get('page') ?? 0);
    const size = Number(params.get('size') ?? 20);
    const active = params.get('active');
    const matches = findAccounts({
      q: params.get('q') ?? '',
      roles: params.getAll('role') as Role[],
      active: active === null ? null : active === 'true',
    });
    return HttpResponse.json({
      content: matches.slice(page * size, (page + 1) * size),
      page: {
        page,
        size,
        totalElements: matches.length,
        totalPages: Math.ceil(matches.length / size),
      },
    });
  }),

  http.post('/api/users', async ({ request }) =>
    respond(createAccount(await jsonBody(request)), 201),
  ),

  http.put('/api/users/:userId', async ({ request, params }) =>
    respond(updateAccount(Number(params['userId']), await jsonBody(request))),
  ),

  http.get('/api/settings', () => respond(listSettings())),

  http.put('/api/settings/:settingKey', async ({ request, params }) => {
    const body = await jsonBody(request);
    return respond(updateSetting(String(params['settingKey']), body['value']));
  }),
];
