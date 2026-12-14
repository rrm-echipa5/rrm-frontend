import { screen } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router';

import { startMockServer } from '../../test/mockServer';
import { renderWithProviders } from '../../test/render';
import { RequireAuth, RequireRole } from './RequireAuth';
import { clearSession, resetSessionForTests, saveSession } from './session';

startMockServer();

function LoginStub(): React.JSX.Element {
  const state = useLocation().state as { from?: string } | null;
  return <p>Pagina de login, după: {state?.from}</p>;
}

function renderGuarded(route: string): void {
  renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginStub />} />
      <Route element={<RequireAuth />}>
        <Route path="/catalog" element={<p>Catalogul</p>} />
        <Route element={<RequireRole roles={['RESOURCE_ADMIN', 'SYSTEM_ADMIN']} />}>
          <Route path="/resources" element={<p>Administrarea resurselor</p>} />
        </Route>
      </Route>
    </Routes>,
    { route },
  );
}

function signInAs(userId: number): void {
  saveSession({
    accessToken: `mock-access-${String(userId)}`,
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshToken: `mock-refresh-${String(userId)}`,
  });
}

beforeEach(() => {
  sessionStorage.clear();
  resetSessionForTests();
});

describe('RequireAuth', () => {
  it('trimite la login fără sesiune și ține minte pagina cerută', async () => {
    renderGuarded('/catalog?q=sem');

    expect(await screen.findByText('Pagina de login, după: /catalog?q=sem')).toBeInTheDocument();
    expect(screen.queryByText('Catalogul')).not.toBeInTheDocument();
  });

  it('ține minte pagina cerută și după expirarea sesiunii', async () => {
    signInAs(3);
    clearSession('expired');
    renderGuarded('/catalog');

    expect(await screen.findByText('Pagina de login, după: /catalog')).toBeInTheDocument();
  });

  it('nu ține minte pagina după „Ieșire”, ca următorul utilizator să înceapă de la Acasă', async () => {
    signInAs(3);
    clearSession('logout');
    renderGuarded('/catalog');

    expect(await screen.findByText('Pagina de login, după:')).toBeInTheDocument();
  });

  it('arată pagina cu sesiune', async () => {
    signInAs(5);
    renderGuarded('/catalog');

    expect(await screen.findByText('Catalogul')).toBeInTheDocument();
  });
});

describe('RequireRole', () => {
  it.each([4, 1])('arată administrarea resurselor utilizatorului %s', async (userId) => {
    signInAs(userId);
    renderGuarded('/resources');

    expect(await screen.findByText('Administrarea resurselor')).toBeInTheDocument();
  });

  it.each([5, 2])('refuză administrarea resurselor utilizatorului %s', async (userId) => {
    signInAs(userId);
    renderGuarded('/resources');

    expect(await screen.findByText('Acces refuzat')).toBeInTheDocument();
    expect(screen.queryByText('Administrarea resurselor')).not.toBeInTheDocument();
  });
});
