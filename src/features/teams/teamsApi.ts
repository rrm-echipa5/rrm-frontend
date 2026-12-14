import { apiRequest } from '../../api/client';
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

/** `GET /api/teams`: `SYSTEM_ADMIN` vede toate echipele, un cercetător doar pe ale lui. */
export function listTeams(page: number, size: number, q = ''): Promise<TeamSummaryPage> {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  if (q.trim() !== '') {
    query.set('q', q.trim());
  }
  return apiRequest<TeamSummaryPage>(`/teams?${query.toString()}`);
}

/** `GET /api/teams/{teamId}`: echipa, cu membrii și proiectele active. */
export function getTeam(teamId: number): Promise<TeamDetail> {
  return apiRequest<TeamDetail>(`/teams/${String(teamId)}`);
}

/** `POST /api/teams`: echipa nouă; coordonatorul devine automat membru. */
export function createTeam(body: TeamWriteRequest): Promise<TeamDetail> {
  return apiRequest<TeamDetail>('/teams', { method: 'POST', body: JSON.stringify(body) });
}

/** `POST /api/teams/{teamId}/members`: adaugă un student sau un cercetător activ. */
export function addTeamMember(teamId: number, userId: number): Promise<TeamMember> {
  return apiRequest<TeamMember>(`/teams/${String(teamId)}/members`, {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

/** `DELETE /api/teams/{teamId}/members/{userId}`: coordonatorul nu poate fi scos. */
export function removeTeamMember(teamId: number, userId: number): Promise<undefined> {
  return apiRequest<undefined>(`/teams/${String(teamId)}/members/${String(userId)}`, {
    method: 'DELETE',
  });
}

/** `POST /api/teams/{teamId}/projects`: proiect nou, cu bugetul de ore. */
export function createProject(teamId: number, body: ProjectWriteRequest): Promise<ProjectBudget> {
  return apiRequest<ProjectBudget>(`/teams/${String(teamId)}/projects`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** `PUT /api/projects/{projectId}`: titlul sau bugetul; nu poate scădea sub orele consumate. */
export function updateProject(
  projectId: number,
  body: ProjectWriteRequest,
): Promise<ProjectBudget> {
  return apiRequest<ProjectBudget>(`/projects/${String(projectId)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

/**
 * `GET /api/users`: căutarea conturilor active după nume sau e-mail, cu rolurile date. Cercetătorii
 * pot căuta (fără starea 2FA); `SYSTEM_ADMIN` vede toate conturile.
 */
export function searchUsers(q: string, roles: readonly Role[]): Promise<UserAccountPage> {
  const query = new URLSearchParams({ q: q.trim(), active: 'true', size: '10' });
  for (const role of roles) {
    query.append('role', role);
  }
  return apiRequest<UserAccountPage>(`/users?${query.toString()}`);
}
