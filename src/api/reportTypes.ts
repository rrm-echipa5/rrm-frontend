// Tipurile rapoartelor (KAN-221, KAN-222), cu aceleași nume ca schemele din backend
// (`app/modules/reports/schemas.py`). Ratele sunt fracții între 0 și 1, nu procente.

/** Un punct din seria săptămânală a graficului de utilizare (`WeeklyUsagePoint`). */
export interface WeeklyUsagePoint {
  /** Data de luni a săptămânii, `YYYY-MM-DD`. */
  weekStart: string;
  bookedHours: number;
  reservationsCount: number;
  noShowCount: number;
}

/** Utilizarea unei resurse în perioada aleasă (`ResourceUsageItem`). */
export interface ResourceUsageItem {
  resourceId: number;
  resourceName: string;
  categoryId: number;
  categoryName: string;
  bookedHours: number;
  maintenanceHours: number;
  availableHours: number;
  utilizationRate: number;
  confirmedCount: number;
  noShowCount: number;
  noShowRate: number;
}

/** `GET /reports/resource-usage` (`ResourceUsageReport`). */
export interface ResourceUsageReport {
  from: string;
  to: string;
  totalBookedHours: number;
  totalAvailableHours: number;
  averageUtilizationRate: number;
  totalConfirmedCount: number;
  totalNoShowCount: number;
  overallNoShowRate: number;
  resources: ResourceUsageItem[];
  weeklySeries: WeeklyUsagePoint[];
}

/** Orele unui proiect (`ProjectHoursItem`). */
export interface ProjectHoursItem {
  projectId: number;
  projectTitle: string;
  budgetHours: number;
  /** Orele rezervate în perioada aleasă. */
  periodHours: number;
  /** Orele consumate din buget de la începutul proiectului. */
  usedHours: number;
  remainingHours: number;
  reservationsCount: number;
}

/** Orele pe proiectele unei echipe (`TeamProjectHours`). */
export interface TeamProjectHours {
  teamId: number;
  teamName: string;
  totalBudgetHours: number;
  totalPeriodHours: number;
  totalUsedHours: number;
  totalRemainingHours: number;
  projects: ProjectHoursItem[];
}

/** `GET /reports/project-hours` (`ProjectHoursReport`). */
export interface ProjectHoursReport {
  from: string;
  to: string;
  totalBudgetHours: number;
  totalPeriodHours: number;
  totalUsedHours: number;
  totalRemainingHours: number;
  teams: TeamProjectHours[];
}

/** Formatul exportului (`format=xlsx|pdf`). */
export type ReportExportFormat = 'xlsx' | 'pdf';
