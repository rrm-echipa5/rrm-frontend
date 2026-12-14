import type { ApprovalStage, BlockingCode } from '../../api/types';

/** Eticheta și culoarea etapei de aprobare în listă și în panoul de decizie. */
export const STAGE_BADGES: Record<ApprovalStage, { label: string; color: string }> = {
  COORDINATOR: { label: 'Coordonator', color: 'blue' },
  RESOURCE_ADMIN: { label: 'Aviz administrator', color: 'violet' },
};

/** Mesajele clare pentru codurile 422 care blochează aprobarea. */
export const BLOCKING_CODE_LABELS: Record<BlockingCode, string> = {
  RESOURCE_NOT_ACTIVE: 'Resursa nu este activă; cererea poate fi doar respinsă.',
  CERTIFICATION_MISSING:
    'Solicitantul nu are certificarea cerută de resursă, valabilă până la finalul rezervării.',
  NOT_PROJECT_MEMBER: 'Solicitantul nu mai este membru al echipei proiectului.',
  BUDGET_EXCEEDED: 'Bugetul de ore al proiectului nu mai acoperă durata cererii.',
};

/** Formatează orele ca „2 h” sau „1,5 h”. */
export function formatHours(hours: number): string {
  return `${hours.toLocaleString('ro-RO', { maximumFractionDigits: 2 })} h`;
}
