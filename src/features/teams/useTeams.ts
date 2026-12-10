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
  ProjectBudget,
  ProjectWriteRequest,
  Role,
  TeamDetail,
  TeamMember,
  TeamSummaryPage,
  TeamWriteRequest,
  UserAccountPage,
} from '../../api/types';
import {
  addTeamMember,
  createProject,
  createTeam,
  getTeam,
  listTeams,
  removeTeamMember,
  searchUsers,
  updateProject,
} from './teamsApi';

const TEAMS_KEY = ['teams'] as const;

/** O pagină din lista echipelor; pagina anterioară rămâne afișată cât se încarcă următoarea. */
export function useTeamList(
  page: number,
  size: number,
  enabled = true,
): UseQueryResult<TeamSummaryPage, ApiError> {
  return useQuery<TeamSummaryPage, ApiError>({
    queryKey: [...TEAMS_KEY, 'list', page, size],
    queryFn: () => listTeams(page, size),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Echipa cu membrii și proiectele ei. */
export function useTeam(teamId: number): UseQueryResult<TeamDetail, ApiError> {
  return useQuery<TeamDetail, ApiError>({
    queryKey: [...TEAMS_KEY, 'detail', teamId],
    queryFn: () => getTeam(teamId),
  });
}

/** Conturile active care se potrivesc textului; nu se cere nimic sub 2 caractere. */
export function useUserSearch(
  q: string,
  roles: readonly Role[],
): UseQueryResult<UserAccountPage, ApiError> {
  const text = q.trim();
  return useQuery<UserAccountPage, ApiError>({
    queryKey: ['users', 'search', text, roles],
    queryFn: () => searchUsers(text, roles),
    enabled: text.length >= 2,
    placeholderData: keepPreviousData,
  });
}

/** După orice modificare, lista și echipa se reîncarcă, ca bugetele și numărătorile să fie la zi. */
function useInvalidateTeams(): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: TEAMS_KEY });
}

/** Creează o echipă (`POST /teams`). */
export function useCreateTeam(): UseMutationResult<TeamDetail, ApiError, TeamWriteRequest> {
  const invalidate = useInvalidateTeams();
  return useMutation<TeamDetail, ApiError, TeamWriteRequest>({
    mutationFn: createTeam,
    onSuccess: invalidate,
  });
}

/** Adaugă un membru în echipă. */
export function useAddTeamMember(teamId: number): UseMutationResult<TeamMember, ApiError, number> {
  const invalidate = useInvalidateTeams();
  return useMutation<TeamMember, ApiError, number>({
    mutationFn: (userId) => addTeamMember(teamId, userId),
    onSuccess: invalidate,
  });
}

/** Scoate un membru din echipă. */
export function useRemoveTeamMember(
  teamId: number,
): UseMutationResult<undefined, ApiError, number> {
  const invalidate = useInvalidateTeams();
  return useMutation<undefined, ApiError, number>({
    mutationFn: (userId) => removeTeamMember(teamId, userId),
    onSuccess: invalidate,
  });
}

/** Adaugă un proiect (`projectId` `null`) sau îl modifică. */
export function useSaveProject(
  teamId: number,
  projectId: number | null,
): UseMutationResult<ProjectBudget, ApiError, ProjectWriteRequest> {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTeams();
  return useMutation<ProjectBudget, ApiError, ProjectWriteRequest>({
    mutationFn: (body) =>
      projectId === null ? createProject(teamId, body) : updateProject(projectId, body),
    onSuccess: async () => {
      // Și formularul cererii de rezervare afișează bugetele proiectelor (`['projects', 'me']`).
      await Promise.all([invalidate(), queryClient.invalidateQueries({ queryKey: ['projects'] })]);
    },
  });
}
