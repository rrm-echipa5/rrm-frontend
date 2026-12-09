import { redirectTarget } from './redirect';

describe('redirectTarget', () => {
  it.each([
    ['/catalog?q=sem', '/catalog?q=sem'],
    ['/reservations/5', '/reservations/5'],
    [undefined, '/'],
    // Doar adrese din aplicație: fără redirect deschis către alt site.
    ['//evil.example', '/'],
    ['https://evil.example/', '/'],
    ['javascript:alert(1)', '/'],
    // Fără buclă înapoi la autentificare.
    ['/login', '/'],
    ['/login/2fa', '/'],
  ])('%s → %s', (from, expected) => {
    expect(redirectTarget(from)).toBe(expected);
  });
});
