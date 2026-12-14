import {
  Card,
  Checkbox,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { DateTimePicker } from '@mantine/dates';
import dayjs from 'dayjs';

import type { AffectedReservation, WorkType } from '../../api/types';
import { WORK_TYPE_LABELS } from '../resources/resourceLabels';
import type { MaintenanceFormErrors, MaintenanceFormValues } from './maintenanceForm';
import { PreviewStrip } from './PreviewStrip';

interface MaintenanceFormCardProps {
  values: MaintenanceFormValues;
  errors: MaintenanceFormErrors;
  onChange: (values: MaintenanceFormValues) => void;
  /** O blocare în curs nu își mai schimbă începutul. */
  startLocked: boolean;
  /** Intervalul și rezervările afectate din previzualizare, după ce s-a încărcat. */
  preview: { start: string; end: string | null; affected: AffectedReservation[] } | null;
}

const WORK_TYPES = (Object.keys(WORK_TYPE_LABELS) as WorkType[]).map((value) => ({
  value,
  label: WORK_TYPE_LABELS[value],
}));

/** Tipul lucrării, intervalul, durata nedeterminată, motivul și previzualizarea în calendar. */
export function MaintenanceFormCard({
  values,
  errors,
  onChange,
  startLocked,
  preview,
}: MaintenanceFormCardProps): React.JSX.Element {
  const set = (patch: Partial<MaintenanceFormValues>): void => {
    onChange({ ...values, ...patch });
  };
  return (
    <Card withBorder padding="lg">
      <Stack>
        <div>
          <Text fw={500} size="sm" mb={4}>
            Tipul lucrării
          </Text>
          <SegmentedControl
            data={WORK_TYPES}
            value={values.workType}
            onChange={(value) => {
              set({ workType: value });
            }}
          />
        </div>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <DateTimePicker
            label="Început"
            valueFormat="dd D MMM YYYY, HH:mm"
            minDate={dayjs().format('YYYY-MM-DD')}
            disabled={startLocked}
            value={values.start}
            onChange={(start) => {
              set({ start });
            }}
            error={errors.start}
          />
          <DateTimePicker
            label="Sfârșit"
            valueFormat="dd D MMM YYYY, HH:mm"
            minDate={values.start ?? dayjs().format('YYYY-MM-DD')}
            disabled={values.indefinite}
            value={values.indefinite ? null : values.end}
            onChange={(end) => {
              set({ end });
            }}
            error={values.indefinite ? undefined : errors.end}
          />
        </SimpleGrid>
        <Checkbox
          label="Durată nedeterminată (defecțiune): resursa trece în starea Defectă până la reactivare"
          checked={values.indefinite}
          onChange={(event) => {
            set({ indefinite: event.currentTarget.checked });
          }}
        />
        <TextInput
          label="Motiv"
          description="Se trimite utilizatorilor afectați."
          maxLength={500}
          value={values.reason}
          onChange={(event) => {
            set({ reason: event.currentTarget.value });
          }}
          error={errors.reason}
        />
        {preview !== null && <PreviewStrip {...preview} />}
      </Stack>
    </Card>
  );
}
