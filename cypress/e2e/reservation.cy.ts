// KAN-184: testul end-to-end pentru cererea de rezervare și anularea ei (testul L10-E2E din
// Testiny, KAN-178). Rulează ca Ana Popescu (3, studentă), pe datele de test din seed.sql,
// cu sesiunea deschisă prin API (`signIn`, vezi cypress/README.md).
//
// În modul mock (`apiMocks=true`, folosit în CI), ceasul e fixat pe 11.11.2026 ca în catalog.cy.ts.
// Cu backend-ul real, nu fixăm ceasul și alegem următoarea zi lucrătoare din viitor, ca serverul
// să nu respingă cererea cu 422 INTERVAL_IN_PAST.

import { ANA, signIn } from '../support/session';

/** Miercuri, 11 noiembrie 2026, 08:00: săptămâna de referință a datelor mock. */
const MOCK_NOW = new Date('2026-11-11T08:00:00+02:00');
const MOCK_TARGET: TargetDay = { date: '2026-11-12', nextWeek: false };
const RAMAN_ID = 12;

interface TargetDay {
  date: string;
  nextWeek: boolean;
}

function isMockMode(): boolean {
  return String(Cypress.expose('apiMocks')) === 'true';
}

function formatLocalDate(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Următoarea zi lucrătoare după `now` (luni–vineri) și dacă trebuie mutată săptămâna. */
function nextWorkingDay(now: Date): TargetDay {
  const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  while (candidate.getDay() === 0 || candidate.getDay() === 6) {
    candidate.setDate(candidate.getDate() + 1);
  }
  const dayOfWeek = now.getDay();
  return {
    date: formatLocalDate(candidate),
    // Calendarul începe luni: de vineri până duminică, următoarea zi lucrătoare e săptămâna viitoare.
    nextWeek: dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0,
  };
}

function slot(date: string, start: string, end: string): Cypress.Chainable<JQuery> {
  return cy.get(`[aria-label="Interval ${date} ${start}:00 - ${end}:00"]`);
}

describe('Cererea de rezervare și anularea ei', () => {
  beforeEach(() => {
    signIn(ANA);
    if (isMockMode()) {
      cy.clock(MOCK_NOW, ['Date']);
    }
  });

  it('trimite o cerere pentru un interval liber, o găsește în Rezervările mele și o anulează', () => {
    const target = isMockMode() ? MOCK_TARGET : nextWorkingDay(new Date());

    cy.visit(`/catalog/${String(RAMAN_ID)}`);
    cy.contains('h2', 'Spectrometru Raman').should('be.visible');

    cy.get('#calendar').scrollIntoView();
    if (target.nextWeek) {
      cy.get('#calendar [aria-label="Săptămâna următoare"]').click();
    }
    cy.get('#calendar [data-static]').should('not.exist');
    // `should('not.have.attr')` yields undefined, so re-query the slot before clicking.
    slot(target.date, '14:00', '14:30').should('not.have.attr', 'data-unavailable');
    slot(target.date, '14:00', '14:30').click();
    cy.get('[data-cy="selection-summary"]')
      .should('contain', '14:00 – 14:30 (30 min)')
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
