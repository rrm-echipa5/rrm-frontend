import { apiDownloadFile, apiRequest, type DownloadedFile } from '../../api/client';
import type { ProjectHoursReport, ReportExportFormat, ResourceUsageReport } from '../../api/types';
import type { ReportPeriod } from './reportPeriod';

/** Cele două rapoarte din backend (KAN-221). */
export type ReportKind = 'resource-usage' | 'project-hours';

/** Filtrele raportului de utilizare; raportul orelor pe proiecte are doar perioada. */
export interface ReportFilters {
  categoryId?: number | undefined;
}

/**
 * Parametrii cererii. Datele au fusul orar (`+02:00`), deci trec prin `URLSearchParams`: un `+`
 * scris direct în adresă ar ajunge la server ca spațiu.
 */
export function reportQuery(
  period: ReportPeriod,
  filters: ReportFilters = {},
  format?: ReportExportFormat,
): string {
  const query = new URLSearchParams({ from: period.from, to: period.to });
  if (filters.categoryId !== undefined) {
    query.set('categoryId', String(filters.categoryId));
  }
  if (format !== undefined) {
    query.set('format', format);
  }
  return query.toString();
}

/** `GET /api/reports/resource-usage`: utilizarea resurselor și seria săptămânală. */
export function getResourceUsage(
  period: ReportPeriod,
  filters: ReportFilters,
): Promise<ResourceUsageReport> {
  return apiRequest<ResourceUsageReport>(`/reports/resource-usage?${reportQuery(period, filters)}`);
}

/** `GET /api/reports/project-hours`: orele bugetate, consumate și rămase, pe echipe. */
export function getProjectHours(period: ReportPeriod): Promise<ProjectHoursReport> {
  return apiRequest<ProjectHoursReport>(`/reports/project-hours?${reportQuery(period)}`);
}

/** Exportul unui raport în Excel sau PDF, pentru aceeași perioadă și aceleași filtre (KAN-222). */
export function exportReport(
  kind: ReportKind,
  format: ReportExportFormat,
  period: ReportPeriod,
  filters: ReportFilters = {},
): Promise<DownloadedFile> {
  const query = reportQuery(period, kind === 'resource-usage' ? filters : {}, format);
  return apiDownloadFile(`/reports/${kind}?${query}`, `rrm-${kind}.${format}`);
}

/** Salvează fișierul descărcat pe calculatorul utilizatorului, printr-un link temporar. */
export function saveDownloadedFile(file: DownloadedFile): void {
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
