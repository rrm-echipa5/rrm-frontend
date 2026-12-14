import { apiRequest } from '../../api/client';
import type {
  AppSetting,
  Role,
  SettingKey,
  UserAccount,
  UserAccountPage,
  UserCreateRequest,
  UserUpdateRequest,
} from '../../api/types';

/** Parametrii listei de utilizatori (`GET /api/users`). */
export interface UserListParams {
  page: number;
  size: number;
  q?: string;
  role?: Role;
  /** `true` = doar conturile active, `false` = doar cele dezactivate. */
  active?: boolean;
}

/** `GET /api/users` */
export function listUsers(params: UserListParams): Promise<UserAccountPage> {
  const query = new URLSearchParams({
    page: String(params.page),
    size: String(params.size),
    sort: 'name,asc',
  });
  if (params.q) {
    query.set('q', params.q);
  }
  if (params.role) {
    query.set('role', params.role);
  }
  if (params.active !== undefined) {
    query.set('active', String(params.active));
  }
  return apiRequest<UserAccountPage>(`/users?${query.toString()}`);
}

/** `POST /api/users` */
export function createUser(body: UserCreateRequest): Promise<UserAccount> {
  return apiRequest<UserAccount>('/users', { method: 'POST', body: JSON.stringify(body) });
}

/** `PUT /api/users/{userId}` */
export function updateUser(userId: number, body: UserUpdateRequest): Promise<UserAccount> {
  return apiRequest<UserAccount>(`/users/${String(userId)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

/** `GET /api/settings` */
export function listSettings(): Promise<AppSetting[]> {
  return apiRequest<AppSetting[]>('/settings');
}

/** `PUT /api/settings/{settingKey}` */
export function updateSetting(key: SettingKey, value: number | number[]): Promise<AppSetting> {
  return apiRequest<AppSetting>(`/settings/${key}`, {
    method: 'PUT',
    body: JSON.stringify({ value }),
  });
}
