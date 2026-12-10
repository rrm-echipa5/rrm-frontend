import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Button,
  Card,
  Group,
  NumberInput,
  Select,
  SimpleGrid,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import type { BaseSyntheticEvent } from 'react';
import { Controller, type Path, useForm, type UseFormReturn } from 'react-hook-form';

import type { ApiError } from '../../api/client';
import type { ResourceDetail } from '../../api/types';
import { formatDateTime } from '../resources/formatters';
import { APPROVAL_FLOW_LABELS } from '../resources/resourceLabels';
import {
  RULE_FIELDS,
  toRulesRequest,
  toRulesValues,
  usageRulesSchema,
  type UsageRulesValues,
} from './usageRulesSchema';
import { useUpdateUsageRules } from './useResourceAdmin';

const NUMBER_FIELDS: { name: Path<UsageRulesValues>; label: string; min: number; max: number }[] = [
  { name: 'minDurationMinutes', label: 'Durata minimă (minute)', min: 0, max: 10_080 },
  { name: 'maxDurationMinutes', label: 'Durata maximă (minute)', min: 1, max: 10_080 },
  { name: 'breakBetweenMinutes', label: 'Pauza între rezervări (minute)', min: 0, max: 10_080 },
  { name: 'checkInDeadlineMinutes', label: 'Termen de check-in (minute)', min: 15, max: 30 },
];

const LEVEL_OPTIONS = [
  { value: '0', label: 'Fără certificare' },
  ...[1, 2, 3, 4, 5].map((level) => ({ value: String(level), label: `Nivel ${String(level)}` })),
];

const FLOW_OPTIONS = Object.entries(APPROVAL_FLOW_LABELS).map(([value, label]) => ({
  value,
  label,
}));

/**
 * Secțiunea „Reguli de utilizare” din pagina resursei administrate: duratele, pauza, check-in-ul,
 * nivelul de certificare și fluxul de aprobare (`PUT /resources/{id}/usage-rules`). Regulile noi
 * se aplică doar cererilor trimise de acum înainte.
 */
export function UsageRulesForm({ resource }: { resource: ResourceDetail }): React.JSX.Element {
  const form = useForm<UsageRulesValues>({
    resolver: zodResolver(usageRulesSchema),
    defaultValues: toRulesValues(resource.usageRule),
  });
  const { errors } = form.formState;
  const { updatedAt, updatedBy } = resource.usageRule;

  const onSubmit = useUsageRulesSubmit(form, resource.id);

  return (
    <Card withBorder padding="lg" data-cy="usage-rules-form">
      <form
        noValidate
        onSubmit={(event) => {
          void onSubmit.submit(event);
        }}
      >
        <Title order={4}>Reguli de utilizare</Title>
        <Text size="sm" c="dimmed" mb="md">
          Se aplică doar cererilor trimise de acum înainte; rezervările existente nu se schimbă.
        </Text>
        {errors.root?.message !== undefined && (
          <Alert color="red" mb="sm">
            {errors.root.message}
          </Alert>
        )}
        <UsageRulesFields form={form} />
        <Group justify="space-between" mt="md">
          <Text size="xs" c="dimmed">
            {updatedAt !== undefined &&
              `Modificate ${formatDateTime(updatedAt)}${updatedBy ? ` de ${updatedBy.name}` : ''}`}
          </Text>
          <Button type="submit" loading={onSubmit.isSaving}>
            Salvează regulile
          </Button>
        </Group>
      </form>
    </Card>
  );
}

/** Câmpurile regulilor: duratele, pauza, check-in-ul, nivelul de certificare și fluxul. */
function UsageRulesFields({ form }: { form: UseFormReturn<UsageRulesValues> }): React.JSX.Element {
  const { errors } = form.formState;
  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }}>
      {NUMBER_FIELDS.map(({ name, label, min, max }) => (
        <Controller
          key={name}
          control={form.control}
          name={name}
          render={({ field, fieldState }) => (
            <NumberInput
              label={label}
              min={min}
              max={max}
              allowDecimal={false}
              value={field.value}
              onChange={(value) => {
                field.onChange(typeof value === 'number' ? value : Number.NaN);
              }}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
            />
          )}
        />
      ))}
      <Controller
        control={form.control}
        name="requiredCertificationLevel"
        render={({ field }) => (
          <Select
            label="Certificare necesară"
            data={LEVEL_OPTIONS}
            allowDeselect={false}
            value={field.value}
            onChange={field.onChange}
            error={errors.requiredCertificationLevel?.message}
          />
        )}
      />
      <Controller
        control={form.control}
        name="approvalFlow"
        render={({ field }) => (
          <Select
            label="Flux de aprobare"
            data={FLOW_OPTIONS}
            allowDeselect={false}
            value={field.value}
            onChange={field.onChange}
            error={errors.approvalFlow?.message}
          />
        )}
      />
    </SimpleGrid>
  );
}

/** Trimite regulile; erorile de validare de la server apar lângă câmpurile lor. */
function useUsageRulesSubmit(
  form: UseFormReturn<UsageRulesValues>,
  resourceId: number,
): { submit: (event?: BaseSyntheticEvent) => Promise<void>; isSaving: boolean } {
  const save = useUpdateUsageRules(resourceId);
  const showServerErrors = (error: ApiError): void => {
    const known = error.fieldErrors.filter(({ field }) =>
      (RULE_FIELDS as readonly string[]).includes(field),
    );
    for (const { field, message } of known) {
      form.setError(field as Path<UsageRulesValues>, { message });
    }
    if (known.length === 0) {
      form.setError('root', { message: error.message });
    }
  };

  const submit = form.handleSubmit((values) => {
    save.mutate(toRulesRequest(values), {
      onSuccess: () => {
        notifications.show({
          color: 'green',
          message: 'Regulile au fost salvate și se aplică cererilor noi.',
        });
      },
      onError: showServerErrors,
    });
  });

  return { submit, isSaving: save.isPending };
}
