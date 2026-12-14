import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router';

import { useScrollToTopOnNavigate } from './useScrollToTopOnNavigate';

function Layout({ children }: { children: React.ReactNode }): React.JSX.Element {
  useScrollToTopOnNavigate();
  const navigate = useNavigate();
  return (
    <>
      <Link to="/b">Pagina B</Link>
      <Link to="/b?q=sem">Filtru</Link>
      <Link to="/c#calendar">Calendar</Link>
      <button
        type="button"
        onClick={() => {
          void navigate(-1);
        }}
      >
        Înapoi
      </button>
      {children}
    </>
  );
}

function renderApp(): void {
  render(
    <MemoryRouter initialEntries={['/a']}>
      <Layout>
        <Routes>
          <Route path="*" element={<p>Pagina</p>} />
        </Routes>
      </Layout>
    </MemoryRouter>,
  );
}

// KAN-236: pagina nouă începe sus, nu la poziția de scroll a celei vechi.
describe('useScrollToTopOnNavigate', () => {
  it('derulează sus doar la trecerea pe altă pagină', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo');
    const user = userEvent.setup();
    renderApp();
    expect(scrollTo).not.toHaveBeenCalled();

    await user.click(screen.getByRole('link', { name: 'Pagina B' }));
    expect(scrollTo).toHaveBeenCalledTimes(1);

    // Doar filtrele din adresă: aceeași pagină, scroll-ul rămâne.
    await user.click(screen.getByRole('link', { name: 'Filtru' }));
    expect(scrollTo).toHaveBeenCalledTimes(1);

    // Cu ancoră derulează pagina, la ancoră.
    await user.click(screen.getByRole('link', { name: 'Calendar' }));
    expect(scrollTo).toHaveBeenCalledTimes(1);

    // „Înapoi” lasă browserul să păstreze poziția.
    await user.click(screen.getByRole('button', { name: 'Înapoi' }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
