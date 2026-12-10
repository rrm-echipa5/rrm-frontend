import type { ReservationSummary } from '../../api/types';

/**
 * Check-in-ul se face de la începutul rezervării până la termenul ei (KAN-79). Rezumatul conține
 * doar rezervările confirmate care nu s-au terminat; una care a început și n-a fost anulată automat
 * e deci în fereastra de check-in. Momentul de referință e cel al serverului (`generatedAt`).
 */
export function isCheckInTime(reservation: ReservationSummary, now: string): boolean {
  const moment = new Date(now).getTime();
  return (
    new Date(reservation.start).getTime() <= moment && moment < new Date(reservation.end).getTime()
  );
}
