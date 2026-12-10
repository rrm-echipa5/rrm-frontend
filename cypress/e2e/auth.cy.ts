// KAN-183: testul end-to-end pentru autentificare, roluri și logout (testul KAN-177 din Testiny).
// Rulează pe aplicația pornită cu `npm run dev` și backend-ul real (portul 8080), pe datele de test
// din seed.sql; parola tuturor conturilor de test este cea publică din seed.sql.
//
// Conturile folosite:
// - Mihai Ionescu (4), RESOURCE_ADMIN, fără verificare în 2 pași: are acces la pagina „Resurse”;
// - Ioana Dumitru (5), STUDENT, fără verificare în 2 pași: pagina „Resurse” îi este refuzată;
// - Ana Popescu (3), STUDENT, cu verificare în 2 pași (secretul TOTP public din seed.sql).
//
// Așteptăm cererile reale către backend cu cy.intercept, nu cu cy.wait cu timp fix.

const PASSWORD = 'Test-RRM-2026!';
const MIHAI = 'mihai.ionescu@usv.ro';
const IOANA = 'ioana.dumitru@student.usv.ro';
const ANA = 'ana.popescu@student.usv.ro';
/** Secretul TOTP al Anei din seed.sql (date de test publice). */
const ANA_TOTP_SECRET = 'MFRGGZDFMZTWQ2LK';

/** Completează formularul de login și așteaptă răspunsul backend-ului. */
function login(email: string, password = PASSWORD): void {
  cy.intercept('POST', '/api/auth/login').as('login');
  cy.visit('/login');
  cy.get('[data-cy="login-email"]').type(email);
  cy.get('[data-cy="login-password"]').type(password, { log: false });
  cy.get('[data-cy="login-submit"]').click();
  cy.wait('@login');
}

/** Iese din aplicație cu butonul „Ieșire” și verifică întoarcerea la autentificare. */
function logout(): void {
  cy.intercept('POST', '/api/auth/logout').as('logout');
  cy.get('[data-cy="logout"]').click();
  cy.wait('@logout').its('response.statusCode').should('eq', 204);
  cy.location('pathname').should('eq', '/login');
}

describe('Autentificare, roluri și logout', () => {
  it('fără sesiune, pagina de administrare trimite la autentificare', () => {
    cy.visit('/resources');

    cy.location('pathname').should('eq', '/login');
    cy.get('[data-cy="login-form"]').should('be.visible');
  });

  it('cu parola greșită afișează mesajul primit de la API și nu deschide sesiunea', () => {
    login(MIHAI, 'Parola-Gresita-1');

    cy.get('@login').its('response.statusCode').should('eq', 401);
    cy.get('[data-cy="login-error"]').should('contain', 'E-mailul sau parola nu sunt corecte.');
    cy.location('pathname').should('eq', '/login');
  });

  it('administratorul de resursă: login → profil → pagina de administrare → logout', () => {
    login(MIHAI);

    cy.get('@login').its('response.statusCode').should('eq', 200);
    cy.get('[data-cy="current-user"]')
      .should('contain', 'Mihai Ionescu')
      .and('contain', 'Administrator resursă');

    cy.intercept('GET', '/api/resources*').as('resources');
    cy.get('[data-cy="nav-resources"]').click();
    cy.wait('@resources').its('response.statusCode').should('eq', 200);
    cy.location('pathname').should('eq', '/resources');
    cy.contains('h2', 'Resurse').should('be.visible');
    cy.get('[data-cy="access-denied"]').should('not.exist');

    logout();
    // După logout, sesiunea nu mai deschide paginile protejate.
    cy.visit('/resources');
    cy.location('pathname').should('eq', '/login');
  });

  it('studentul: login → profil → pagina de administrare refuzată → logout', () => {
    login(IOANA);

    cy.get('@login').its('response.statusCode').should('eq', 200);
    cy.get('[data-cy="current-user"]').should('contain', 'Ioana Dumitru').and('contain', 'Student');
    cy.get('[data-cy="nav-resources"]').should('not.exist');

    cy.visit('/resources');
    cy.get('[data-cy="access-denied"]').should('be.visible');

    logout();
  });

  it('cu verificarea în 2 pași, intră după codul TOTP corect', () => {
    login(ANA);

    cy.get('@login').its('response.body.status').should('eq', 'TWO_FACTOR_REQUIRED');
    cy.location('pathname').should('eq', '/login/2fa');

    cy.intercept('POST', '/api/auth/2fa/verify').as('verify');
    cy.task<string>('totp', ANA_TOTP_SECRET).then((code) => {
      cy.get('[data-cy="totp-code"]').type(code);
    });
    cy.get('[data-cy="totp-submit"]').click();
    cy.wait('@verify').its('response.statusCode').should('eq', 200);
    cy.get('[data-cy="current-user"]').should('contain', 'Ana Popescu');

    logout();
  });
});
