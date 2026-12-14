import { type RenderResult, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';

import { getSession, resetSessionForTests, saveSession } from '../features/auth/session';
import { mockServer, startMockServer } from '../test/mockServer';
import { renderWithProviders } from '../test/render';
import { AppLayout } from './AppLayout';

startMockServer();

function signInAs(userId: number): void {
  saveSession({
    accessToken: `mock-access-${String(userId)}`,
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshToken: `mock-refresh-${String(userId)}`,
  });
}

function renderLayout(): RenderResult {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<AppLayout />} />
      <Route path="/login" element={<p>Pagina de login</p>} />
    </Routes>,
  );
}

/** Numele și rolul din antet, pe ecranele late: o legătură spre profil numită „Nume · Rol”. */
function findCurrentUser(label: string): Promise<HTMLElement> {
  return screen.findByRole('link', { name: label });
}

/**
 * Simulează o fereastră de `width` pixeli pentru `useMediaQuery('(min-width: 88em)')`
 * (KAN-238, KAN-241); 1em = 16 px.
 */
function setScreenWidth(width: number): void {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
    const minEm = /min-width:\s*([\d.]+)em/.exec(query);
    return {
      matches: minEm !== null && width >= Number(minEm[1]) * 16,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  });
}

/** Un ecran lat (1920 px) sau unul îngust (1024 px). */
function setWideScreen(wide: boolean): void {
  setScreenWidth(wide ? 1920 : 1024);
}

beforeEach(() => {
  sessionStorage.clear();
  resetSessionForTests();
  setWideScreen(true);
});

describe('AppLayout', () => {
  it('arată „Rezervările mele” unui student, fără „Resurse” și fără „Aprobări”', async () => {
    signInAs(3);
    renderLayout();

    expect(await screen.findByRole('link', { name: 'Rezervările mele' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Resurse' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Aprobări' })).not.toBeInTheDocument();
  });

  it.each([
    [1, 'Elena Marin · Administrator de sistem', false],
    [4, 'Mihai Ionescu · Administrator resursă', true],
  ])(
    'administratorul %s vede „Resurse”, nu „Rezervările mele”',
    async (userId, label, seesApprovals) => {
      signInAs(userId);
      renderLayout();

      expect(await findCurrentUser(label)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Resurse' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Catalog resurse' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Rezervările mele' })).not.toBeInTheDocument();
      if (seesApprovals) {
        expect(screen.getByRole('link', { name: 'Aprobări' })).toBeInTheDocument();
      } else {
        expect(screen.queryByRole('link', { name: 'Aprobări' })).not.toBeInTheDocument();
      }
    },
  );

  it('doar administratorul de sistem vede „Utilizatori” și „Setări”', async () => {
    signInAs(1);
    const first = renderLayout();

    expect(await screen.findByRole('link', { name: 'Utilizatori' })).toHaveAttribute(
      'href',
      '/admin/users',
    );
    expect(screen.getByRole('link', { name: 'Setări' })).toHaveAttribute('href', '/admin/settings');
    first.unmount();

    signInAs(4);
    renderLayout();
    expect(await findCurrentUser('Mihai Ionescu · Administrator resursă')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Utilizatori' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Setări' })).not.toBeInTheDocument();
  });

  it('cercetătorul vede „Rezervările mele” și „Aprobări”, fără „Resurse”', async () => {
    signInAs(2);
    renderLayout();

    expect(await findCurrentUser('Andrei Rusu · Cercetător')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Rezervările mele' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Aprobări' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Resurse' })).not.toBeInTheDocument();
  });

  it.each([
    [3, 'Ana Popescu · Student', true],
    [2, 'Andrei Rusu · Cercetător', true],
    [1, 'Elena Marin · Administrator de sistem', true],
    [4, 'Mihai Ionescu · Administrator resursă', false],
  ])('„Echipe” apare pentru utilizatorul %s: %s', async (userId, label, visible) => {
    signInAs(userId);
    renderLayout();

    expect(await findCurrentUser(label)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Echipe' }) !== null).toBe(visible);
  });

  it('arată utilizatorul curent cu rolul lui', async () => {
    signInAs(5);
    renderLayout();

    expect(await findCurrentUser('Ioana Dumitru · Student')).toBeInTheDocument();
  });

  it('pe ecrane înguste, butonul burger deschide meniul și îl închide la navigare', async () => {
    setWideScreen(false);
    signInAs(2);
    const user = userEvent.setup();
    renderLayout();

    expect(screen.queryByText('Aprobări')).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Deschide meniul' }));
    const menu = screen.getByRole('navigation', { name: 'Meniu' });
    expect(await within(menu).findByText('Andrei Rusu · Cercetător')).toBeInTheDocument();
    expect(within(menu).getByRole('link', { name: 'Aprobări' })).toHaveAttribute(
      'href',
      '/approvals',
    );

    await user.click(within(menu).getByRole('link', { name: 'Acasă' }));
    expect(screen.queryByRole('navigation', { name: 'Meniu' })).not.toBeInTheDocument();
  });

  it('la 1300 px meniul administratorului de sistem stă în panoul lateral (KAN-241)', async () => {
    setScreenWidth(1300);
    signInAs(1);
    renderLayout();

    expect(await screen.findByRole('button', { name: 'Deschide meniul' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Utilizatori' })).not.toBeInTheDocument();
  });

  it('pe ecrane late, legăturile din antet nu se rup pe două rânduri (KAN-241)', async () => {
    signInAs(1);
    renderLayout();

    expect(await findCurrentUser('Elena Marin · Administrator de sistem')).toHaveStyle({
      whiteSpace: 'nowrap',
    });
    const links = within(screen.getByRole('banner')).getAllByRole('link', {
      name: /Catalog resurse|Calendar laborator|Utilizatori|Setări/,
    });
    expect(links).toHaveLength(4);
    for (const link of links) {
      expect(link).toHaveStyle({ whiteSpace: 'nowrap' });
    }
  });

  it('arată clopoțelul cu numărul de notificări necitite în antet', async () => {
    signInAs(2);
    renderLayout();

    expect(
      await screen.findByRole('link', { name: 'Notificări (2 necitite)' }),
    ).toBeInTheDocument();
  });

  it('„Ieșire” închide sesiunea pe server și local, apoi deschide login-ul', async () => {
    let authorization: string | null = null;
    mockServer.use(
      http.post('/api/auth/logout', ({ request }) => {
        authorization = request.headers.get('Authorization');
        return new HttpResponse(null, { status: 204 });
      }),
    );
    signInAs(4);
    renderLayout();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Ieșire' }));

    expect(await screen.findByText('Pagina de login')).toBeInTheDocument();
    expect(authorization).toBe('Bearer mock-access-4');
    expect(getSession()).toBeNull();
  });

  it('închide sesiunea local chiar dacă serverul nu răspunde', async () => {
    mockServer.use(http.post('/api/auth/logout', () => HttpResponse.error()));
    signInAs(4);
    renderLayout();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Ieșire' }));

    await waitFor(() => {
      expect(getSession()).toBeNull();
    });
    expect(await screen.findByText('Pagina de login')).toBeInTheDocument();
  });
});
