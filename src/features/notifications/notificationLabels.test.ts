import type { NotificationItem } from '../../api/types';
import { notificationTarget, notificationTypeBadge } from './notificationLabels';

function makeItem(overrides: Partial<NotificationItem> = {}): NotificationItem {
  return {
    id: 1,
    type: 'RESERVATION_CONFIRMED',
    title: 'Titlu',
    body: 'Mesaj',
    reservationId: 100,
    maintenanceId: null,
    createdAt: '2026-11-10T10:00:00+02:00',
    readAt: null,
    ...overrides,
  };
}

describe('notificationLabels', () => {
  it('oferă eticheta corectă pentru MAINTENANCE_UPDATED și toate tipurile backend', () => {
    expect(notificationTypeBadge('MAINTENANCE_UPDATED')).toEqual({
      label: 'Mentenanță actualizată',
      color: 'orange',
    });
    expect(notificationTypeBadge('APPROVAL_REQUIRED').label).toBe('Aprobare necesară');
    expect(notificationTypeBadge('BUDGET_EXCEEDED').label).toBe('Buget depășit');
  });

  it('nu trimite un RESOURCE_ADMIN la /reservations pentru notificări care nu sunt APPROVAL_REQUIRED', () => {
    const cancelledOnly = makeItem({ type: 'RESERVATION_CANCELLED', reservationId: 1044 });
    expect(notificationTarget(cancelledOnly, 'RESOURCE_ADMIN')).toBeNull();
    expect(notificationTarget(cancelledOnly, 'STUDENT')).toEqual({
      to: '/reservations',
      label: 'Vezi rezervările',
    });

    const maintenanceCancelled = makeItem({
      type: 'RESERVATION_CANCELLED_MAINTENANCE',
      reservationId: 1044,
      maintenanceId: 31,
    });
    expect(notificationTarget(maintenanceCancelled, 'RESOURCE_ADMIN')).toEqual({
      to: '/catalog',
      label: 'Vezi catalogul',
    });

    const approvalRequired = makeItem({ type: 'APPROVAL_REQUIRED', reservationId: 1042 });
    expect(notificationTarget(approvalRequired, 'RESOURCE_ADMIN')).toEqual({
      to: '/approvals/1042',
      label: 'Deschide cererea',
    });
  });
});
