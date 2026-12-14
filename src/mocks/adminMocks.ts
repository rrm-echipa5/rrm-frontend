// Conturile și setările globale în stratul mock, cu regulile din backend (KAN-106, KAN-107):
// doar `SYSTEM_ADMIN` le modifică, e-mailul e unic, iar un cont care coordonează o echipă sau
// administrează resurse și ultimul administrator de sistem activ nu pot fi dezactivați.

import type {
  AppSetting,
  FieldError,
  Problem,
  Role,
  SettingKey,
  UserAccount,
  UserCreateRequest,
  UserUpdateRequest,
} from '../api/types';
import { allResources, currentUser, userRef } from './mockDb';
import { SEED_LOADED_AT, SEED_USERS } from './seedData';
import { SEED_TEAMS, teamsOf } from './seedTeams';

/** Rezultatul unei operații: valoarea salvată sau eroarea `application/problem+json`. */
export type AdminResult<T> = { ok: true; value: T } | { ok: false; problem: Problem };

interface MockAccount {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
}

/** Valorile din `db/seed.sql`; listele sunt setările de tip „listă de numere”. */
const SETTING_DEFAULTS: Record<SettingKey, number | number[]> = {
  'reminders.hoursBefore': [24, 1],
  'auth.trustedDeviceDays': 5,
  'auth.accessTokenMinutes': 15,
  'calendar.maxRangeDays': 31,
  'notifications.emailRetryMinutes': [5, 15, 60],
  'reservations.maxAdvanceDays': 365,
};

const ROLES: Role[] = ['STUDENT', 'RESEARCHER', 'RESOURCE_ADMIN', 'SYSTEM_ADMIN'];
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

let accounts: MockAccount[] = [];
let settings: AppSetting[] = [];

/** Readuce conturile și setările la datele de test. */
export function resetAdminMocks(): void {
  accounts = SEED_USERS.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email ?? '',
    role: user.role,
    isActive: true,
    twoFactorEnabled: user.twoFactorEnabled,
    createdAt: SEED_LOADED_AT,
  }));
  settings = Object.entries(SETTING_DEFAULTS).map(([key, value]) => ({
    key: key as SettingKey,
    value: structuredClone(value),
    updatedAt: SEED_LOADED_AT,
    updatedBy: null,
  }));
}

resetAdminMocks();

function fail<T>(
  status: number,
  code: string,
  detail: string,
  errors?: FieldError[],
): AdminResult<T> {
  const titles: Record<number, string> = {
    400: 'Bad Request',
    403: 'Forbidden',
    404: 'Not Found',
    409: 'Conflict',
    422: 'Unprocessable Content',
  };
  const problem: Problem = { title: titles[status] ?? 'Error', status, code, detail };
  return { ok: false, problem: errors ? { ...problem, errors } : problem };
}

function requireSystemAdmin<T>(): AdminResult<T> | null {
  return currentUser().role === 'SYSTEM_ADMIN'
    ? null
    : fail(403, 'ACCESS_DENIED', 'Doar administratorii de sistem pot face această operație.');
}

function toAccount(account: MockAccount, full: boolean): UserAccount {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    isActive: account.isActive,
    twoFactorEnabled: full ? account.twoFactorEnabled : null,
    teams: teamsOf(account.id).map((team) => ({
      id: team.id,
      name: team.name,
      coordinator: userRef(team.coordinatorId),
    })),
    createdAt: account.createdAt,
  };
}

/** Filtrele listei de utilizatori (`GET /users`). */
export interface AccountQuery {
  q: string;
  roles: Role[];
  active: boolean | null;
}

/** Conturile care corespund filtrelor, în ordinea numelui. */
export function findAccounts(query: AccountQuery): UserAccount[] {
  const full = currentUser().role === 'SYSTEM_ADMIN';
  // Celelalte roluri doar caută colegi: văd conturile active, fără starea 2FA.
  const active = full ? query.active : true;
  const text = query.q.trim().toLowerCase();
  return accounts
    .filter((account) => active === null || account.isActive === active)
    .filter((account) => query.roles.length === 0 || query.roles.includes(account.role))
    .filter(
      (account) =>
        text === '' ||
        account.name.toLowerCase().includes(text) ||
        account.email.toLowerCase().includes(text),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'ro'))
    .map((account) => toAccount(account, full));
}

function fieldErrors(body: Partial<UserCreateRequest & UserUpdateRequest>): FieldError[] {
  const errors: FieldError[] = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (name.length < 2 || name.length > 150) {
    errors.push({ field: 'name', message: 'Numele trebuie să aibă între 2 și 150 de caractere.' });
  }
  if (typeof body.email !== 'string' || !EMAIL_PATTERN.test(body.email.trim())) {
    errors.push({ field: 'email', message: 'Adresa de e-mail nu este validă.' });
  }
  if (body.role === undefined || !ROLES.includes(body.role)) {
    errors.push({ field: 'role', message: 'Rolul nu este valid.' });
  }
  return errors;
}

function emailTaken(email: string, exceptId: number | null): boolean {
  const wanted = email.trim().toLowerCase();
  return accounts.some((account) => account.id !== exceptId && account.email === wanted);
}

const EMAIL_EXISTS = <T>(): AdminResult<T> =>
  fail(409, 'EMAIL_EXISTS', 'Există deja un cont cu acest e-mail.');

/** `POST /users`: contul nou e activ și fără verificarea în 2 pași. */
export function createAccount(body: Partial<UserCreateRequest>): AdminResult<UserAccount> {
  const denied = requireSystemAdmin<UserAccount>();
  if (denied) {
    return denied;
  }
  const errors = fieldErrors(body);
  if (typeof body.password !== 'string' || body.password.length < 8) {
    errors.push({ field: 'password', message: 'Parola trebuie să aibă cel puțin 8 caractere.' });
  }
  if (errors.length > 0) {
    return fail(400, 'VALIDATION_FAILED', 'Cererea conține câmpuri invalide.', errors);
  }
  const request = body as UserCreateRequest;
  if (emailTaken(request.email, null)) {
    return EMAIL_EXISTS();
  }
  const created: MockAccount = {
    id: Math.max(...accounts.map((account) => account.id)) + 1,
    name: request.name.trim(),
    email: request.email.trim().toLowerCase(),
    role: request.role,
    isActive: true,
    twoFactorEnabled: false,
    createdAt: new Date().toISOString(),
  };
  accounts = [...accounts, created];
  return { ok: true, value: toAccount(created, true) };
}

function hasResponsibilities(userId: number): boolean {
  return (
    SEED_TEAMS.some((team) => team.coordinatorId === userId) ||
    allResources().some((resource) => resource.administratorId === userId)
  );
}

function ruleViolation(account: MockAccount, body: UserUpdateRequest): AdminResult<never> | null {
  const changes = body.role !== account.role || (account.isActive && !body.isActive);
  if (!changes) {
    return null;
  }
  if (hasResponsibilities(account.id)) {
    return fail(
      422,
      'USER_HAS_RESPONSIBILITIES',
      'Utilizatorul coordonează o echipă sau administrează resurse; predă-le mai întâi altcuiva.',
    );
  }
  const activeAdmins = accounts.filter((a) => a.role === 'SYSTEM_ADMIN' && a.isActive).length;
  if (account.role === 'SYSTEM_ADMIN' && account.isActive && activeAdmins <= 1) {
    return fail(422, 'LAST_SYSTEM_ADMIN', 'Este ultimul administrator de sistem activ.');
  }
  return null;
}

/** `PUT /users/{userId}` */
export function updateAccount(
  userId: number,
  body: Partial<UserUpdateRequest>,
): AdminResult<UserAccount> {
  const denied = requireSystemAdmin<UserAccount>();
  if (denied) {
    return denied;
  }
  const errors = fieldErrors(body);
  if (typeof body.isActive !== 'boolean') {
    errors.push({ field: 'isActive', message: 'Starea contului lipsește.' });
  }
  if (errors.length > 0) {
    return fail(400, 'VALIDATION_FAILED', 'Cererea conține câmpuri invalide.', errors);
  }
  const request = body as UserUpdateRequest;
  const account = accounts.find((candidate) => candidate.id === userId);
  if (account === undefined) {
    return fail(404, 'NOT_FOUND', `Utilizatorul ${String(userId)} nu există.`);
  }
  if (emailTaken(request.email, userId)) {
    return EMAIL_EXISTS();
  }
  const violation = ruleViolation(account, request);
  if (violation) {
    return violation;
  }
  const updated: MockAccount = {
    ...account,
    name: request.name.trim(),
    email: request.email.trim().toLowerCase(),
    role: request.role,
    isActive: request.isActive,
  };
  accounts = accounts.map((candidate) => (candidate.id === userId ? updated : candidate));
  return { ok: true, value: toAccount(updated, true) };
}

/** `GET /settings` */
export function listSettings(): AdminResult<AppSetting[]> {
  return requireSystemAdmin() ?? { ok: true, value: settings };
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function validValue(key: SettingKey, value: unknown): boolean {
  if (Array.isArray(SETTING_DEFAULTS[key])) {
    return Array.isArray(value) && value.length > 0 && value.every(isPositiveInt);
  }
  return isPositiveInt(value);
}

/** `PUT /settings/{settingKey}` */
export function updateSetting(key: string, value: unknown): AdminResult<AppSetting> {
  const denied = requireSystemAdmin<AppSetting>();
  if (denied) {
    return denied;
  }
  if (!(key in SETTING_DEFAULTS)) {
    return fail(404, 'NOT_FOUND', `Setarea ${key} nu există.`);
  }
  const settingKey = key as SettingKey;
  if (!validValue(settingKey, value)) {
    const message = Array.isArray(SETTING_DEFAULTS[settingKey])
      ? 'Valoarea trebuie să fie o listă nevidă de numere întregi pozitive.'
      : 'Valoarea trebuie să fie un număr întreg pozitiv.';
    return fail(400, 'VALIDATION_FAILED', 'Cererea conține câmpuri invalide.', [
      { field: 'value', message },
    ]);
  }
  const saved: AppSetting = {
    key: settingKey,
    value: value as number | number[],
    updatedAt: new Date().toISOString(),
    updatedBy: userRef(currentUser().id),
  };
  settings = settings.map((setting) => (setting.key === settingKey ? saved : setting));
  return { ok: true, value: saved };
}
