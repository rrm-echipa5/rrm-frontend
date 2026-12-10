import {
  clearSession,
  getSession,
  resetSessionForTests,
  saveSession,
} from '../features/auth/session';
import { jsonResponse } from '../test/render';
import { apiRequest } from './client';

const TOKENS = {
  accessToken: 'acces-1',
  tokenType: 'Bearer' as const,
  expiresIn: 900,
  refreshToken: 'reinnoire-1',
};
const RENEWED = { ...TOKENS, accessToken: 'acces-2', refreshToken: 'reinnoire-2' };
const EXPIRED = {
  title: 'Unauthorized',
  status: 401,
  code: 'TOKEN_INVALID',
  detail: 'Sesiunea a expirat.',
};

function authorization(call: unknown[]): string | null {
  return new Headers((call[1] as RequestInit).headers).get('Authorization');
}

beforeEach(() => {
  sessionStorage.clear();
  resetSessionForTests();
});

describe('apiRequest cu sesiunea', () => {
  it('nu trimite antetul Authorization fără sesiune', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ status: 'ok' }));
    vi.stubGlobal('fetch', fetchMock);

    await apiRequest('/health');

    expect(authorization(fetchMock.mock.calls[0] as unknown[])).toBeNull();
  });

  it('atașează token-ul de acces la fiecare cerere', async () => {
    saveSession(TOKENS);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 4 }));
    vi.stubGlobal('fetch', fetchMock);

    await apiRequest('/users/me');

    expect(authorization(fetchMock.mock.calls[0] as unknown[])).toBe('Bearer acces-1');
  });

  it('la 401 reînnoiește token-ul o dată și repetă cererea', async () => {
    saveSession(TOKENS);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(EXPIRED, 401))
      .mockResolvedValueOnce(jsonResponse(RENEWED))
      .mockResolvedValueOnce(jsonResponse({ id: 4 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/users/me')).resolves.toEqual({ id: 4 });

    const refresh = fetchMock.mock.calls[1] as unknown[];
    expect(refresh[0]).toBe('/api/auth/refresh');
    expect((refresh[1] as RequestInit).body).toBe(JSON.stringify({ refreshToken: 'reinnoire-1' }));
    expect(authorization(refresh)).toBeNull();
    expect(authorization(fetchMock.mock.calls[2] as unknown[])).toBe('Bearer acces-2');
    expect(getSession()).toEqual({ accessToken: 'acces-2', refreshToken: 'reinnoire-2' });
  });

  it('cererile care primesc 401 în același timp fac o singură reînnoire', async () => {
    saveSession(TOKENS);
    const fetchMock = vi.fn((url: string, init: RequestInit) => {
      if (url === '/api/auth/refresh') {
        return Promise.resolve(jsonResponse(RENEWED));
      }
      const token = new Headers(init.headers).get('Authorization');
      return Promise.resolve(
        token === 'Bearer acces-2' ? jsonResponse({ ok: true }) : jsonResponse(EXPIRED, 401),
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    await Promise.all([apiRequest('/users/me'), apiRequest('/resources')]);

    const refreshes = fetchMock.mock.calls.filter(([url]) => url === '/api/auth/refresh');
    expect(refreshes).toHaveLength(1);
  });

  it('închide sesiunea dacă reînnoirea e refuzată', async () => {
    saveSession(TOKENS);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(EXPIRED, 401))
      .mockResolvedValueOnce(jsonResponse(EXPIRED, 401));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/users/me')).rejects.toMatchObject({ status: 401 });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getSession()).toBeNull();
    expect(sessionStorage.getItem('rrm.session')).toBeNull();
  });

  it('nu reînnoiește la 401 de la login (parolă greșită)', async () => {
    saveSession(TOKENS);
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ ...EXPIRED, code: 'INVALID_CREDENTIALS' }, 401));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/auth/login', { method: 'POST', body: '{}' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('nu repetă cererea dacă 403 (rolul nu are acces)', async () => {
    saveSession(TOKENS);
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ ...EXPIRED, status: 403, code: 'ACCESS_DENIED' }, 403));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/resources', { method: 'POST', body: '{}' })).rejects.toMatchObject({
      status: 403,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getSession()).not.toBeNull();
  });
});

describe('sesiunea', () => {
  it('păstrează token-urile în sessionStorage', () => {
    saveSession(TOKENS);
    resetSessionForTests();

    expect(getSession()).toEqual({ accessToken: 'acces-1', refreshToken: 'reinnoire-1' });
    expect(localStorage.getItem('rrm.session')).toBeNull();
  });

  it('ignoră o valoare stricată din sessionStorage', () => {
    sessionStorage.setItem('rrm.session', '{nu e json');

    expect(getSession()).toBeNull();
  });

  it('se șterge la logout', () => {
    saveSession(TOKENS);
    clearSession('logout');

    expect(getSession()).toBeNull();
  });
});
