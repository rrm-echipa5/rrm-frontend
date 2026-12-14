import { Group, SegmentedControl, Select } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useQuery } from '@tanstack/react-query';

import { listResourceCategories } from '../resources/resourcesApi';
import { type DayRange, MAX_REPORT_DAYS, type PeriodPreset } from './reportPeriod';

const PRESETS: { value: PeriodPreset; label: string }[] = [
  { value: 'currentMonth', label: 'Luna curentă' },
  { value: 'lastThreeMonths', label: 'Ultimele 3 luni' },
  { value: 'custom', label: 'Interval ales' },
];

interface ReportFiltersProps {
  preset: PeriodPreset;
  onPresetChange: (preset: PeriodPreset) => void;
  range: DayRange;
  onRangeChange: (range: DayRange) => void;
  categoryId: number | undefined;
  onCategoryChange: (categoryId: number | undefined) => void;
}

function isPreset(value: string): value is PeriodPreset {
  return PRESETS.some((preset) => preset.value === value);
}

/** Perioada raportului și filtrul pe categoria resursei (pentru raportul de utilizare). */
export function ReportFilters(props: ReportFiltersProps): React.JSX.Element {
  const categories = useQuery({
    queryKey: ['resource-categories'],
    queryFn: listResourceCategories,
    staleTime: Infinity,
  });
  const maxDate =
    props.range[0] === null
      ? undefined
      : new Date(Date.parse(props.range[0]) + (MAX_REPORT_DAYS - 1) * 86_400_000);

  return (
    <Group align="end" gap="md" data-cy="report-filters">
      <SegmentedControl
        data={PRESETS}
        value={props.preset}
        onChange={(value) => {
          if (isPreset(value)) {
            props.onPresetChange(value);
          }
        }}
        aria-label="Perioada raportului"
      />
      {props.preset === 'custom' && (
        <DatePickerInput
          type="range"
          label="Interval"
          placeholder="Alege prima și ultima zi"
          valueFormat="DD.MM.YYYY"
          value={props.range}
          onChange={props.onRangeChange}
          {...(maxDate === undefined ? {} : { maxDate })}
          miw={240}
          data-cy="report-range"
        />
      )}
      <Select
        label="Categoria resursei"
        placeholder="Toate categoriile"
        clearable
        data={(categories.data ?? []).map((category) => ({
          value: String(category.id),
          label: category.name,
        }))}
        value={props.categoryId === undefined ? null : String(props.categoryId)}
        onChange={(value) => {
          props.onCategoryChange(value === null ? undefined : Number(value));
        }}
        data-cy="report-category"
      />
    </Group>
  );
}
