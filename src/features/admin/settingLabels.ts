import type { SettingKey } from '../../api/types';

/** Cum se afișează o setare globală: denumirea, explicația și unitatea valorii. */
export interface SettingLabel {
  label: string;
  description: string;
  unit: string;
}

/** Setările din `app_settings`, în ordinea din ecran. */
export const SETTING_LABELS: Record<SettingKey, SettingLabel> = {
  'reminders.hoursBefore': {
    label: 'Remindere înainte de rezervare',
    description: 'Cu câte ore înainte de început primește utilizatorul fiecare reminder.',
    unit: 'ore',
  },
  'auth.trustedDeviceDays': {
    label: 'Dispozitiv de încredere',
    description: 'Câte zile nu se mai cere codul de verificare pe un dispozitiv marcat.',
    unit: 'zile',
  },
  'auth.accessTokenMinutes': {
    label: 'Valabilitatea token-ului de acces',
    description: 'După câte minute token-ul de acces expiră și se reînnoiește.',
    unit: 'minute',
  },
  'calendar.maxRangeDays': {
    label: 'Intervalul maxim al calendarului',
    description: 'Câte zile poate cuprinde cel mult o cerere de calendar.',
    unit: 'zile',
  },
  'notifications.emailRetryMinutes': {
    label: 'Reîncercări pentru e-mailuri',
    description: 'După câte minute se retrimite un e-mail care nu a plecat, pe rând.',
    unit: 'minute',
  },
  'reservations.maxAdvanceDays': {
    label: 'Rezervări în avans',
    description: 'Cu câte zile înainte se poate cere cel mult o rezervare.',
    unit: 'zile',
  },
};

/** Textul unei valori-listă, de exemplu `24, 1`. */
export function formatList(value: number[]): string {
  return value.join(', ');
}

/**
 * Citește o listă de numere întregi pozitive scrisă cu virgule (`24, 1`), sau `null` dacă textul
 * nu e o astfel de listă.
 */
export function parseList(text: string): number[] | null {
  const parts = text.split(',').map((part) => part.trim());
  if (parts.length === 0 || parts.some((part) => !/^[1-9][0-9]*$/.test(part))) {
    return null;
  }
  return parts.map(Number);
}
