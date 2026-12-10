import { Button, Group, Select, TextInput } from '@mantine/core';
import { useState } from 'react';

import { useResourceCategories } from '../resources/useResources';

interface LabCalendarFiltersProps {
  location: string;
  categoryId: number | null;
  onChange: (filters: { location: string; categoryId: number | null }) => void;
}

/** Locația (începutul ei, de exemplu „Corp C”) și categoria opțională a resurselor afișate. */
export function LabCalendarFilters({
  location,
  categoryId,
  onChange,
}: LabCalendarFiltersProps): React.JSX.Element {
  const [draft, setDraft] = useState(location);
  const categories = useResourceCategories();
  const options = (categories.data ?? []).map((category) => ({
    value: String(category.id),
    label: category.name,
  }));

  return (
    <Group
      component="form"
      align="flex-end"
      onSubmit={(event) => {
        event.preventDefault();
        onChange({ location: draft.trim(), categoryId });
      }}
    >
      <TextInput
        label="Laborator / locație"
        placeholder="de exemplu, Corp C"
        value={draft}
        onChange={(event) => {
          setDraft(event.currentTarget.value);
        }}
        data-cy="lab-location"
      />
      <Select
        label="Categorie"
        placeholder="Toate categoriile"
        data={options}
        value={categoryId === null ? null : String(categoryId)}
        onChange={(value) => {
          onChange({ location: draft.trim(), categoryId: value === null ? null : Number(value) });
        }}
        clearable
        data-cy="lab-category"
      />
      <Button type="submit" variant="light" data-cy="lab-show">
        Afișează
      </Button>
    </Group>
  );
}
