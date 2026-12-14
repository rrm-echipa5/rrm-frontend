import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Group, Modal, NumberInput, Stack, Text, TextInput } from '@mantine/core';
import { Controller, useForm } from 'react-hook-form';

import type { ProjectBudget } from '../../api/types';
import { formatHours, projectFormSchema, type ProjectFormValues } from './teamFormSchema';
import { useProjectFormSubmit } from './useTeamFormSubmit';

interface ProjectFormModalProps {
  teamId: number;
  opened: boolean;
  /** Proiectul de modificat; `null` pentru un proiect nou. */
  project: ProjectBudget | null;
  onClose: () => void;
}

const EMPTY: ProjectFormValues = { title: '', budgetHours: 0 };

/**
 * Adaugă un proiect cu buget de ore sau îi schimbă titlul și bugetul. Bugetul nu poate scădea sub
 * orele consumate (422 `BUDGET_BELOW_USED`), iar titlul e unic în echipă (409).
 */
export function ProjectFormModal({
  teamId,
  opened,
  project,
  onClose,
}: ProjectFormModalProps): React.JSX.Element {
  // Pagina echipei schimbă `key` la fiecare deschidere, deci valorile inițiale sunt mereu cele ale
  // proiectului ales, iar o reîncărcare a echipei nu șterge ce s-a tastat deja.
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: project ? { title: project.title, budgetHours: project.budgetHours } : EMPTY,
  });
  const { onSubmit, isSaving } = useProjectFormSubmit(form, teamId, project, onClose);
  const { errors } = form.formState;

  return (
    <Modal opened={opened} onClose={onClose} title={project ? 'Modifică proiectul' : 'Proiect nou'}>
      <form noValidate onSubmit={onSubmit}>
        <Stack>
          {errors.root?.message !== undefined && <Alert color="red">{errors.root.message}</Alert>}
          <TextInput
            label="Titlu"
            withAsterisk
            {...form.register('title')}
            error={errors.title?.message}
          />
          <Controller
            control={form.control}
            name="budgetHours"
            render={({ field }) => (
              <NumberInput
                label="Bugetul de ore"
                withAsterisk
                min={0}
                decimalScale={2}
                decimalSeparator=","
                suffix=" h"
                value={field.value}
                onChange={(value) => {
                  field.onChange(typeof value === 'number' ? value : Number.NaN);
                }}
                onBlur={field.onBlur}
                error={errors.budgetHours?.message}
              />
            )}
          />
          {project !== null && (
            <Text size="sm" c="dimmed">
              Consumate până acum: {formatHours(project.usedHours)} h. Noul buget se aplică
              cererilor aprobate de acum înainte.
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Renunță
            </Button>
            <Button type="submit" loading={isSaving}>
              {project ? 'Salvează' : 'Adaugă proiectul'}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
