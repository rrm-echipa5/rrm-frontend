import { screen, waitFor } from '@testing-library/react';

import { startMockServer } from '../test/mockServer';
import { renderWithProviders } from '../test/render';
import { AppLayout } from './AppLayout';

startMockServer();

describe('AppLayout', () => {
  it('arată „Rezervările mele” unui student', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '3');
    renderWithProviders(<AppLayout />);

    expect(await screen.findByRole('link', { name: 'Rezervările mele' })).toBeInTheDocument();
  });

  it.each([
    ['1', 'administratorului de sistem'],
    ['4', 'administratorului de resurse'],
  ])('ascunde „Rezervările mele” pentru utilizatorul %s (%s)', async (userId) => {
    vi.stubEnv('VITE_MOCK_USER_ID', userId);
    renderWithProviders(<AppLayout />);

    await waitFor(() => {
      expect(screen.queryByRole('link', { name: 'Rezervările mele' })).not.toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: 'Catalog resurse' })).toBeInTheDocument();
  });
});
