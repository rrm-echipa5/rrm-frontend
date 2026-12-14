import { MantineProvider } from '@mantine/core';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { renderWithProviders } from '../test/render';
import { theme } from '../theme';
import { NotFoundPage } from './NotFoundPage';
import { RouteErrorPage } from './RouteErrorPage';

function Broken(): React.JSX.Element {
  throw new Error('chunk lipsă');
}

function renderRoutes(path: string): void {
  const router = createMemoryRouter(
    [
      {
        errorElement: <RouteErrorPage />,
        children: [
          { path: '/broken', Component: Broken },
          { path: '/ok', element: <p>Pagina bună</p> },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <MantineProvider theme={theme} env="test">
      <RouterProvider router={router} />
    </MantineProvider>,
  );
}

// KAN-239: fără ecranul implicit al React Router, în engleză.
describe('RouteErrorPage', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('arată o eroare neprinsă în română, cu reîncărcare și drum spre Acasă', async () => {
    renderRoutes('/broken');

    expect(await screen.findByRole('heading', { name: 'A apărut o eroare' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reîncarcă pagina' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Înapoi la Acasă' })).toHaveAttribute('href', '/');
    expect(screen.queryByText(/Unexpected Application Error/)).not.toBeInTheDocument();
  });

  it('arată „Pagina nu există” pentru o rută necunoscută', async () => {
    renderRoutes('/nu-exista');

    expect(await screen.findByRole('heading', { name: 'Pagina nu există' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reîncarcă pagina' })).not.toBeInTheDocument();
  });
});

describe('NotFoundPage', () => {
  it('trimite înapoi la Acasă', () => {
    renderWithProviders(<NotFoundPage />);

    expect(screen.getByRole('heading', { name: 'Pagina nu există' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Înapoi la Acasă' })).toHaveAttribute('href', '/');
  });
});
