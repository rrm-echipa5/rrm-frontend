import { apiRequest } from '../../api/client';
import type { DashboardSummary } from '../../api/types';

/**
 * Cheia rezumatului din pagina de start. Mutațiile care schimbă ce arată dashboard-ul (rezervări,
 * aprobări, notificări citite) o invalidează, altfel pagina arată până la 30 s date vechi (KAN-235).
 */
export const DASHBOARD_KEY = ['users', 'me', 'dashboard'] as const;

/** `GET /api/users/me/dashboard`: rezumatul paginii de start, pe rolul utilizatorului (KAN-226). */
export function getDashboard(): Promise<DashboardSummary> {
  return apiRequest<DashboardSummary>('/users/me/dashboard');
}
