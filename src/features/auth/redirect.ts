/** Starea transmisă paginii de autentificare: pagina cerută înainte de login. */
export interface RedirectState {
  from?: string;
}

/**
 * Unde ajunge utilizatorul după autentificare: pagina cerută înainte, dacă e o adresă din
 * aplicație, altfel pagina de start (dashboard-ul pe rol vine pe aceeași pagină, KAN-227).
 */
export function redirectTarget(from: string | undefined): string {
  if (from === undefined || !from.startsWith('/') || from.startsWith('//')) {
    return '/';
  }
  return from.startsWith('/login') ? '/' : from;
}
