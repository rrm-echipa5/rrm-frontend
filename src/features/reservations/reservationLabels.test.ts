import { checkInWindow } from './reservationLabels';

const reservation = {
  start: '2026-11-13T09:00:00+02:00',
  end: '2026-11-13T11:00:00+02:00',
  checkInDeadline: '2026-11-13T09:15:00+02:00',
};

describe('checkInWindow (KAN-253)', () => {
  it.each([
    ['2026-11-13T08:59:00+02:00', 'NOT_YET'],
    ['2026-11-13T09:00:00+02:00', 'OPEN'],
    ['2026-11-13T09:15:00+02:00', 'OPEN'],
    ['2026-11-13T09:16:00+02:00', 'CLOSED'],
  ])('la %s, cu termenul de check-in: %s', (now, expected) => {
    expect(checkInWindow(reservation, new Date(now))).toBe(expected);
  });

  it('fără termen (lista rezervărilor), se închide la sfârșitul rezervării', () => {
    const { start, end } = reservation;
    expect(checkInWindow({ start, end }, new Date('2026-11-13T10:59:00+02:00'))).toBe('OPEN');
    expect(checkInWindow({ start, end }, new Date('2026-11-13T11:01:00+02:00'))).toBe('CLOSED');
  });
});
