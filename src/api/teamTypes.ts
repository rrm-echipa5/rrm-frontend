// Tipurile pentru echipe, proiecte și căutarea utilizatorilor, cu numele schemelor din
// `rrm-api.yaml` (KAN-109, KAN-110). Se importă tot din `types.ts`, care le reexportă.

import type { PageMeta, ProjectBudget, Role, TeamRef, UserRef } from './types';

/** O echipă în listă (`TeamSummary`, `GET /teams`). */
export interface TeamSummary {
  id: number;
  name: string;
  coordinator: UserRef;
  membersCount: number;
  projectsCount: number;
}

/** O pagină de echipe (`TeamSummaryPage`). */
export interface TeamSummaryPage {
  content: TeamSummary[];
  page: PageMeta;
}

/** Un membru al echipei (`TeamMember`). */
export interface TeamMember {
  user: UserRef;
  role: Role;
  /** `true` pentru coordonatorul echipei, care nu poate fi scos. */
  coordinator: boolean;
  joinedAt: string;
}

/** Echipa, cu membrii și proiectele active (`TeamDetail`, `GET /teams/{teamId}`). */
export interface TeamDetail {
  id: number;
  name: string;
  coordinator: UserRef;
  members: TeamMember[];
  projects: ProjectBudget[];
  createdAt: string;
}

/** `POST /teams`: `coordinatorId` îl alege doar `SYSTEM_ADMIN` (`TeamWriteRequest`). */
export interface TeamWriteRequest {
  name: string;
  coordinatorId?: number;
}

/** `POST` și `PUT` pentru proiecte (`ProjectWriteRequest`). */
export interface ProjectWriteRequest {
  title: string;
  budgetHours: number;
}

/** Un cont găsit la căutarea utilizatorilor (`UserAccount`, `GET /users`). */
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
