import { Alert, Center, Loader, Stack, Text, Title } from '@mantine/core';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';

import { canViewProjectHours, canViewReports } from '../users/permissions';
import { useCurrentUser } from '../users/useCurrentUser';
import { ProjectHoursSection } from './ProjectHoursSection';
import { ReportFilters } from './ReportFilters';
import {
  customPeriod,
  type DayRange,
  periodLabel,
  type PeriodPreset,
  presetPeriod,
  type ReportPeriod,
} from './reportPeriod';
import { ResourceUsageSection } from './ResourceUsageSection';

function usePeriod(preset: PeriodPreset, range: DayRange): ReportPeriod | null {
  return useMemo(
    () => (preset === 'custom' ? customPeriod(range) : presetPeriod(preset, dayjs())),
    [preset, range],
  );
}

/**
 * Pagina „Rapoarte” (KAN-223): utilizarea resurselor, cu graficul pe săptămâni, și orele pe
 * proiecte, cu bara bugetului, plus exportul în Excel și PDF. Administratorul de sistem vede tot,
 * administratorul de resurse doar resursele lui (fără orele pe proiecte), iar coordonatorul doar
 * echipele lui; filtrarea pe rol o face serverul.
 */
export function ReportsPage(): React.JSX.Element {
  const user = useCurrentUser();
  const [preset, setPreset] = useState<PeriodPreset>('currentMonth');
  const [range, setRange] = useState<DayRange>([null, null]);
  const [categoryId, setCategoryId] = useState<number | undefined>(undefined);
  const period = usePeriod(preset, range);
  const filters = useMemo(() => ({ categoryId }), [categoryId]);

  if (user.isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (!canViewReports(user.data)) {
    return (
      <Alert color="red" title="Acces refuzat" data-cy="access-denied" mt="md">
        Rapoartele sunt doar pentru administratori și pentru coordonatorii de echipă.
      </Alert>
    );
  }

  return (
    <Stack gap="lg" py="md">
      <Stack gap={4}>
        <Title order={2}>Rapoarte</Title>
        <Text c="dimmed">
          {period === null
            ? 'Alege prima și ultima zi a intervalului (cel mult 12 luni).'
            : `Perioada: ${periodLabel(period)}`}
        </Text>
      </Stack>
      <ReportFilters
        preset={preset}
        onPresetChange={setPreset}
        range={range}
        onRangeChange={setRange}
        categoryId={categoryId}
        onCategoryChange={setCategoryId}
      />
      {period !== null && <ResourceUsageSection period={period} filters={filters} />}
      {period !== null && canViewProjectHours(user.data) && <ProjectHoursSection period={period} />}
    </Stack>
  );
}
