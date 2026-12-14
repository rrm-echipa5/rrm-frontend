# Testele end-to-end (Cypress)

Testele din `cypress/e2e` parcurg aplicația în browser, ca un utilizator: catalogul, fișa resursei
și calendarul (KAN-185), plus autentificarea (KAN-183). Rulează pe aplicația pornită separat, ca studenta Ana Popescu (id 3), pe
datele de test din `seed.sql`.

## Pornire

1. Aplicația, într-un terminal:
   - cu backend-ul local: backend-ul pornit (cu baza de date din `seed.sql`), apoi `npm run dev`;
   - fără backend: `npm run dev:mock`, iar testele cu `npm run cy:run -- --expose apiMocks=true`.
2. Testele, în alt terminal:
   - `npm run cy:run` – toate testele, fără fereastră (rezultatul în terminal);
   - `npm run cy:open` – fereastra Cypress, pentru a urmări pașii.

La prima rulare, `npm ci` descarcă și aplicația Cypress (~200 MB) în cache-ul utilizatorului.

## Autentificarea

`auth.cy.ts` (KAN-183) verifică formularul de login, verificarea în 2 pași, meniul pe rol și
ieșirea, cu conturile din `seed.sql` (parola `Test-RRM-2026!`). Codul TOTP al Anei se calculează
în Cypress (`cy.task('totp')`, din `cypress.config.ts`) cu secretul ei din seed.

Celelalte teste încep direct cu sesiunea deschisă: `signIn()` din `cypress/support/session.ts`
cere token-urile prin API și le pune în `sessionStorage`, ca după un login reușit. Pe un backend
fără autentificare (`POST /api/auth/login` dă 404) pasul nu face nimic.

## Data din teste

Testele fixează ceasul aplicației pe 11 noiembrie 2026 (`cy.clock`), săptămâna cu cererea 1042 a
Anei pe Microscopul SEM, ca intervalele ocupate să fie aceleași oricând se rulează.
