// KAN-184: testul end-to-end pentru cererea de rezervare și anularea ei (testul L10-E2E din
// Testiny, KAN-178). Rulează ca Ana Popescu (3, studentă), pe datele de test din seed.sql,
// cu sesiunea deschisă prin API (compatibil atât cu backend-ul real + 2FA, cât și cu modul mock).

export {};

/** Miercuri, 11 noiembrie 2026, 08:00, aceeași săptămână ca în catalog.cy.ts. */
const NOW = new Date('2026-11-11T08:00:00+02:00');
const RAMAN_ID = 12;
const SESSION_KEY = 'rrm.session';
const ANA_EMAIL = 'ana.popescu@student.usv.ro';
const ANA_PASSWORD = 'Test-RRM-2026!';
const ANA_TOTP_SECRET = 'MFRGGZDFMZTWQ2LK';
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

function decodeBase32(secret: string): Uint8Array<ArrayBuffer> {
  const cleaned = secret.replace(/=+$/, '').toUpperCase();
  const bytes: number[] = [];
  let bits = 0;
  let value = 0;
  for (const char of cleaned) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) {
      continue;
    }
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  const buffer = new ArrayBuffer(bytes.length);
  new Uint8Array(buffer).set(bytes);
  return new Uint8Array(buffer);
}

async function computeTotp(secret: string): Promise<string> {
  const counter = Math.floor(Date.now() / 30_000);
  const counterBytes = new Uint8Array(8);
  new DataView(counterBytes.buffer).setUint32(4, counter, false);
  const key = await crypto.subtle.importKey(
    'raw',
    decodeBase32(secret),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, counterBytes));
  const offset = (digest[digest.length - 1] ?? 0) & 0x0f;
  const binary =
    (((digest[offset] ?? 0) & 0x7f) << 24) |
    (((digest[offset + 1] ?? 0) & 0xff) << 16) |
    (((digest[offset + 2] ?? 0) & 0xff) << 8) |
    ((digest[offset + 3] ?? 0) & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

function keepSession(tokens: Tokens): void {
  const session = JSON.stringify({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
  cy.on('window:before:load', (win) => {
    win.sessionStorage.setItem(SESSION_KEY, session);
  });
}

function signInAsAna(): void {
  if (String(Cypress.expose('apiMocks')) === 'true') {
    keepSession({ accessToken: 'mock-access-3', refreshToken: 'mock-refresh-3' });
    return;
  }
  cy.request({
    method: 'POST',
    url: '/api/auth/login',
    body: { email: ANA_EMAIL, password: ANA_PASSWORD },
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
    cy.wrap(computeTotp(ANA_TOTP_SECRET)).then((code) => {
      cy.request<Tokens>('POST', '/api/auth/2fa/verify', {
        challengeId: result.challengeId,
        code,
      }).then((verify) => {
        keepSession(verify.body);
      });
    });
  });
}

function slot(day: string, start: string, end: string): Cypress.Chainable<JQuery> {
  return cy.get(`[aria-label="Interval 2026-11-${day} ${start}:00 - ${end}:00"]`);
}

describe('Cererea de rezervare și anularea ei', () => {
  beforeEach(() => {
    signInAsAna();
    cy.clock(NOW, ['Date']);
  });

  it('trimite o cerere pentru un interval liber, o găsește în Rezervările mele și o anulează', () => {
    cy.visit(`/catalog/${String(RAMAN_ID)}`);
    cy.contains('h2', 'Spectrometru Raman').should('be.visible');

    cy.get('#calendar').scrollIntoView();
    slot('12', '14:00', '14:30').click();
    cy.get('[data-cy="selection-summary"]')
      .should('contain', 'joi, 12 noiembrie, 14:00 – 14:30 (30 min)')
      .contains('a', 'Continuă cu cererea')
      .click();

    cy.location('pathname').should('eq', `/catalog/${String(RAMAN_ID)}/request`);
    cy.get('input[placeholder="Alege proiectul"]').click();
    cy.get('[role="option"]').contains('Filme subțiri de ZnO').click();
    cy.contains('label', 'Scopul utilizării')
      .parent()
      .find('textarea')
      .type('Test Cypress KAN-184');
    cy.contains('label', 'Am citit regulile de utilizare ale resursei').click();
    cy.contains('button', 'Trimite cererea').should('be.enabled').click();

    cy.contains('h2', 'Cererea a fost trimisă').should('be.visible');
    cy.contains('În așteptare').should('be.visible');
    cy.location('pathname')
      .should('match', /^\/reservations\/\d+\/sent$/)
      .then((path) => {
        const id = path.split('/')[2] ?? '';
        cy.contains('a', 'Vezi rezervările mele').click();
        cy.contains('h2', 'Rezervările mele').should('be.visible');

        cy.get(`[aria-label="Anulează rezervarea ${id}"]`)
          .closest('tr')
          .should('contain', 'Spectrometru Raman')
          .and('contain', 'În așteptare');

        cy.get(`[aria-label="Anulează rezervarea ${id}"]`).click();
        cy.get('[role="dialog"]').within(() => {
          cy.contains('label', 'Motivul (opțional)').parent().find('textarea').type('Test Cypress');
          cy.contains('button', 'Anulează rezervarea').click();
        });
        cy.get('[role="dialog"]').should('not.exist');

        cy.get(`[aria-label="Detalii rezervarea ${id}"]`)
          .closest('tr')
          .should('contain', 'Anulată')
          .and('not.contain', 'În așteptare');
        cy.get(`[aria-label="Anulează rezervarea ${id}"]`).should('not.exist');
      });
  });
});
