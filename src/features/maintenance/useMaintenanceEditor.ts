import dayjs from 'dayjs';
import { useState } from 'react';

import type { ApiError } from '../../api/client';
import type {
  MaintenanceBlock,
  MaintenancePreview,
  MaintenanceRequest,
  MaintenanceResult,
} from '../../api/types';
import {
  EMPTY_FORM,
  fromBlock,
  type MaintenanceFormErrors,
  type MaintenanceFormValues,
  toRequest,
  validate,
} from './maintenanceForm';
import { useMaintenancePreview, useSaveMaintenance } from './useMaintenance';

/** Starea ecranului de blocare: formularul, previzualizarea, salvarea și rezultatul. */
export interface MaintenanceEditor {
  values: MaintenanceFormValues;
  setValues: (values: MaintenanceFormValues) => void;
  /** Erorile se arată după prima încercare de confirmare. */
  errors: MaintenanceFormErrors;
  /** Blocarea modificată; `null` pentru una nouă. */
  editing: MaintenanceBlock | null;
  preview: MaintenancePreview | undefined;
  previewLoading: boolean;
  /** Eroarea previzualizării sau a salvării (de exemplu 409 sau 422). */
  error: ApiError | null;
  /** Mesajul pentru sesiunea în desfășurare fără alegere. */
  sessionError: string | null;
  saving: boolean;
  result: MaintenanceResult | null;
  submit: () => void;
  edit: (block: MaintenanceBlock) => void;
  extend: (existing: MaintenanceBlock) => void;
  reset: () => void;
}

/** Previzualizarea nu ține cont de opțiunile care contează doar la confirmare. */
function previewRequest(request: MaintenanceRequest | null): MaintenanceRequest | null {
  if (request === null) {
    return null;
  }
  return {
    workType: request.workType,
    start: request.start,
    end: request.end,
    reason: request.reason,
    notifyByEmail: true,
  };
}

/**
 * Sfârșitul mentenanței extinse: cel mai târziu dintre cel existent și cel cerut; oricare
 * nedeterminat face extinderea nedeterminată.
 */
function extendedEnd(existing: string | null | undefined, requested: string | null): string | null {
  if (existing === null || existing === undefined || requested === null) {
    return null;
  }
  return dayjs(requested).isAfter(existing) ? dayjs(requested).format() : existing;
}

/** Previzualizarea afișată; una veche (formular incomplet, eroare, modificare) nu se arată. */
function shownPreview(
  data: MaintenancePreview | undefined,
  stale: boolean,
): MaintenancePreview | undefined {
  return stale ? undefined : data;
}

/** Erorile de completare se arată doar după prima încercare de confirmare. */
function shownErrors(values: MaintenanceFormValues, submitted: boolean): MaintenanceFormErrors {
  return submitted ? validate(values) : {};
}

function sessionMessage(submitted: boolean, needsChoice: boolean): string | null {
  return submitted && needsChoice ? 'Alege ce se întâmplă cu sesiunea în desfășurare.' : null;
}

/**
 * Ecranul de blocare: o blocare nouă se previzualizează pe măsură ce se completează formularul,
 * apoi se confirmă; la 409 `MAINTENANCE_OVERLAP`, mentenanța existentă se poate extinde.
 */
export function useMaintenanceEditor(resourceId: number): MaintenanceEditor {
  const [values, setValues] = useState<MaintenanceFormValues>(EMPTY_FORM);
  const [editing, setEditing] = useState<MaintenanceBlock | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<MaintenanceResult | null>(null);
  const request = toRequest(values);
  // O blocare existentă s-ar suprapune cu ea însăși; previzualizarea e doar pentru una nouă.
  const preview = useMaintenancePreview(
    resourceId,
    editing === null ? previewRequest(request) : null,
  );
  const save = useSaveMaintenance(resourceId, editing?.id ?? null);
  const needsChoice =
    (preview.data?.inProgressReservation ?? null) !== null && values.inProgressHandling === null;

  const reset = (): void => {
    setValues(EMPTY_FORM);
    setEditing(null);
    setSubmitted(false);
    save.reset();
  };

  return {
    values,
    setValues,
    errors: shownErrors(values, submitted),
    editing,
    preview: shownPreview(preview.data, preview.isError || request === null || editing !== null),
    previewLoading: preview.isFetching,
    error: save.error ?? preview.error,
    sessionError: sessionMessage(submitted, needsChoice),
    saving: save.isPending,
    result,
    submit: () => {
      setSubmitted(true);
      if (request === null || needsChoice) {
        return;
      }
      save.mutate(request, {
        onSuccess: (saved) => {
          setResult(saved);
          reset();
        },
      });
    },
    edit: (block) => {
      reset();
      setResult(null);
      setEditing(block);
      setValues(fromBlock(block));
    },
    extend: (existing) => {
      const end = extendedEnd(existing.end, values.indefinite ? null : values.end);
      const reason = values.reason.trim() === '' ? (existing.reason ?? '') : values.reason;
      reset();
      setEditing(existing);
      setValues({ ...fromBlock(existing, end), reason });
    },
    reset: () => {
      reset();
      setResult(null);
    },
  };
}
