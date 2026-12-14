import { resetSessionForTests, saveSession } from '../features/auth/session';
import { jsonResponse } from '../test/render';
import { apiDownloadFile, ApiError, filenameFromDisposition } from './client';

const TOKENS = {
  accessToken: 'acces-1',
  tokenType: 'Bearer' as const,
  expiresIn: 900,
  refreshToken: 'reinnoire-1',
};

function fileResponse(disposition: string | null): Response {
  const headers = new Headers({ 'Content-Type': 'application/pdf' });
  if (disposition !== null) {
    headers.set('Content-Disposition', disposition);
  }
  return new Response('%PDF-1.4', { status: 200, headers });
}

beforeEach(() => {
  sessionStorage.clear();
  resetSessionForTests();
});

describe('filenameFromDisposition', () => {
  it('citește numele din antet, cu sau fără ghilimele', () => {
    expect(filenameFromDisposition('attachment; filename="rrm-utilizare-2026-11.pdf"')).toBe(
      'rrm-utilizare-2026-11.pdf',
    );
    expect(filenameFromDisposition('attachment; filename=raport.xlsx')).toBe('raport.xlsx');
  });

  it('întoarce null fără antet sau fără nume', () => {
    expect(filenameFromDisposition(null)).toBeNull();
    expect(filenameFromDisposition('attachment')).toBeNull();
  });
});

describe('apiDownloadFile', () => {
  it('trimite token-ul și întoarce fișierul cu numele de la server', async () => {
    saveSession(TOKENS);
    const fetchMock = vi
      .fn()
      .mockResolvedValue(fileResponse('attachment; filename="rrm-utilizare-2026-11.pdf"'));
    vi.stubGlobal('fetch', fetchMock);

    const file = await apiDownloadFile('/reports/resource-usage?format=pdf', 'raport.pdf');

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer acces-1');
    expect(file.filename).toBe('rrm-utilizare-2026-11.pdf');
    expect(await file.blob.text()).toBe('%PDF-1.4');
  });

  it('folosește numele de rezervă când serverul nu trimite Content-Disposition', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fileResponse(null)));

    const file = await apiDownloadFile('/reports/project-hours?format=pdf', 'raport.pdf');

    expect(file.filename).toBe('raport.pdf');
  });

  it('transformă răspunsul de eroare în ApiError, cu codul de la server', async () => {
    const forbidden = {
      title: 'Forbidden',
      status: 403,
      code: 'FORBIDDEN',
      detail: 'Doar administratorii și coordonatorii de echipă au acces la rapoarte.',
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(forbidden, 403)));

    const error = await apiDownloadFile('/reports/resource-usage?format=xlsx', 'r.xlsx').catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe('FORBIDDEN');
  });
});
