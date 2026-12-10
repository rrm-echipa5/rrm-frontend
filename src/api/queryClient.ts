import { QueryClient } from '@tanstack/react-query';

import { ApiError } from './client';

/** De câte ori se reîncearcă o cerere eșuată din cauza rețelei sau a serverului. */
const MAX_RETRIES = 2;

/**
 * Dacă o cerere eșuată merită repetată. Un răspuns 4xx (cerere invalidă, 403, 404, 409, 422) nu
 * se schimbă la o nouă încercare, deci eroarea apare imediat; se reîncearcă doar erorile de rețea
 * (`status` 0) și cele ale serverului (5xx), de cel mult două ori.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  const clientError = error instanceof ApiError && error.status >= 400 && error.status < 500;
  return !clientError && failureCount < MAX_RETRIES;
}

/** Clientul TanStack Query al aplicației, cu regula de reîncercare de mai sus. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: shouldRetry },
    },
  });
}
