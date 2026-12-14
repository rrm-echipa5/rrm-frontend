import type { ApprovalStage, ReservationStatus, ReservationSummary } from '../../api/types';

/**
 * Textul și culoarea insignei pentru fiecare status, ca în prototip. Pentru solicitant, ambele etape
 * de aprobare apar ca „În așteptare” (diagrama de stări 7.1); etapa se vede în istoricul cererii.
 */
export const RESERVATION_STATUS_BADGES: Record<
  ReservationStatus,
  { label: string; color: string }
> = {
  PENDING: { label: 'În așteptare', color: 'yellow' },
  PENDING_ADMIN: { label: 'În așteptare', color: 'yellow' },
  CONFIRMED: { label: 'Confirmată', color: 'green' },
  IN_PROGRESS: { label: 'În desfășurare', color: 'blue' },
  COMPLETED: { label: 'Finalizată', color: 'gray' },
  REJECTED: { label: 'Respinsă', color: 'red' },
  CANCELLED: { label: 'Anulată', color: 'red' },
  AUTO_CANCELLED: { label: 'Anulată automat', color: 'red' },
};

/** Statusurile din care se poate anula (extensia „Anulare rezervare”). */
export const CANCELLABLE_STATUSES: readonly ReservationStatus[] = [
  'PENDING',
  'PENDING_ADMIN',
  'CONFIRMED',
];

/**
 * Dacă rezervarea se mai poate anula: are un status din care se anulează și intervalul ei nu a
 * început încă. Serverul refuză anularea după început (KAN-249), deci butonul nu mai apare.
 */
export function canCancel(
  reservation: Pick<ReservationSummary, 'status' | 'start'>,
  now: Date = new Date(),
): boolean {
  return CANCELLABLE_STATUSES.includes(reservation.status) && now < new Date(reservation.start);
}

/** Momentul check-in-ului unei rezervări confirmate: încă nu, acum sau a trecut termenul. */
export type CheckInWindow = 'NOT_YET' | 'OPEN' | 'CLOSED';

/**
 * Check-in-ul se face de la începutul rezervării până la termenul din regulile resursei, ca pe
 * server (KAN-253). Butonul apare doar în acest interval, ca să nu ducă la o eroare sigură.
 * Lista „Rezervările mele” nu primește termenul: acolo intervalul se închide la sfârșitul
 * rezervării (după termen, jobul serverului o anulează oricum, ca neprezentare).
 */
export function checkInWindow(
  reservation: Pick<ReservationSummary, 'start' | 'end'> & { checkInDeadline?: string },
  now: Date = new Date(),
): CheckInWindow {
  if (now < new Date(reservation.start)) {
    return 'NOT_YET';
  }
  const closes = new Date(reservation.checkInDeadline ?? reservation.end);
  return now <= closes ? 'OPEN' : 'CLOSED';
}

/** Filtrele listei, ca în prototip: toate, cele active și istoricul. */
export type ReservationTab = 'all' | 'active' | 'history';

/** Filtrele listei, cu statusurile trimise la API (`status`, repetat). */
export const RESERVATION_TABS: {
  value: ReservationTab;
  label: string;
  statuses?: readonly ReservationStatus[];
}[] = [
  { value: 'all', label: 'Toate' },
  {
    value: 'active',
    label: 'Active',
    statuses: ['PENDING', 'PENDING_ADMIN', 'CONFIRMED', 'IN_PROGRESS'],
  },
  {
    value: 'history',
    label: 'Istoric',
    statuses: ['COMPLETED', 'REJECTED', 'CANCELLED', 'AUTO_CANCELLED'],
  },
];

/** Cine decide în fiecare etapă de aprobare. */
export const APPROVAL_STAGE_LABELS: Record<ApprovalStage, string> = {
  COORDINATOR: 'coordonatorul echipei',
  RESOURCE_ADMIN: 'administratorul resursei',
};
