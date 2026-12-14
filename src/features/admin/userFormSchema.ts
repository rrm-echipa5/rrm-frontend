import { z } from 'zod';

import type { ApiError } from '../../api/client';
import type { UserAccount, UserCreateRequest, UserUpdateRequest } from '../../api/types';

const ROLE_VALUES = ['STUDENT', 'RESEARCHER', 'RESOURCE_ADMIN', 'SYSTEM_ADMIN'] as const;

const baseFields = {
  name: z
    .string()
    .trim()
    .min(2, 'Numele trebuie să aibă cel puțin 2 caractere.')
    .max(150, 'Numele poate avea cel mult 150 de caractere.'),
  email: z
    .string()
    .trim()
    .max(254, 'Adresa poate avea cel mult 254 de caractere.')
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'Adresa de e-mail nu este validă.'),
  role: z.enum(ROLE_VALUES, { error: 'Alege rolul.' }),
};

/** Formularul de creare: parola inițială are aceleași limite ca în `rrm-api.yaml` (8–128). */
export const createUserSchema = z.object({
  ...baseFields,
  password: z
    .string()
    .min(8, 'Parola trebuie să aibă cel puțin 8 caractere.')
    .max(128, 'Parola poate avea cel mult 128 de caractere.'),
});

/** Formularul de modificare: parola nu se schimbă de aici. */
export const updateUserSchema = z.object({ ...baseFields, password: z.string() });

export type UserFormValues = z.infer<typeof createUserSchema>;

/** Câmpurile pe care se afișează erorile primite de la server. */
export const USER_FORM_FIELDS = ['name', 'email', 'role', 'password'] as const;

export const EMPTY_USER_FORM: UserFormValues = {
  name: '',
  email: '',
  role: 'STUDENT',
  password: '',
};

/** Valorile formularului pentru un cont existent. */
export function toUserFormValues(user: UserAccount): UserFormValues {
  return { name: user.name, email: user.email, role: user.role, password: '' };
}

/** Corpul `POST /users`. */
export function toCreateRequest(values: UserFormValues): UserCreateRequest {
  return {
    name: values.name.trim(),
    email: values.email.trim(),
    role: values.role,
    password: values.password,
  };
}

/** Corpul `PUT /users/{id}`: starea contului rămâne cea curentă. */
export function toUpdateRequest(values: UserFormValues, isActive: boolean): UserUpdateRequest {
  return { name: values.name.trim(), email: values.email.trim(), role: values.role, isActive };
}

/** Corpul `PUT /users/{id}` care schimbă doar starea contului. */
export function toStatusRequest(user: UserAccount, isActive: boolean): UserUpdateRequest {
  return { name: user.name, email: user.email, role: user.role, isActive };
}

/**
 * Câmpul formularului pentru o eroare a serverului: erorile de validare au câmpul în `errors`,
 * iar `409 EMAIL_EXISTS` ține de e-mail.
 */
export function serverFieldErrors(
  error: ApiError,
): { field: (typeof USER_FORM_FIELDS)[number]; message: string }[] {
  if (error.code === 'EMAIL_EXISTS') {
    return [{ field: 'email', message: error.message }];
  }
  return error.fieldErrors.flatMap((fieldError) => {
    const field = USER_FORM_FIELDS.find((name) => name === fieldError.field);
    return field ? [{ field, message: fieldError.message }] : [];
  });
}
