import { notifications } from '@mantine/notifications';
import { useState } from 'react';

import type { ApiError } from '../../api/client';
import type { Certification } from '../../api/types';
import { useGrantCertification, useUpdateCertification } from './useResourceAdmin';

/** Starea formularului de certificare și trimiterea lui. */
export interface CertificationForm {
  userId: number | null;
  setUserId: (userId: number | null) => void;
  level: string;
  setLevel: (level: string) => void;
  expiresAt: string | null;
  setExpiresAt: (expiresAt: string | null) => void;
  /** Mesajul pentru utilizatorul lipsă (doar la acordare). */
  userError: string | undefined;
  /** Eroarea de la server (de exemplu 409 `CERTIFICATION_EXISTS`), afișată în fereastră. */
  error: ApiError | null;
  isSaving: boolean;
  submit: () => void;
}

/** Valorile de pornire: ale certificării alese sau nivelul 1, fără expirare. */
function initialValues(certification: Certification | null): {
  userId: number | null;
  level: string;
  expiresAt: string | null;
} {
  if (certification === null) {
    return { userId: null, level: '1', expiresAt: null };
  }
  return {
    userId: certification.user.id,
    level: String(certification.level),
    expiresAt: certification.expiresAt ?? null,
  };
}

/**
 * Acordarea unei certificări noi (`certification` `null`) sau modificarea uneia existente, cu
 * valorile pornite de la certificarea aleasă.
 */
export function useCertificationForm(
  resourceId: number,
  certification: Certification | null,
  onDone: () => void,
): CertificationForm {
  const initial = initialValues(certification);
  const [userId, setUserIdState] = useState<number | null>(initial.userId);
  const [level, setLevel] = useState(initial.level);
  const [expiresAt, setExpiresAt] = useState<string | null>(initial.expiresAt);
  const [missingUser, setMissingUser] = useState(false);
  const grant = useGrantCertification(resourceId);
  const update = useUpdateCertification(resourceId, certification?.id ?? 0);
  const mutation = certification === null ? grant : update;

  const onSuccess = (saved: Certification): void => {
    const action = certification === null ? 'acordată' : 'modificată';
    notifications.show({
      color: 'green',
      message: `Certificarea lui ${saved.user.name} a fost ${action}.`,
    });
    onDone();
  };

  const submit = (): void => {
    const body = { level: Number(level), expiresAt };
    if (certification !== null) {
      update.mutate(body, { onSuccess });
    } else if (userId === null) {
      setMissingUser(true);
    } else {
      grant.mutate({ ...body, userId }, { onSuccess });
    }
  };

  return {
    userId,
    setUserId: (id) => {
      setUserIdState(id);
      setMissingUser(false);
    },
    level,
    setLevel,
    expiresAt,
    setExpiresAt,
    userError: missingUser ? 'Alege utilizatorul.' : undefined,
    error: mutation.error,
    isSaving: mutation.isPending,
    submit,
  };
}
