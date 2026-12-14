// Formatarea cifrelor din rapoarte, în limba română (virgula zecimală).

const HOURS_FORMAT = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 1 });
const RATE_FORMAT = new Intl.NumberFormat('ro-RO', {
  style: 'percent',
  maximumFractionDigits: 1,
});

/** Ore cu cel mult o zecimală: „12,5 h”. */
export function formatHours(hours: number): string {
  return `${HOURS_FORMAT.format(hours)} h`;
}

/** O rată din backend (fracție între 0 și 1) ca procent: 0,4532 → „45,3%”. */
export function formatRate(rate: number): string {
  return RATE_FORMAT.format(rate);
}

/** Procentul consumat din bugetul de ore, între 0 și 100, pentru bara bugetului. */
export function budgetPercent(usedHours: number, budgetHours: number): number {
  if (budgetHours <= 0) {
    return usedHours > 0 ? 100 : 0;
  }
  return Math.min(100, (usedHours / budgetHours) * 100);
}

/** Culoarea barei: verde sub 75%, portocaliu până la 100%, roșu peste buget. */
export function budgetColor(usedHours: number, budgetHours: number): string {
  if (usedHours > budgetHours) {
    return 'red';
  }
  return usedHours >= budgetHours * 0.75 ? 'orange' : 'teal';
}
