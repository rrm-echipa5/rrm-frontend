import { Select } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { useState } from 'react';

import type { Role, UserAccount } from '../../api/types';
import { ROLE_LABELS } from '../users/roleLabels';
import { useUserSearch } from './useTeams';

const NO_IDS: readonly number[] = [];

interface UserOption {
  value: string;
  label: string;
}

interface UserSearchSelectProps {
  label: string;
  /** Rolurile căutate (`role` din `GET /users`). */
  roles: readonly Role[];
  value: number | null;
  onChange: (userId: number | null) => void;
  /** Conturile care nu se mai pot alege (de exemplu, membrii existenți). */
  excludeIds?: readonly number[];
  error?: string | undefined;
}

/** Opțiunile listei, fără conturile excluse; opțiunea aleasă rămâne mereu în listă. */
function userOptions(
  users: readonly UserAccount[],
  excludeIds: readonly number[],
  chosen: UserOption | null,
): UserOption[] {
  const found = users
    .filter((user) => !excludeIds.includes(user.id))
    .map((user) => ({
      value: String(user.id),
      label: `${user.name} (${user.email}) · ${ROLE_LABELS[user.role]}`,
    }));
  if (chosen === null || found.some((option) => option.value === chosen.value)) {
    return found;
  }
  return [chosen, ...found];
}

function nothingFound(query: string): string {
  return query.trim().length < 2 ? 'Scrie cel puțin 2 caractere.' : 'Niciun utilizator găsit.';
}

/**
 * Alegerea unui utilizator activ, căutat după nume sau e-mail în `GET /users`. Căutarea pornește
 * de la 2 caractere și așteaptă o pauză scurtă în tastare, ca fiecare literă să nu fie o cerere.
 */
export function UserSearchSelect({
  label,
  roles,
  value,
  onChange,
  excludeIds = NO_IDS,
  error,
}: UserSearchSelectProps): React.JSX.Element {
  const [search, setSearch] = useState('');
  // Opțiunea aleasă rămâne în listă și după ce textul căutat se schimbă în eticheta ei.
  const [chosen, setChosen] = useState<UserOption | null>(null);
  const [debounced] = useDebouncedValue(search, 300);
  const query = debounced === chosen?.label ? '' : debounced;
  const users = useUserSearch(query, roles);
  const data = userOptions(users.data?.content ?? [], excludeIds, chosen);
  return (
    <Select
      label={label}
      placeholder="Caută după nume sau e-mail"
      searchable
      clearable
      data={data}
      value={value === null ? null : String(value)}
      onChange={(selected, option) => {
        setChosen(selected === null ? null : option);
        onChange(selected === null ? null : Number(selected));
      }}
      searchValue={search}
      onSearchChange={setSearch}
      // Rezultatele vin deja filtrate de server; filtrul local ar ascunde potriviri pe e-mail.
      filter={({ options }) => options}
      nothingFoundMessage={nothingFound(query)}
      error={error ?? users.error?.message}
      data-cy="user-search"
    />
  );
}
