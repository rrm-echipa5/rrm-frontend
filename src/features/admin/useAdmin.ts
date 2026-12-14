import {
  keepPreviousData,
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { ApiError } from '../../api/client';
import type {
  AppSetting,
  SettingKey,
  UserAccount,
  UserAccountPage,
  UserCreateRequest,
  UserUpdateRequest,
} from '../../api/types';
import {
  createUser,
  listSettings,
  listUsers,
  updateSetting,
  updateUser,
  type UserListParams,
} from './adminApi';

const USERS_KEY = ['admin', 'users'] as const;
const SETTINGS_KEY = ['admin', 'settings'] as const;

/** O pagină de utilizatori; pagina anterioară rămâne afișată cât se încarcă următoarea. */
export function useUserList(params: UserListParams): UseQueryResult<UserAccountPage, ApiError> {
  return useQuery<UserAccountPage, ApiError>({
    queryKey: [...USERS_KEY, params],
    queryFn: () => listUsers(params),
    placeholderData: keepPreviousData,
  });
}

/** Datele trimise la salvarea unui cont: `userId` lipsește la creare. */
export type SaveUserInput =
  { userId: null; body: UserCreateRequest } | { userId: number; body: UserUpdateRequest };

/** Creează (`POST`) sau modifică (`PUT`) un cont; lista se reîncarcă după salvare. */
export function useSaveUser(): UseMutationResult<UserAccount, ApiError, SaveUserInput> {
  const queryClient = useQueryClient();
  return useMutation<UserAccount, ApiError, SaveUserInput>({
    mutationFn: (input) =>
      input.userId === null ? createUser(input.body) : updateUser(input.userId, input.body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USERS_KEY }),
  });
}

/** Setările globale. */
export function useSettings(): UseQueryResult<AppSetting[], ApiError> {
  return useQuery<AppSetting[], ApiError>({ queryKey: SETTINGS_KEY, queryFn: listSettings });
}

/** Salvează o setare; lista se reîncarcă după salvare. */
export function useSaveSetting(): UseMutationResult<
  AppSetting,
  ApiError,
  { key: SettingKey; value: number | number[] }
> {
  const queryClient = useQueryClient();
  return useMutation<AppSetting, ApiError, { key: SettingKey; value: number | number[] }>({
    mutationFn: ({ key, value }) => updateSetting(key, value),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SETTINGS_KEY }),
  });
}
