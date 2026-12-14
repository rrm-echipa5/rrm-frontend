import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';

import { type ApiError, apiRequest } from '../../api/client';
import type { ResourceCalendar } from '../../api/types';
import type { TimeRange } from './calendarSelection';

/** Calendarul consolidat al resurselor dintr-un laborator (`LabCalendar`, `GET /api/calendar`). */
export interface LabCalendar {
  location: string;
  start: string;
  end: string;
  /** Câte un calendar pentru fiecare resursă din locație (fără cele defecte). */
  resources: ResourceCalendar[];
}

/** Ce se cere: începutul locației („Corp C”), categoria opțională și intervalul. */
export interface LabCalendarParams {
  location: string;
  categoryId: number | null;
  range: TimeRange;
}

/** `GET /api/calendar?location&from&to[&categoryId]` (KAN-224). */
export function getLabCalendar(params: LabCalendarParams): Promise<LabCalendar> {
  const query = new URLSearchParams({
    location: params.location,
    from: params.range.start,
    to: params.range.end,
  });
  if (params.categoryId !== null) {
    query.set('categoryId', String(params.categoryId));
  }
  return apiRequest<LabCalendar>(`/calendar?${query.toString()}`);
}

/** Calendarul laboratorului; nu se cere până nu e aleasă o locație. */
export function useLabCalendar(params: LabCalendarParams): UseQueryResult<LabCalendar, ApiError> {
  const location = params.location.trim();
  return useQuery<LabCalendar, ApiError>({
    queryKey: ['calendar', location, params.categoryId, params.range.start, params.range.end],
    queryFn: () => getLabCalendar({ ...params, location }),
    enabled: location !== '',
    placeholderData: keepPreviousData,
  });
}

/**
 * Laboratorul (clădirea) dintr-o locație de resursă: partea dinaintea primei virgule
 * („Corp C, sala C204” → „Corp C”).
 */
export function labOf(location: string | null): string | null {
  const lab = location?.split(',')[0]?.trim() ?? '';
  return lab === '' ? null : lab;
}

/** Adresa calendarului de laborator pentru o locație. */
export function labCalendarPath(location: string): string {
  return `/calendar?${new URLSearchParams({ location }).toString()}`;
}
