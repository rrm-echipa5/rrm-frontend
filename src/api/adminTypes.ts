import type { PageMeta, Role, TeamRef, UserRef } from './types';

// ---- Administrare: utilizatori, roluri și setări (KAN-106, KAN-107) ----------

/** Contul unui utilizator în ecranul „Utilizatori și roluri” (`UserAccount`). */
export interface UserAccount {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  /** Doar pentru `SYSTEM_ADMIN`; în căutarea celorlalte roluri e `null`. */
  twoFactorEnabled: boolean | null;
  teams: TeamRef[];
  createdAt: string;
}

/** O pagină de utilizatori (`UserAccountPage`). */
export interface UserAccountPage {
  content: UserAccount[];
  page: PageMeta;
}

/** `POST /users`: contul nou, activ, fără 2FA (`UserCreateRequest`). */
export interface UserCreateRequest {
  name: string;
  email: string;
  role: Role;
  password: string;
}

/** `PUT /users/{userId}` (`UserUpdateRequest`). */
export interface UserUpdateRequest {
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
}

/** Cheile setărilor globale (`SettingKey`). */
export type SettingKey =
  | 'reminders.hoursBefore'
  | 'auth.trustedDeviceDays'
  | 'auth.accessTokenMinutes'
  | 'calendar.maxRangeDays'
  | 'notifications.emailRetryMinutes'
  | 'reservations.maxAdvanceDays';

/** O setare globală (`AppSetting`): un număr întreg pozitiv sau o listă de astfel de numere. */
export interface AppSetting {
  key: SettingKey;
  value: number | number[];
  updatedAt: string;
  updatedBy?: UserRef | null;
}
