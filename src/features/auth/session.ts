// Sesiunea utilizatorului (KAN-68): token-urile primite la autentificare.
//
// Token-urile stau în `sessionStorage`, deci se șterg la închiderea browserului (cerința
// „Autentificare cu token”). În `localStorage` rămân doar e-mailul (cu „Ține minte e-mailul”) și
// token-ul dispozitivului memorat după verificarea în 2 pași, care scutește de cod 5 zile.

import { useSyncExternalStore } from 'react';

import type { AuthTokens } from '../../api/types';

const SESSION_KEY = 'rrm.session';
const EMAIL_KEY = 'rrm.rememberedEmail';
const DEVICE_KEY = 'rrm.deviceTokens';

/** Token-urile sesiunii curente. */
export interface Session {
  accessToken: string;
  refreshToken: string;
}

/** De ce s-a închis ultima sesiune: utilizatorul a ieșit sau sesiunea a expirat. */
export type SessionEndReason = 'logout' | 'expired';

const listeners = new Set<() => void>();
let cached: Session | null | undefined;
let lastEndReason: SessionEndReason | null = null;

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

function readSession(): Session | null {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (raw === null) {
    return null;
  }
  try {
    const value = JSON.parse(raw) as Partial<Session>;
    if (typeof value.accessToken === 'string' && typeof value.refreshToken === 'string') {
      return { accessToken: value.accessToken, refreshToken: value.refreshToken };
    }
  } catch {
    // Un text stricat în sessionStorage înseamnă că nu există o sesiune validă.
  }
  return null;
}

/** Sesiunea curentă, sau `null` dacă utilizatorul nu este autentificat. */
export function getSession(): Session | null {
  if (cached === undefined) {
    cached = readSession();
  }
  return cached;
}

/** Salvează token-urile primite la login, la verificarea în 2 pași sau la reînnoire. */
export function saveSession(tokens: AuthTokens): void {
  const session = { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  cached = session;
  lastEndReason = null;
  notify();
}

/** Șterge token-urile; `reason` spune paginii de autentificare ce mesaj să arate. */
export function clearSession(reason: SessionEndReason): void {
  sessionStorage.removeItem(SESSION_KEY);
  cached = null;
  lastEndReason = reason;
  notify();
}

/** Motivul pentru care s-a închis ultima sesiune, dacă s-a închis în această filă. */
export function sessionEndReason(): SessionEndReason | null {
  return lastEndReason;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Sesiunea curentă, într-o componentă React; componenta se actualizează la login și logout. */
export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, getSession, () => null);
}

/** E-mailul păstrat cu „Ține minte e-mailul”, sau un text gol. */
export function rememberedEmail(): string {
  return localStorage.getItem(EMAIL_KEY) ?? '';
}

/** Păstrează sau uită e-mailul pentru următoarea autentificare. */
export function rememberEmail(email: string | null): void {
  if (email === null) {
    localStorage.removeItem(EMAIL_KEY);
  } else {
    localStorage.setItem(EMAIL_KEY, email);
  }
}

function deviceTokens(): Record<string, string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(DEVICE_KEY) ?? '{}');
    return typeof value === 'object' && value !== null ? (value as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/** Token-ul dispozitivului memorat pentru acest e-mail, dacă există. */
export function deviceTokenFor(email: string): string | undefined {
  return deviceTokens()[email.trim().toLowerCase()];
}

/** Memorează dispozitivul pentru e-mailul dat (după verificarea în 2 pași cu bifa activă). */
export function saveDeviceToken(email: string, token: string): void {
  const tokens = { ...deviceTokens(), [email.trim().toLowerCase()]: token };
  localStorage.setItem(DEVICE_KEY, JSON.stringify(tokens));
}

/** Uită toate datele sesiunii din memoria modulului; doar pentru teste. */
export function resetSessionForTests(): void {
  cached = undefined;
  lastEndReason = null;
  notify();
}
