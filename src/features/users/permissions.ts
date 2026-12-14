// Ce acțiuni arată interfața pentru fiecare rol, după secțiunile „Roluri” din rrm-api.yaml.
// Serverul verifică oricum fiecare cerere; aici doar nu arătăm butoane care ar primi 403.

import type { CurrentUser, ResourceDetail, Role, TeamDetail } from '../../api/types';

/** Acțiunile din pagina „Resurse” permise rolului curent. */
export interface ResourcePermissions {
  /** `POST /resources`: `RESOURCE_ADMIN`, `SYSTEM_ADMIN`. */
  canCreate: boolean;
  /** `PUT /resources/{id}`: administratorul resursei (serverul verifică resursa), `SYSTEM_ADMIN`. */
  canEdit: boolean;
  /** `DELETE /resources/{id}`: doar `SYSTEM_ADMIN`. */
  canDelete: boolean;
}

/**
 * Acțiunile permise pentru rolul dat. Cu rolul necunoscut (`null`, de exemplu cât timp backend-ul
 * nu are încă `GET /users/me`), butoanele rămân, iar serverul răspunde cu 403 unde nu e voie.
 */
export function resourcePermissions(role: Role | null): ResourcePermissions {
  if (role === null) {
    return { canCreate: true, canEdit: true, canDelete: true };
  }
  const admin = role === 'RESOURCE_ADMIN' || role === 'SYSTEM_ADMIN';
  return { canCreate: admin, canEdit: admin, canDelete: role === 'SYSTEM_ADMIN' };
}

/**
 * Dacă utilizatorul poate salva fișa resursei (`PUT /resources/{id}`): administratorul ei sau
 * `SYSTEM_ADMIN`. `ResourceSummary` nu are administratorul, deci în listă „Modifică” apare pentru
 * orice `RESOURCE_ADMIN`; verificarea pe resursă se face după ce fișa s-a încărcat. Cu utilizatorul
 * necunoscut (fără `GET /users/me`), formularul rămâne, iar serverul decide.
 */
export function canEditResource(
  user: CurrentUser | undefined,
  resource: Pick<ResourceDetail, 'administrator'>,
): boolean {
  if (user === undefined || user.role === 'SYSTEM_ADMIN') {
    return true;
  }
  return user.role === 'RESOURCE_ADMIN' && resource.administrator.id === user.id;
}

/**
 * Dacă rolul are rezervări proprii (`GET /users/me/reservations`, `POST /reservations`): doar
 * `STUDENT` și `RESEARCHER`, ca în cazul de utilizare 2.1. Administratorii aprobă și administrează,
 * nu rezervă. Cu rolul necunoscut, legăturile rămân, iar serverul răspunde cu 403 unde nu e voie.
 */
export function canReserve(role: Role | null): boolean {
  return role === null || role === 'STUDENT' || role === 'RESEARCHER';
}

/**
 * Dacă rolul poate aproba cereri de rezervare (`GET /approval-requests`): coordonatorii de echipă
 * (`RESEARCHER`) și administratorii de resurse (`RESOURCE_ADMIN`).
 */
export function canApprove(role: Role | null): boolean {
  return role === 'RESEARCHER' || role === 'RESOURCE_ADMIN';
}

/** Dacă utilizatorul coordonează cel puțin o echipă (coordonatorul e un `RESEARCHER` din echipă). */
export function isTeamCoordinator(user: CurrentUser | undefined): boolean {
  return user?.role === 'RESEARCHER' && user.teams.some((team) => team.coordinator?.id === user.id);
}

/**
 * Pagina „Rapoarte” (`GET /reports/resource-usage`): administratorul de sistem, administratorii de
 * resurse (doar resursele lor) și coordonatorii de echipă (doar rezervările echipelor lor).
 */
export function canViewReports(user: CurrentUser | undefined): boolean {
  return (
    user?.role === 'SYSTEM_ADMIN' || user?.role === 'RESOURCE_ADMIN' || isTeamCoordinator(user)
  );
}

/**
 * Raportul orelor pe proiecte (`GET /reports/project-hours`): doar administratorul de sistem și
 * coordonatorii de echipă; pentru administratorii de resurse serverul răspunde cu 403.
 */
export function canViewProjectHours(user: CurrentUser | undefined): boolean {
  return user?.role === 'SYSTEM_ADMIN' || isTeamCoordinator(user);
}

/**
 * Dacă rolul vede lista echipelor (`GET /teams`): cercetătorii (echipele lor) și `SYSTEM_ADMIN`
 * (toate). Studenții își văd echipele din profil (`GET /users/me`).
 */
export function canListTeams(role: Role | null): boolean {
  return role === 'RESEARCHER' || role === 'SYSTEM_ADMIN';
}

/** Dacă rolul poate crea o echipă (`POST /teams`): un cercetător devine coordonatorul ei. */
export function canCreateTeam(role: Role | null): boolean {
  return canListTeams(role);
}

/**
 * Dacă utilizatorul administrează echipa (membri și proiecte): coordonatorul ei sau `SYSTEM_ADMIN`.
 * Ceilalți membri văd pagina, fără butoanele de modificare.
 */
export function canManageTeam(
  user: CurrentUser | undefined,
  team: Pick<TeamDetail, 'coordinator'>,
): boolean {
  return user !== undefined && (user.role === 'SYSTEM_ADMIN' || user.id === team.coordinator.id);
}
