import { apiRequest } from '../../api/client';
import type { DashboardSummary } from '../../api/types';

/** `GET /api/users/me/dashboard`: rezumatul paginii de start, pe rolul utilizatorului (KAN-226). */
export function getDashboard(): Promise<DashboardSummary> {
  return apiRequest<DashboardSummary>('/users/me/dashboard');
}
