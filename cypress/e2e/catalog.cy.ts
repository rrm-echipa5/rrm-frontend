// KAN-185: testul end-to-end pentru catalog, fișa resursei și calendar (testul KAN-179 din Testiny).
// Rulează ca Ana Popescu (3, studentă), pe datele de test din seed.sql, cu sesiunea deschisă
// prin API (`signIn`, vezi cypress/README.md).
//
// Nu folosim cy.intercept pentru așteptare: în modul mock răspunsurile vin din service worker-ul
// MSW, pe care Cypress nu îl vede. Așteptăm elementele din pagină, iar Cypress reîncearcă singur.

import { ANA, signIn } from '../support/session';

/** Miercuri, 11 noiembrie 2026, 08:00: săptămâna cu cererea 1042 a Anei pe Microscopul SEM. */
const NOW = new Date('2026-11-11T08:00:00+02:00');

/** Slotul de 30 de minute din calendar, după eticheta lui accesibilă din @mantine/schedule. */
function slot(day: string, start: string, end: string): Cypress.Chainable<JQuery> {
  return cy.get(`[aria-label="Interval 2026-11-${day} ${start}:00 - ${end}:00"]`);
}

describe('Catalogul, fișa resursei și calendarul', () => {
  beforeEach(() => {
    signIn(ANA);
    // Doar ceasul aplicației: timer-ele și animațiile merg normal.
    cy.clock(NOW, ['Date']);
  });

  it('găsește o resursă după nume și filtru, deschide fișa și alege un interval liber', () => {
    cy.visit('/catalog');

    cy.get('[aria-label="Caută resurse"]').type('microscop');
    cy.get('[data-cy="resource-card"]').should('have.length', 2);
    // Select-ul Mantine pune eticheta și pe input, și pe lista de opțiuni: dăm click pe input.
    cy.get('input[aria-label="Categorie"]').click();
    cy.get('[role="option"]').contains('Echipamente hardware').click();
    cy.location('search').should('include', 'categoryId=1');
    cy.get('[data-cy="resource-card"]').should('have.length', 2);

    cy.get('[data-cy="resource-card"]').contains('Microscop electronic SEM').click();
    cy.location('pathname').should('eq', '/catalog/7');
    cy.contains('h2', 'Microscop electronic SEM').should('be.visible');
    cy.contains('Mihai Ionescu').should('be.visible');

    // Cererea 1042 (joi, 10:00-12:00) ocupă intervalul, iar slotul nu se poate alege.
    cy.get('#calendar').scrollIntoView();
    // În calendar, nu în legenda de sub el, care are și ea textul „Rezervarea ta”.
    cy.get('#calendar [class*="Event"]').contains('Rezervarea ta').should('exist');
    slot('12', '10:00', '10:30').should('have.attr', 'data-unavailable');
    slot('12', '10:00', '10:30').click({ force: true });
    cy.get('[data-cy="selection-summary"]').should('not.contain', 'Selecția ta:');

    // Un slot liber alege intervalul de durată minimă (30 min) pentru SEM.
    slot('12', '14:00', '14:30').click();
    cy.get('[data-cy="selection-summary"]')
      .should('contain', 'Selecția ta:')
      .and('contain', 'joi, 12 noiembrie, 14:00 – 14:30 (30 min)');
  });

  it('pe telefon, catalogul și fișa se afișează fără scroll orizontal', () => {
    cy.viewport('iphone-x');
    for (const path of ['/catalog', '/catalog/7']) {
      cy.visit(path);
      cy.contains('Microscop electronic SEM').should('be.visible');
      cy.document().then((doc) => {
        expect(doc.documentElement.scrollWidth).to.be.at.most(doc.documentElement.clientWidth);
      });
    }
  });
});
