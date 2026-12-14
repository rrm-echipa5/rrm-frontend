import { canCancel } from './reservationLabels';

const start = '2026-11-12T10:00:00+02:00';

describe('canCancel (KAN-249)', () => {
  it('permite anularea înainte de începutul intervalului', () => {
    expect(canCancel({ status: 'CONFIRMED', start }, new Date('2026-11-12T09:59:00+02:00'))).toBe(
      true,
    );
  });

  it('nu mai permite anularea de la începutul intervalului', () => {
    expect(canCancel({ status: 'CONFIRMED', start }, new Date(start))).toBe(false);
    expect(canCancel({ status: 'PENDING', start }, new Date('2026-11-12T11:00:00+02:00'))).toBe(
      false,
    );
  });

  it('nu permite anularea dintr-un status final', () => {
    expect(canCancel({ status: 'COMPLETED', start }, new Date('2026-11-01T10:00:00+02:00'))).toBe(
      false,
    );
  });
});
