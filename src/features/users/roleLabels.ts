import type { Role } from '../../api/types';

/** Denumirea rolurilor în interfață (enumerarea `Rol` din diagrama de clase 8.1). */
export const ROLE_LABELS: Record<Role, string> = {
  STUDENT: 'Student',
  RESEARCHER: 'Cercetător',
  RESOURCE_ADMIN: 'Administrator resursă',
  SYSTEM_ADMIN: 'Administrator de sistem',
};

/** Rolurile care administrează catalogul de resurse (pagina „Resurse”). */
export const RESOURCE_MANAGER_ROLES: readonly Role[] = ['RESOURCE_ADMIN', 'SYSTEM_ADMIN'];

/** Rolurile care pot avea cereri de aprobat (pagina „Aprobări”, KAN-105). */
export const APPROVER_ROLES: readonly Role[] = ['RESEARCHER', 'RESOURCE_ADMIN'];

/** Rolurile care administrează conturile și setările globale. */
export const SYSTEM_ADMIN_ROLES: readonly Role[] = ['SYSTEM_ADMIN'];

/** Rolurile care văd echipele de cercetare: membrii lor și `SYSTEM_ADMIN` (pagina „Echipe”). */
export const TEAM_ROLES: readonly Role[] = ['STUDENT', 'RESEARCHER', 'SYSTEM_ADMIN'];
