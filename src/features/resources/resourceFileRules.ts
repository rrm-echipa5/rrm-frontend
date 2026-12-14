import type { ResourceFileType } from '../../api/types';

/** Dimensiunea maximă a unui fișier, aceeași ca în backend (KAN-89). */
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

/** Tipurile acceptate pentru fiecare fel de fișier, ca în `rrm-api.yaml`. */
export const ACCEPTED_TYPES: Record<ResourceFileType, string[]> = {
  MANUAL: ['application/pdf'],
  PHOTO: ['image/jpeg', 'image/png', 'image/webp'],
};

/** Denumirea tipurilor în interfață. */
export const FILE_TYPE_LABELS: Record<ResourceFileType, string> = {
  MANUAL: 'Manual PDF',
  PHOTO: 'Poză',
};

const ACCEPTED_DESCRIPTION: Record<ResourceFileType, string> = {
  MANUAL: 'PDF',
  PHOTO: 'JPEG, PNG sau WebP',
};

/**
 * Verifică fișierul înainte de încărcare, ca utilizatorul să afle imediat ce e greșit. Serverul
 * verifică oricum conținutul (semnătura formatului), nu doar tipul declarat de browser.
 *
 * @returns Mesajul de eroare sau `null` dacă fișierul poate fi trimis.
 */
export function fileError(file: File | null, type: ResourceFileType): string | null {
  if (file === null) {
    return 'Alege un fișier.';
  }
  if (file.size === 0) {
    return 'Fișierul este gol.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'Fișierul poate avea cel mult 20 MB.';
  }
  if (!ACCEPTED_TYPES[type].includes(file.type)) {
    return `Pentru ${FILE_TYPE_LABELS[type].toLowerCase()} sunt acceptate doar fișiere ${ACCEPTED_DESCRIPTION[type]}.`;
  }
  return null;
}
