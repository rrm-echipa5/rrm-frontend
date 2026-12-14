import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { startMockServer } from '../../test/mockServer';
import { renderWithProviders } from '../../test/render';
import { NotificationsPage } from './NotificationsPage';

startMockServer();

describe('NotificationsPage', () => {
  it('afișează notificările utilizatorului, contorul de necitite și linkurile de navigare', async () => {
    // Andrei Rusu (2): două notificări necitite (id 2 mentenanță, id 4 cerere aprobare 1048).
    vi.stubEnv('VITE_MOCK_USER_ID', '2');
    renderWithProviders(<NotificationsPage />);

    expect(await screen.findByText('2 notificări necitite.')).toBeInTheDocument();
    expect(screen.getByText('Rezervare anulată în echipa ta')).toBeInTheDocument();
    expect(screen.getByText('Cerere nouă: Spectrometru Raman')).toBeInTheDocument();

    const approvalLink = screen.getByRole('link', { name: 'Deschide cererea' });
    expect(approvalLink).toHaveAttribute('href', '/approvals/1048');
    const reservationLink = screen.getByRole('link', { name: 'Vezi rezervările' });
    expect(reservationLink).toHaveAttribute('href', '/reservations');
  });

  it('marchează o notificare ca citită și actualizează filtrul „Doar necitite”', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '2');
    const user = userEvent.setup();
    renderWithProviders(<NotificationsPage />);

    await screen.findByText('2 notificări necitite.');
    await user.click(screen.getByRole('button', { name: 'Marchează ca citită notificarea 4' }));

    expect(await screen.findByText('1 notificare necitită.')).toBeInTheDocument();

    await user.click(screen.getByLabelText('Doar necitite'));
    await waitFor(() => {
      expect(screen.queryByText('Cerere nouă: Spectrometru Raman')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Rezervare anulată în echipa ta')).toBeInTheDocument();
  });

  it('marchează toate notificările ca citite', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '2');
    const user = userEvent.setup();
    renderWithProviders(<NotificationsPage />);

    await screen.findByText('2 notificări necitite.');
    await user.click(screen.getByRole('button', { name: 'Marchează toate ca citite' }));

    expect(await screen.findByText('Toate notificările tale sunt citite.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marchează toate ca citite' })).toBeDisabled();
  });

  it('afișează starea goală pentru un utilizator fără notificări', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '1');
    renderWithProviders(<NotificationsPage />);

    expect(await screen.findByText('Nu ai încă notificări.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marchează toate ca citite' })).toBeDisabled();
  });
});
