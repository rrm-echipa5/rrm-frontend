// Autentificarea în testele end-to-end, fără formularul de login (KAN-183).
//
// Testele care nu verifică autentificarea (de exemplu catalogul, KAN-185) încep direct cu sesiunea
// deschisă: token-urile se cer prin API și se pun în `sessionStorage` înainte de încărcarea
// paginii, ca după un login reușit (KAN-68). Formularul de login îl verifică `auth.cy.ts`.

/** Contul din seed.sql și secretul TOTP, dacă are verificarea în 2 pași. */
export interface TestUser {
  id: number;
  email: string;
  totpSecret?: string;
}

/** Parola tuturor conturilor din seed.sql. */
export const PASSWORD = 'Test-RRM-2026!';

/** Ana Popescu (3), studentă, cu verificarea în 2 pași. */
export const ANA: TestUser = {
  id: 3,
  email: 'ana.popescu@student.usv.ro',
  totpSecret: 'MFRGGZDFMZTWQ2LK',
};

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

const SESSION_KEY = 'rrm.session';

function keepSession(tokens: Tokens): void {
  const session = JSON.stringify({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
  cy.on('window:before:load', (win) => {
    win.sessionStorage.setItem(SESSION_KEY, session);
  });
}

/**
 * Deschide sesiunea utilizatorului pentru testul curent. Cu `--expose apiMocks=true` (aplicația pornită
 * cu `npm run dev:mock`) folosește token-urile mock, fără backend. Dacă backend-ul nu are încă
 * autentificarea (`POST /api/auth/login` dă 404), nu face nimic: aplicația de dinainte nu cere login.
 */
export function signIn(user: TestUser): void {
  if (String(Cypress.expose('apiMocks')) === 'true') {
    keepSession({
      accessToken: `mock-access-${String(user.id)}`,
      refreshToken: `mock-refresh-${String(user.id)}`,
    });
    return;
  }
  cy.request({
    method: 'POST',
    url: '/api/auth/login',
    body: { email: user.email, password: PASSWORD },
    failOnStatusCode: false,
  }).then((login) => {
    if (login.status === 404) {
      return;
    }
    expect(login.status, 'POST /api/auth/login').to.eq(200);
    const result = login.body as { status: string; tokens?: Tokens; challengeId?: string };
    if (result.tokens !== undefined) {
      keepSession(result.tokens);
      return;
    }
    if (user.totpSecret === undefined) {
      throw new Error(`${user.email} cere verificarea în 2 pași, dar testul nu are secretul.`);
    }
    cy.task<string>('totp', user.totpSecret).then((code) => {
      cy.request<Tokens>('POST', '/api/auth/2fa/verify', {
        challengeId: result.challengeId,
        code,
      }).then((verify) => {
        keepSession(verify.body);
      });
    });
  });
}
