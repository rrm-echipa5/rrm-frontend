import dayjs from 'dayjs';

import type {
  AffectedReservation,
  InProgressHandling,
  MaintenanceBlock,
  MaintenanceRequest,
  WorkType,
} from '../../api/types';

/** Valorile ecranului de blocare; datele sunt în formatul `DateTimePicker` (ora locală). */
export interface MaintenanceFormValues {
  workType: WorkType;
  start: string | null;
  end: string | null;
  /** Durată nedeterminată: resursa rămâne defectă până la reactivare. */
  indefinite: boolean;
  reason: string;
  inProgressHandling: InProgressHandling | null;
  notifyByEmail: boolean;
}

/** Erorile formularului, pe câmpuri. */
export type MaintenanceFormErrors = Partial<Record<'start' | 'end' | 'reason', string>>;

export const EMPTY_FORM: MaintenanceFormValues = {
  workType: 'MAINTENANCE',
  start: null,
  end: null,
  indefinite: false,
  reason: '',
  inProgressHandling: null,
  notifyByEmail: true,
};

const LOCAL_FORMAT = 'YYYY-MM-DD HH:mm:ss';

/** Valorile formularului pornite de la o blocare existentă (modificare sau extindere). */
export function fromBlock(block: MaintenanceBlock, end?: string | null): MaintenanceFormValues {
  const until = end === undefined ? block.end : end;
  return {
    workType: block.workType,
    start: dayjs(block.start).format(LOCAL_FORMAT),
    end: until ? dayjs(until).format(LOCAL_FORMAT) : null,
    indefinite: until === null || until === undefined,
    reason: block.reason ?? '',
    inProgressHandling: null,
    notifyByEmail: true,
  };
}

/** Erorile de completare; un formular fără erori poate fi previzualizat și trimis. */
export function validate(values: MaintenanceFormValues): MaintenanceFormErrors {
  const errors: MaintenanceFormErrors = {};
  if (values.start === null) {
    errors.start = 'Alege începutul.';
  }
  if (!values.indefinite && values.end === null) {
    errors.end = 'Alege sfârșitul sau bifează durata nedeterminată.';
  } else if (
    !values.indefinite &&
    values.start !== null &&
    values.end !== null &&
    !dayjs(values.end).isAfter(dayjs(values.start))
  ) {
    errors.end = 'Sfârșitul trebuie să fie după început.';
  }
  if (values.reason.trim().length < 3) {
    errors.reason = 'Motivul trebuie să aibă cel puțin 3 caractere.';
  }
  return errors;
}

/** Corpul cererii; `null` dacă formularul are erori. Datele se trimit cu fusul orar local. */
export function toRequest(values: MaintenanceFormValues): MaintenanceRequest | null {
  if (Object.keys(validate(values)).length > 0 || values.start === null) {
    return null;
  }
  return {
    workType: values.workType,
    start: dayjs(values.start).format(),
    end: values.indefinite || values.end === null ? null : dayjs(values.end).format(),
    reason: values.reason.trim(),
    ...(values.inProgressHandling ? { inProgressHandling: values.inProgressHandling } : {}),
    notifyByEmail: values.notifyByEmail,
  };
}

/** Intervalul unei rezervări: `joi 12 nov, 10:00 – 12:00` (în alt an: `lun 11 ian 2027, …`). */
export function formatInterval(item: Pick<AffectedReservation, 'start' | 'end'>): string {
  const start = dayjs(item.start).locale('ro');
  const day = start.year() === dayjs().year() ? 'ddd D MMM' : 'ddd D MMM YYYY';
  return `${start.format(`${day}, HH:mm`)} – ${dayjs(item.end).locale('ro').format('HH:mm')}`;
}
