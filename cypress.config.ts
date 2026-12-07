import { defineConfig } from 'cypress';

// Testele end-to-end (KAN-185) rulează pe aplicația pornită separat, cu `npm run dev` (backend-ul
// local) sau `npm run dev:mock`; pașii sunt în cypress/README.md.
export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: false,
    viewportWidth: 1280,
    viewportHeight: 900,
    video: false,
  },
});
