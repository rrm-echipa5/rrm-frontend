// Formatarea valorilor din API pentru interfață, în limba română și în fusul orar al utilizatorului.

const DATE_FORMAT = new Intl.DateTimeFormat('ro-RO', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('ro-RO', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

const DATE_TIME_YEAR_FORMAT = new Intl.DateTimeFormat('ro-RO', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Dacă data e în anul curent. Anul se scrie doar pentru celelalte date, ca o rezervare din
 * ianuarie anul viitor să nu pară una din ianuarie trecut (KAN-252).
 */
export function isCurrentYear(date: Date): boolean {
  return date.getFullYear() === new Date().getFullYear();
}

/** O durată în minute, ca în prototip: „30 min”, „4 h”, „1 h 30 min”. */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest} min`;
  }
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** O dată calendaristică (`2027-10-31` sau ISO 8601), de forma „31 octombrie 2027”. */
export function formatDate(value: string): string {
  // O dată fără oră se citește ca zi locală, nu ca miezul nopții în UTC.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return DATE_FORMAT.format(date);
}

/** Un moment ISO 8601, de forma „20 noiembrie, 08:00” (în alt an: „20 noiembrie 2027, 08:00”). */
export function formatDateTime(value: string): string {
  const date = new Date(value);
  const format = isCurrentYear(date) ? DATE_TIME_FORMAT : DATE_TIME_YEAR_FORMAT;
  return format.format(date).replace(' la ', ', ');
}

const WEEKDAY_TIME_FORMAT = new Intl.DateTimeFormat('ro-RO', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

const WEEKDAY_TIME_YEAR_FORMAT = new Intl.DateTimeFormat('ro-RO', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const SHORT_DATE_FORMAT = new Intl.DateTimeFormat('ro-RO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const TIME_FORMAT = new Intl.DateTimeFormat('ro-RO', { hour: '2-digit', minute: '2-digit' });

/**
 * Un moment cu ziua săptămânii, de forma „joi, 12 noiembrie, 14:00”; în alt an decât cel
 * curent, cu anul: „luni, 11 ianuarie 2027, 10:00”.
 */
export function formatWeekdayTime(value: string): string {
  const date = new Date(value);
  const format = isCurrentYear(date) ? WEEKDAY_TIME_FORMAT : WEEKDAY_TIME_YEAR_FORMAT;
  return format.format(date).replace(' la ', ', ');
}

/**
 * Un interval de zile, ca în calendarul din wireframe: „9 – 13 nov. 2026”. Separatorul din
 * `formatRange` depinde de datele ICU: „9–13 nov. 2026” fără spații în aceeași lună, cu spații
 * înguste (U+2009) între luni diferite, iar unele versiuni pot pune `-`. Îl aducem la „ – ”.
 */
export function formatDayRange(start: string, end: string): string {
  const range = SHORT_DATE_FORMAT.formatRange(new Date(start), new Date(end));
  return range.replace(/\s*[–-]\s*/u, ' – ').replace(/\s+/gu, ' ');
}

/**
 * Un interval orar, de forma „joi, 12 noiembrie, 10:00 – 12:00”; dacă se termină în altă zi,
 * „joi, 12 noiembrie, 22:00 – vineri, 13 noiembrie, 02:00”.
 */
export function formatTimeRange(start: string, end: string): string {
  const sameDay = new Date(start).toDateString() === new Date(end).toDateString();
  const endText = sameDay ? TIME_FORMAT.format(new Date(end)) : formatWeekdayTime(end);
  return `${formatWeekdayTime(start)} – ${endText}`;
}

/** Mărimea unui fișier, de forma „2,4 MB”. */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toLocaleString('ro-RO', { maximumFractionDigits: 1 })} MB`;
}
