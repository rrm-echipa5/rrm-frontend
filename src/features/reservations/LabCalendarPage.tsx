import { Alert, Card, Stack, Text, Title } from '@mantine/core';
import type { UseQueryResult } from '@tanstack/react-query';

import type { ApiError } from '../../api/client';
import type { ResourceCalendar } from '../../api/types';
import { errorMessage } from '../resources/resourceFormSchema';
import { canReserve } from '../users/permissions';
import { useCurrentUser } from '../users/useCurrentUser';
import { CalendarLegend } from './CalendarLegend';
import { type LabCalendar, useLabCalendar } from './labCalendarApi';
import { toLabEvents } from './labCalendarEvents';
import { LabCalendarFilters } from './LabCalendarFilters';
import { LabSchedule } from './LabSchedule';
import { SelectionSummary } from './SelectionSummary';
import { type LabSelectionState, useLabFilters, useLabSelection } from './useLabCalendarState';

/** Ce se afișează în locul calendarului: îndemnul de a alege locația, eroarea sau lista goală. */
function LabCalendarStatus({
  location,
  calendar,
}: {
  location: string;
  calendar: UseQueryResult<LabCalendar, ApiError>;
}): React.JSX.Element | null {
  if (location === '') {
    return (
      <Text c="dimmed">Scrie locația (de exemplu „Corp C”) ca să vezi resursele de acolo.</Text>
    );
  }
  if (calendar.isError) {
    return (
      <Alert color="red" title="Calendarul nu a putut fi încărcat">
        {errorMessage(calendar.error)}
      </Alert>
    );
  }
  if (calendar.data?.resources.length === 0) {
    return (
      <Alert color="gray" title="Nicio resursă">
        Nu există resurse disponibile în „{calendar.data.location}” pentru filtrele alese.
      </Alert>
    );
  }
  return null;
}

interface LabCalendarCardProps {
  calendars: ResourceCalendar[];
  state: LabSelectionState;
  reserves: boolean;
}

/** Calendarul resurselor, legenda și intervalul ales (doar pentru cine poate rezerva). */
function LabCalendarCard({ calendars, state, reserves }: LabCalendarCardProps): React.JSX.Element {
  const chosen = calendars.find((item) => item.resource.id === state.selection?.resourceId);
  return (
    <Card withBorder padding="lg">
      <Stack gap="md">
        <LabSchedule
          view={state.view}
          day={state.day}
          onDayChange={state.setDay}
          onViewChange={state.setView}
          calendars={calendars}
          events={toLabEvents(calendars, state.selection)}
          interactive={reserves}
          onChoose={(resourceId, range, fromSlot) => {
            const target = calendars.find((item) => item.resource.id === resourceId);
            if (target !== undefined) {
              state.choose(target, range, fromSlot);
            }
          }}
        />
        <CalendarLegend />
        {chosen !== undefined && (
          <Text fw={500} data-cy="lab-selected-resource">
            {chosen.resource.name}
          </Text>
        )}
        {reserves && (
          <SelectionSummary
            resourceId={state.selection?.resourceId ?? 0}
            selection={state.selection?.range ?? null}
            error={state.error}
          />
        )}
      </Stack>
    </Card>
  );
}

/**
 * „Calendar laborator” (KAN-225): disponibilitatea tuturor resurselor dintr-o locație, una sub
 * alta, pe zi sau pe săptămână (`GET /api/calendar`, KAN-224). Studenții și cercetătorii aleg un
 * interval liber pe rândul unei resurse și trec la formularul cererii.
 */
export function LabCalendarPage(): React.JSX.Element {
  const filters = useLabFilters();
  const reserves = canReserve(useCurrentUser().data?.role ?? null);
  const state = useLabSelection();
  const calendar = useLabCalendar({ ...filters, range: state.range });
  const calendars = calendar.data?.resources ?? [];

  return (
    <Stack gap="lg" py="md">
      <Title order={2}>Calendar laborator</Title>
      <LabCalendarFilters
        key={filters.location}
        location={filters.location}
        categoryId={filters.categoryId}
        onChange={(next) => {
          state.clear();
          filters.setFilters(next);
        }}
      />
      <LabCalendarStatus location={filters.location} calendar={calendar} />
      {filters.location !== '' && calendars.length > 0 && (
        <LabCalendarCard calendars={calendars} state={state} reserves={reserves} />
      )}
    </Stack>
  );
}
