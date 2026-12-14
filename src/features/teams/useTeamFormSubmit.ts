import { notifications } from '@mantine/notifications';
import type { SyntheticEvent } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router';

import type { ApiError } from '../../api/client';
import type { ProjectBudget } from '../../api/types';
import { errorFields, type ProjectFormValues, type TeamFormValues } from './teamFormSchema';
import { useCreateTeam, useSaveProject } from './useTeams';

/** Trimiterea unui formular: handler-ul pentru `<form>` și starea cererii. */
export interface FormSubmit {
  onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void;
  isSaving: boolean;
}

/**
 * Afișează erorile de la server lângă câmpurile date (după `code` sau `errors[].field`); restul
 * apar deasupra formularului.
 */
function showServerErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  fields: readonly Path<T>[],
  error: ApiError,
): void {
  const matched = errorFields(error).filter(({ field }) => fields.includes(field as Path<T>));
  for (const { field, message } of matched) {
    form.setError(field as Path<T>, { message });
  }
  if (matched.length === 0) {
    form.setError('root', { message: error.message });
  }
}

/** Trimite formularul proiectului: `POST` pentru un proiect nou, `PUT` pentru unul existent. */
export function useProjectFormSubmit(
  form: UseFormReturn<ProjectFormValues>,
  teamId: number,
  project: ProjectBudget | null,
  onDone: () => void,
): FormSubmit {
  const save = useSaveProject(teamId, project?.id ?? null);
  const submit = form.handleSubmit((values) => {
    save.mutate(values, {
      onSuccess: (saved) => {
        const action = project ? 'modificat' : 'adăugat';
        notifications.show({
          color: 'green',
          message: `Proiectul „${saved.title}” a fost ${action}.`,
        });
        onDone();
      },
      onError: (error) => {
        showServerErrors(form, ['title', 'budgetHours'], error);
      },
    });
  });
  return {
    onSubmit: (event) => {
      void submit(event);
    },
    isSaving: save.isPending,
  };
}

/** Trimite formularul echipei noi, apoi deschide pagina ei. */
export function useTeamFormSubmit(
  form: UseFormReturn<TeamFormValues>,
  choosesCoordinator: boolean,
  onDone: () => void,
): FormSubmit {
  const navigate = useNavigate();
  const create = useCreateTeam();
  const submit = form.handleSubmit((values) => {
    if (choosesCoordinator && values.coordinatorId === null) {
      form.setError('coordinatorId', { message: 'Alege coordonatorul echipei.' });
      return;
    }
    const body =
      choosesCoordinator && values.coordinatorId !== null
        ? { name: values.name, coordinatorId: values.coordinatorId }
        : { name: values.name };
    create.mutate(body, {
      onSuccess: (team) => {
        notifications.show({ color: 'green', message: `Echipa „${team.name}” a fost creată.` });
        onDone();
        void navigate(`/teams/${String(team.id)}`);
      },
      onError: (error) => {
        showServerErrors(form, ['name', 'coordinatorId'], error);
      },
    });
  });
  return {
    onSubmit: (event) => {
      void submit(event);
    },
    isSaving: create.isPending,
  };
}
