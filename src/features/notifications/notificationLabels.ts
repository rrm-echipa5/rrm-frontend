import type { NotificationItem, Role } from '../../api/types';
import { canReserve } from '../users/permissions';

/** Eticheta și culoarea tipurilor de notificări (`NotificationType` din backend). */
const TYPE_BADGES: Record<string, { label: string; color: string }> = {
  APPROVAL_REQUIRED: { label: 'Aprobare necesară', color: 'violet' },
  RESERVATION_CONFIRMED: { label: 'Rezervare confirmată', color: 'teal' },
  RESERVATION_REJECTED: { label: 'Cerere respinsă', color: 'red' },
  RESERVATION_CANCELLED: { label: 'Rezervare anulată', color: 'gray' },
  RESERVATION_CANCELLED_MAINTENANCE: { label: 'Anulată de mentenanță', color: 'orange' },
  RESERVATION_AUTO_CANCELLED: { label: 'Anulată automat', color: 'orange' },
  RESERVATION_REMINDER: { label: 'Reminder rezervare', color: 'blue' },
  BUDGET_EXCEEDED: { label: 'Buget depășit', color: 'red' },
  MAINTENANCE_UPDATED: { label: 'Mentenanță actualizată', color: 'orange' },
  CERTIFICATION_GRANTED: { label: 'Certificare acordată', color: 'teal' },
  CERTIFICATION_REVOKED: { label: 'Certificare retrasă', color: 'red' },
};

/** Eticheta și culoarea badge-ului pentru tipul notificării. */
export function notificationTypeBadge(type: string): { label: string; color: string } {
  return TYPE_BADGES[type] ?? { label: type, color: 'gray' };
}

/** Ținta navigării pentru o notificare, în funcție de legăturile ei și rolul utilizatorului. */
export function notificationTarget(
  item: NotificationItem,
  role: Role | null = null,
): { to: string; label: string } | null {
  if (item.type === 'APPROVAL_REQUIRED' && item.reservationId !== null) {
    return { to: `/approvals/${String(item.reservationId)}`, label: 'Deschide cererea' };
  }
  if (item.reservationId !== null && canReserve(role)) {
    return { to: '/reservations', label: 'Vezi rezervările' };
  }
  if (item.maintenanceId !== null) {
    return { to: '/catalog', label: 'Vezi catalogul' };
  }
  return null;
}
