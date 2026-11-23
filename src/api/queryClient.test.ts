import { ApiError } from './client';
import { shouldRetry } from './queryClient';

function apiError(status: number): ApiError {
  return new ApiError({ title: 'Error', status, code: 'TEST' });
}

describe('shouldRetry', () => {
  it.each([400, 401, 403, 404, 409, 422])('nu reîncearcă un răspuns %i', (status) => {
    expect(shouldRetry(0, apiError(status))).toBe(false);
  });

  it('reîncearcă erorile de rețea și de server de cel mult două ori', () => {
    for (const error of [apiError(0), apiError(500), apiError(502), new Error('neașteptat')]) {
      expect(shouldRetry(0, error)).toBe(true);
      expect(shouldRetry(1, error)).toBe(true);
      expect(shouldRetry(2, error)).toBe(false);
    }
  });
});
