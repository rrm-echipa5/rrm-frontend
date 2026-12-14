import { Alert, Center, Loader } from '@mantine/core';
import { Navigate, Outlet, useLocation } from 'react-router';

import type { Role } from '../../api/types';
import { useCurrentUser } from '../users/useCurrentUser';
import type { RedirectState } from './redirect';
import { sessionEndReason, useSession } from './session';

/**
 * Paginile aplicației cer autentificare: fără sesiune, utilizatorul ajunge la pagina de login,
 * iar după autentificare se întoarce la pagina cerută. La expirarea sesiunii (refresh refuzat),
 * token-urile se șterg și componenta trimite tot la login.
 *
 * După „Ieșire” pagina nu se mai ține minte: pe un calculator comun, următorul utilizator ar
 * ajunge altfel pe ultima pagină a celui dinainte (KAN-237).
 */
export function RequireAuth(): React.JSX.Element {
  const session = useSession();
  const location = useLocation();
  if (session === null) {
    if (sessionEndReason() === 'logout') {
      return <Navigate to="/login" replace />;
    }
    const state: RedirectState = { from: location.pathname + location.search };
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
}

interface RequireRoleProps {
  roles: readonly Role[];
}

/**
 * Pagina e doar pentru rolurile date; celelalte văd mesajul de acces refuzat. Serverul verifică
 * oricum fiecare cerere (403), aici doar nu afișăm o pagină care nu ar merge.
 */
export function RequireRole({ roles }: RequireRoleProps): React.JSX.Element {
  const user = useCurrentUser();
  if (user.isPending) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (user.data === undefined || !roles.includes(user.data.role)) {
    return (
      <Alert color="red" title="Acces refuzat" data-cy="access-denied" mt="md">
        Rolul tău nu are acces la această pagină.
      </Alert>
    );
  }
  return <Outlet />;
}
