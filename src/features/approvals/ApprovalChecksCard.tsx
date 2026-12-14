import { Alert, Card, List, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconAlertTriangle, IconCheck, IconX } from '@tabler/icons-react';

import type { ApprovalChecks } from '../../api/types';
import { BLOCKING_CODE_LABELS, formatHours } from './approvalLabels';

interface CheckRow {
  key: string;
  ok: boolean;
  label: string;
}

function certificationLabel(checks: ApprovalChecks): string {
  if (checks.requiredCertificationLevel === null) {
    return 'Certificare: nu este necesară pentru această resursă';
  }
  const required = String(checks.requiredCertificationLevel);
  if (checks.requesterCertificationLevel === null) {
    return `Certificare nivel ${required}: solicitantul nu are o certificare activă`;
  }
  return `Certificare nivel ${required}: solicitantul are nivelul ${String(checks.requesterCertificationLevel)}`;
}

function buildRows(checks: ApprovalChecks, hours: number): CheckRow[] {
  return [
    {
      key: 'resource',
      ok: checks.resourceActive,
      label: checks.resourceActive
        ? 'Resursa este activă'
        : 'Resursa nu este activă (mentenanță sau defectă)',
    },
    {
      key: 'certification',
      ok: checks.certificationValid,
      label: certificationLabel(checks),
    },
    {
      key: 'member',
      ok: checks.projectMember,
      label: checks.projectMember
        ? 'Solicitantul este membru al echipei proiectului'
        : 'Solicitantul nu mai este membru al echipei proiectului',
    },
    {
      key: 'budget',
      ok: checks.budgetSufficient,
      label: `Buget proiect: ${formatHours(checks.remainingHours)} rămase (cerere: ${formatHours(hours)})`,
    },
  ];
}

/** Verificările automate calculate de server pentru cererea curentă (KAN-105). */
export function ApprovalChecksCard({
  checks,
  hours,
}: {
  checks: ApprovalChecks;
  hours: number;
}): React.JSX.Element {
  const rows = buildRows(checks, hours);
  return (
    <Card withBorder p="sm">
      <Stack gap="xs">
        <Title order={5}>Verificări automate</Title>
        <List spacing={6} size="sm">
          {rows.map((row) => (
            <List.Item
              key={row.key}
              icon={
                <ThemeIcon color={row.ok ? 'teal' : 'red'} size={20} radius="xl" variant="light">
                  {row.ok ? <IconCheck size={12} /> : <IconX size={12} />}
                </ThemeIcon>
              }
            >
              {row.label}
            </List.Item>
          ))}
        </List>
        {!checks.canApprove && (
          <Alert
            color="orange"
            variant="light"
            icon={<IconAlertTriangle size={16} />}
            title="Cererea nu poate fi aprobată"
          >
            <Stack gap={4}>
              {checks.blockingCodes.map((code) => (
                <Text key={code} size="sm">
                  {BLOCKING_CODE_LABELS[code]}
                </Text>
              ))}
            </Stack>
          </Alert>
        )}
      </Stack>
    </Card>
  );
}
