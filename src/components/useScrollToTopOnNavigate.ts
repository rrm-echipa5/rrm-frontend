import { useEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

/**
 * La trecerea pe altă pagină din aplicație, derulează la începutul ei; fără asta, pagina nouă se
 * deschide la poziția de scroll a celei vechi (KAN-236). Nu derulează la „Înapoi”/„Înainte”
 * (`POP`), unde browserul păstrează poziția, la schimbarea doar a filtrelor din adresă sau când
 * adresa are o ancoră (`#calendar`), de care se ocupă pagina.
 */
export function useScrollToTopOnNavigate(): void {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (previousPathname.current === pathname) {
      return;
    }
    previousPathname.current = pathname;
    if (navigationType !== NavigationType.Pop && hash === '') {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash, navigationType]);
}
