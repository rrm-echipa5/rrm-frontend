# Testele end-to-end (Cypress)

Testele din `cypress/e2e` parcurg aplicația în browser, ca un utilizator: catalogul, fișa resursei
și calendarul (KAN-185). Rulează pe aplicația pornită separat, ca studenta Ana Popescu (id 3), pe
datele de test din `seed.sql`.

## Pornire

1. Aplicația, într-un terminal:
   - cu backend-ul local: backend-ul pornit cu `RRM_DEMO_USER_ID=3`, apoi `npm run dev`;
   - fără backend: `VITE_MOCK_USER_ID=3` în `.env.mock.local`, apoi `npm run dev:mock`.
2. Testele, în alt terminal:
   - `npm run cy:run` – toate testele, fără fereastră (rezultatul în terminal);
   - `npm run cy:open` – fereastra Cypress, pentru a urmări pașii.

La prima rulare, `npm ci` descarcă și aplicația Cypress (~200 MB) în cache-ul utilizatorului.

## Data din teste

Testele fixează ceasul aplicației pe 11 noiembrie 2026 (`cy.clock`), săptămâna cu cererea 1042 a
Anei pe Microscopul SEM, ca intervalele ocupate să fie aceleași oricând se rulează.
