import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes, useLocation } from 'react-router';

import { mockServer, startMockServer } from '../../test/mockServer';
import { renderWithProviders } from '../../test/render';
import { LoginPage } from './LoginPage';
import { clearSession, getSession, resetSessionForTests, saveDeviceToken } from './session';
import { TwoFactorPage } from './TwoFactorPage';

startMockServer();

function Here(): React.JSX.Element {
  const location = useLocation();
  return <p data-testid="here">{location.pathname}</p>;
}

function renderLogin(route = '/login', state?: unknown): void {
  renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/login/2fa" element={<TwoFactorPage />} />
      <Route path="*" element={<Here />} />
    </Routes>,
    { route, ...(state === undefined ? {} : { state }) },
  );
}

async function signIn(email: string, password = 'Test-RRM-2026!'): Promise<void> {
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText('E-mail'));
  await user.type(screen.getByLabelText('E-mail'), email);
  await user.type(screen.getByLabelText('Parolă'), password);
  await user.click(screen.getByRole('button', { name: 'Autentificare' }));
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  resetSessionForTests();
});

describe('LoginPage', () => {
  it('autentifică utilizatorul fără 2FA și deschide pagina de start', async () => {
    renderLogin();

    await signIn('mihai.ionescu@usv.ro');

    expect(await screen.findByTestId('here')).toHaveTextContent('/');
    expect(getSession()?.accessToken).toBe('mock-access-4');
  });

  it('revine la pagina cerută înainte de autentificare', async () => {
    renderLogin('/login', { from: '/catalog?q=sem' });

    await signIn('mihai.ionescu@usv.ro');

    expect(await screen.findByTestId('here')).toHaveTextContent('/catalog');
  });

  it('arată mesajul API-ului la parolă greșită, fără sesiune', async () => {
    renderLogin();

    await signIn('mihai.ionescu@usv.ro', 'parola-gresita');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'E-mailul sau parola nu sunt corecte.',
    );
    expect(getSession()).toBeNull();
  });

  it('validează câmpurile înainte de trimitere', async () => {
    const calls = vi.fn();
    mockServer.events.on('request:start', calls);
    renderLogin();

    await signIn('nu-e-email', 'scurta');

    expect(await screen.findByText('E-mailul nu are un format valid.')).toBeInTheDocument();
    expect(screen.getByText('Parola are cel puțin 8 caractere.')).toBeInTheDocument();
    expect(calls).not.toHaveBeenCalled();
  });

  it('ține minte e-mailul doar cu bifa activă', async () => {
    renderLogin();
    await userEvent.setup().click(screen.getByLabelText('Ține minte e-mailul'));

    await signIn('mihai.ionescu@usv.ro');
    await screen.findByTestId('here');

    expect(localStorage.getItem('rrm.rememberedEmail')).toBe('mihai.ionescu@usv.ro');
  });

  it('uită e-mailul ținut minte când bifa e scoasă', async () => {
    localStorage.setItem('rrm.rememberedEmail', 'mihai.ionescu@usv.ro');
    renderLogin();
    expect(screen.getByLabelText('E-mail')).toHaveValue('mihai.ionescu@usv.ro');
    await userEvent.setup().click(screen.getByLabelText('Ține minte e-mailul'));

    await signIn('mihai.ionescu@usv.ro');
    await screen.findByTestId('here');

    expect(localStorage.getItem('rrm.rememberedEmail')).toBeNull();
  });

  it('cere codul pentru utilizatorul cu 2FA, apoi începe sesiunea', async () => {
    const user = userEvent.setup();
    renderLogin();

    await signIn('ana.popescu@student.usv.ro');
    await user.type(await screen.findByLabelText('Cod'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verifică' }));

    expect(await screen.findByTestId('here')).toHaveTextContent('/');
    expect(getSession()?.accessToken).toBe('mock-access-3');
  });

  it('arată eroarea pentru un cod greșit și nu începe sesiunea', async () => {
    const user = userEvent.setup();
    renderLogin();

    await signIn('ana.popescu@student.usv.ro');
    await user.type(await screen.findByLabelText('Cod'), '000000');
    await user.click(screen.getByRole('button', { name: 'Verifică' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Codul nu este corect.');
    expect(getSession()).toBeNull();
  });

  it('cere exact 6 cifre înainte de trimiterea codului', async () => {
    const user = userEvent.setup();
    renderLogin();

    await signIn('ana.popescu@student.usv.ro');
    await user.type(await screen.findByLabelText('Cod'), '12a3');
    await user.click(screen.getByRole('button', { name: 'Verifică' }));

    expect(screen.getByLabelText('Cod')).toHaveValue('123');
    expect(screen.getByText('Codul are exact 6 cifre.')).toBeInTheDocument();
  });

  it('trimite token-ul dispozitivului memorat pentru e-mailul respectiv', async () => {
    saveDeviceToken('ana.popescu@student.usv.ro', 'dispozitiv-3');
    let deviceToken: unknown;
    mockServer.use(
      http.post('/api/auth/login', async ({ request }) => {
        deviceToken = ((await request.json()) as { deviceToken?: string }).deviceToken;
        return HttpResponse.json({
          status: 'TWO_FACTOR_REQUIRED',
          challengeId: 'mock-challenge-3',
        });
      }),
    );
    renderLogin();

    // E-mailul scris cu majuscule e același cont.
    await signIn('Ana.Popescu@student.usv.ro');
    await screen.findByLabelText('Cod');

    expect(deviceToken).toBe('dispozitiv-3');
  });

  it('pagina codului fără autentificare începută trimite înapoi la login', async () => {
    renderLogin('/login/2fa');

    expect(await screen.findByRole('button', { name: 'Autentificare' })).toBeInTheDocument();
  });

  it('spune că sesiunea a expirat', async () => {
    clearSession('expired');
    renderLogin();

    expect(
      await screen.findByText('Sesiunea a expirat. Autentifică-te din nou.'),
    ).toBeInTheDocument();
  });
});
