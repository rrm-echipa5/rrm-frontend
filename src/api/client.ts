import { clearSession, getSession, saveSession } from '../features/auth/session';
import type {
  AlternativeSlot,
  AuthTokens,
  FieldError,
  HealthStatus,
  MaintenanceBlock,
  Problem,
} from './types';

/** Prefixul API-ului; în dezvoltare, Vite trimite `/api` către backend-ul local. */
export const API_BASE_URL = '/api';

/** Eroare întoarsă de API, cu corpul `application/problem+json` (sau un echivalent local). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: FieldError[];
  /** Sloturile libere propuse la `409 SLOT_UNAVAILABLE`; goală pentru celelalte erori. */
  readonly alternativeSlots: AlternativeSlot[];
  /** Mentenanța cu care se suprapune intervalul, la `409 MAINTENANCE_OVERLAP`. */
  readonly existingMaintenance: MaintenanceBlock | null;

  constructor(problem: Problem) {
    super(problem.detail ?? problem.title);
    this.name = 'ApiError';
    this.status = problem.status;
    this.code = problem.code;
    this.fieldErrors = problem.errors ?? [];
    this.alternativeSlots = problem.alternativeSlots ?? [];
    this.existingMaintenance = problem.existingMaintenance ?? null;
  }
}

function isProblem(body: unknown): body is Problem {
  return typeof body === 'object' && body !== null && 'code' in body && 'status' in body;
}

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  if (isProblem(body)) {
    return new ApiError(body);
  }
  return new ApiError({
    title: response.statusText,
    status: response.status,
    code: 'UNEXPECTED_RESPONSE',
    detail: `Serverul a răspuns cu ${String(response.status)} ${response.statusText}.`,
  });
}

const NETWORK_ERROR = new ApiError({
  title: 'Network Error',
  status: 0,
  code: 'NETWORK_ERROR',
  detail: 'Serverul nu poate fi contactat. Verifică dacă backend-ul rulează.',
});

async function send(
  path: string,
  init: RequestInit,
  accessToken: string | null,
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  // Pentru `FormData` (încărcarea fișierelor) browserul pune singur `multipart/form-data`, cu
  // separatorul dintre câmpuri; un `Content-Type` scris de mână l-ar pierde.
  if (init.body !== undefined && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken !== null) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  try {
    return await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw NETWORK_ERROR;
  }
}

/** Endpoint-urile de autentificare fără token: un 401 de aici nu înseamnă sesiune expirată. */
function isPublicAuthPath(path: string): boolean {
  return ['/auth/login', '/auth/2fa/', '/auth/refresh'].some((prefix) => path.startsWith(prefix));
}

let refreshing: Promise<boolean> | null = null;

/**
 * Reînnoiește token-urile cu `POST /auth/refresh` (o singură cerere, chiar dacă mai multe apeluri
 * primesc 401 în același timp). Dacă serverul refuză, sesiunea a expirat (60 de minute fără
 * activitate, KAN-66): token-urile se șterg, iar aplicația trimite la autentificare.
 */
function refreshSession(refreshToken: string): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const response = await send(
        '/auth/refresh',
        { method: 'POST', body: JSON.stringify({ refreshToken }) },
        null,
      );
      if (!response.ok) {
        clearSession('expired');
        return false;
      }
      saveSession((await response.json()) as AuthTokens);
      return true;
    } catch {
      // Fără rețea sesiunea rămâne; cererea eșuează cu NETWORK_ERROR.
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** Trimite cererea cu token-ul sesiunii; la 401 reînnoiește token-ul și o repetă o dată. */
async function sendWithSession(path: string, init: RequestInit): Promise<Response> {
  const session = getSession();
  const response = await send(path, init, session?.accessToken ?? null);
  if (response.status !== 401 || session === null || isPublicAuthPath(path)) {
    return response;
  }
  const current = getSession();
  // Altă cerere poate să fi reînnoit deja token-ul între timp.
  const renewed =
    current !== null && current.accessToken !== session.accessToken
      ? true
      : await refreshSession(session.refreshToken);
  const latest = getSession();
  return renewed && latest !== null ? send(path, init, latest.accessToken) : response;
}

/**
 * Trimite o cerere JSON la API și întoarce corpul răspunsului. Atașează token-ul sesiunii, iar la
 * 401 `TOKEN_INVALID` reînnoiește token-ul o dată și repetă cererea.
 *
 * @throws ApiError dacă serverul răspunde cu o eroare sau nu poate fi contactat.
 */
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await sendWithSession(path, init);
  if (!response.ok) {
    throw await toApiError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

/**
 * Descarcă un fișier de la API (de exemplu un manual PDF), cu token-ul sesiunii. Un `<a href>` sau
 * un `<img src>` simplu nu trimite antetul `Authorization`, deci ar primi 401.
 *
 * @param url Calea completă din API, ca `ResourceFile.url` (`/api/resources/7/files/12`).
 * @throws ApiError dacă serverul răspunde cu o eroare sau nu poate fi contactat.
 */
export async function apiDownload(url: string): Promise<Blob> {
  const path = url.startsWith(API_BASE_URL) ? url.slice(API_BASE_URL.length) : url;
  const response = await sendWithSession(path, {});
  if (!response.ok) {
    throw await toApiError(response);
  }
  return response.blob();
}

/** Un fișier descărcat din API, cu numele dat de server. */
export interface DownloadedFile {
  blob: Blob;
  filename: string;
}

/** Numele din `Content-Disposition: attachment; filename="..."`, dacă serverul l-a trimis. */
export function filenameFromDisposition(header: string | null): string | null {
  const match = header === null ? null : /filename="?([^";]+)"?/i.exec(header);
  return match?.[1] ?? null;
}

/**
 * Descarcă un fișier (de exemplu exportul unui raport) cu token-ul sesiunii. Un link simplu nu ar
 * trimite antetul `Authorization`, de aceea fișierul vine prin `fetch`, cu aceeași reînnoire a
 * token-ului ca `apiRequest`.
 *
 * @throws ApiError dacă serverul răspunde cu o eroare sau nu poate fi contactat.
 */
export async function apiDownloadFile(path: string, fallbackName: string): Promise<DownloadedFile> {
  const response = await sendWithSession(path, {});
  if (!response.ok) {
    throw await toApiError(response);
  }
  const filename = filenameFromDisposition(response.headers.get('Content-Disposition'));
  return { blob: await response.blob(), filename: filename ?? fallbackName };
}

/** `GET /api/health`: starea serverului și a bazei de date. */
export function getHealth(): Promise<HealthStatus> {
  return apiRequest<HealthStatus>('/health');
}
