import type { UserRef } from '../api/types';
import {
  SEED_LOADED_AT,
  SEED_RESOURCES,
  SEED_USERS,
  type SeedResource,
  type SeedUser,
} from './seedData';
import { SEED_NOTIFICATIONS, type SeedNotification } from './seedNotifications';
import {
  SEED_APPROVALS,
  SEED_RESERVATIONS,
  type SeedApproval,
  type SeedReservation,
} from './seedReservations';

let requestUserId: number | null = null;

/** Utilizatorul din token-ul cererii curente (`null` = cerere fără token); vezi `authMocks.ts`. */
export function setRequestUser(userId: number | null): void {
  requestUserId = userId;
}

/**
 * Utilizatorul în numele căruia răspunde mock-ul: cel din token-ul cererii (după autentificare,
 * KAN-68). Cererile fără token, din testele componentelor, folosesc `VITE_MOCK_USER_ID`: implicit
 * Mihai Ionescu (4, `RESOURCE_ADMIN`); cu `VITE_MOCK_USER_ID=3`, Ana Popescu (student).
 */
export function currentUser(): SeedUser {
  const id = requestUserId ?? Number(import.meta.env.VITE_MOCK_USER_ID ?? 4);
  const user = findUser(id);
  if (user === undefined) {
    throw new Error(`VITE_MOCK_USER_ID=${String(id)} nu există în datele de test (1-7).`);
  }
  return user;
}

/** Utilizatorul cu id-ul dat din datele de test, sau `undefined`. */
export function findUser(userId: number): SeedUser | undefined {
  return SEED_USERS.find((candidate) => candidate.id === userId);
}

/** Referința la un utilizator (`UserRef`), fără rol. */
export function userRef(userId: number): UserRef {
  const user = findUser(userId);
  if (user === undefined) {
    throw new Error(`Utilizatorul ${String(userId)} lipsește din datele de test.`);
  }
  return { id: user.id, name: user.name, email: user.email ?? null };
}

/** Momentele de creare și modificare ale resurselor adăugate sau modificate în mock. */
export interface ResourceTimestamps {
  createdAt: string;
  updatedAt: string;
}

let resources: SeedResource[] = [];
let timestamps = new Map<number, ResourceTimestamps>();
let reservations: SeedReservation[] = [];
let approvals: SeedApproval[] = [];
let notificationsList: SeedNotification[] = [];

/** Readuce resursele, rezervările, aprobările și notificările la datele de test (la pornire și între teste). */
export function resetMockDb(): void {
  requestUserId = null;
  resources = structuredClone(SEED_RESOURCES);
  timestamps = new Map();
  reservations = structuredClone(SEED_RESERVATIONS);
  approvals = structuredClone(SEED_APPROVALS);
  notificationsList = structuredClone(SEED_NOTIFICATIONS);
}

resetMockDb();

/** Resursele din catalog (cele scoase din catalog nu mai apar). */
export function allResources(): readonly SeedResource[] {
  return resources;
}

/** Resursa cu id-ul dat, dacă e în catalog. */
export function findResource(resourceId: number): SeedResource | undefined {
  return resources.find((candidate) => candidate.id === resourceId);
}

/** Adaugă o resursă cu id-ul următor, ca secvența din baza de date. */
export function insertResource(build: (id: number) => SeedResource, now: string): SeedResource {
  const id = Math.max(0, ...resources.map((candidate) => candidate.id)) + 1;
  const created = build(id);
  resources = [...resources, created];
  timestamps.set(id, { createdAt: now, updatedAt: now });
  return created;
}

/**
 * Înlocuiește datele unei resurse existente. O resursă din datele de test nu are încă momentul
 * creării în `timestamps`, deci la prima modificare păstrează `SEED_LOADED_AT`.
 */
export function replaceResource(resource: SeedResource, now: string): void {
  resources = resources.map((candidate) => (candidate.id === resource.id ? resource : candidate));
  const createdAt = timestamps.get(resource.id)?.createdAt;
  timestamps.set(resource.id, { createdAt: createdAt ?? SEED_LOADED_AT, updatedAt: now });
}

/** Scoate resursa din catalog (ștergerea logică din backend). */
export function removeResource(resourceId: number): void {
  resources = resources.filter((candidate) => candidate.id !== resourceId);
}

/** Momentele de creare și modificare, dacă resursa a fost adăugată sau modificată în mock. */
export function resourceTimestamps(resourceId: number): Partial<ResourceTimestamps> {
  return timestamps.get(resourceId) ?? {};
}

/** Toate rezervările, cu modificările făcute în mock (anulări, cereri noi). */
export function allReservations(): readonly SeedReservation[] {
  return reservations;
}

/** Rezervarea cu id-ul dat, dacă există. */
export function findReservation(reservationId: number): SeedReservation | undefined {
  return reservations.find((candidate) => candidate.id === reservationId);
}

/** Înlocuiește o rezervare existentă (de exemplu, la anulare). */
export function replaceReservation(reservation: SeedReservation): void {
  reservations = reservations.map((candidate) =>
    candidate.id === reservation.id ? reservation : candidate,
  );
}

/** Adaugă o rezervare cu id-ul următor, ca secvența din baza de date. */
export function insertReservation(build: (id: number) => SeedReservation): SeedReservation {
  const id = Math.max(0, ...reservations.map((candidate) => candidate.id)) + 1;
  const created = build(id);
  reservations = [...reservations, created];
  return created;
}

/** Toate notificările in-app din mock. */
export function allNotifications(): readonly SeedNotification[] {
  return notificationsList;
}

/** Actualizează lista de notificări in-app din mock. */
export function setNotifications(next: SeedNotification[]): void {
  notificationsList = next;
}

/** Toate deciziile de aprobare/respingere (inclusiv cele luate în sesiunea curentă). */
export function allApprovals(): readonly SeedApproval[] {
  return approvals;
}

/** Adaugă o decizie de aprobare/respingere cu id-ul următor. */
export function insertApproval(build: (id: number) => SeedApproval): SeedApproval {
  const id = Math.max(0, ...approvals.map((candidate) => candidate.id)) + 1;
  const created = build(id);
  approvals = [...approvals, created];
  return created;
}
