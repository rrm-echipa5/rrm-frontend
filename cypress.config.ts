import { createHmac } from 'node:crypto';

import { defineConfig } from 'cypress';

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/** Decodează un secret TOTP scris în Base32 (RFC 4648), ca în aplicațiile de autentificare. */
function base32ToBytes(secret: string): Buffer {
  let bits = '';
  for (const char of secret.replace(/=+$/, '').toUpperCase()) {
    const value = BASE32.indexOf(char);
    if (value < 0) {
      throw new Error(`Caracter invalid în secretul TOTP: ${char}`);
    }
    bits += value.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

/** Codul TOTP de 6 cifre de acum (RFC 6238: HMAC-SHA1, pași de 30 de secunde). */
function totp(secret: string, now = Date.now()): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 1000 / 30)));
  const hmac = createHmac('sha1', base32ToBytes(secret)).update(counter).digest();
  const offset = (hmac[hmac.length - 1] ?? 0) & 0x0f;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return code.toString().padStart(6, '0');
}

// Testele end-to-end (KAN-185, KAN-183) rulează pe aplicația pornită separat, cu `npm run dev`
// (backend-ul local) sau `npm run dev:mock`; pașii sunt în cypress/README.md.
export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: false,
    // Un ecran lat, cu meniul în antet: sub 1408 px legăturile trec în panoul lateral (KAN-241).
    viewportWidth: 1440,
    viewportHeight: 900,
    video: false,
    setupNodeEvents(on) {
      // Codul din aplicația de autentificare, pentru testul verificării în 2 pași (KAN-183).
      on('task', { totp: (secret: string) => totp(secret) });
    },
  },
});
