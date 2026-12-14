import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { mockServer, startMockServer } from '../../test/mockServer';
import { renderWithProviders } from '../../test/render';
import { MyReservationsPage } from './MyReservationsPage';

startMockServer();

function rowOf(resourceName: string, interval: RegExp): HTMLElement {
  const row = screen
    .getAllByRole('row')
    .find(
      (candidate) =>
        within(candidate).queryByText(resourceName) !== null &&
        interval.test(candidate.textContent),
    );
  if (row === undefined) {
    throw new Error(`Rândul pentru ${resourceName} lipsește.`);
  }
  return row;
}

describe('MyReservationsPage', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    // Ana Popescu (studentă): rezervările 1040, 1041, 1042, 1044 și 1047 din datele de test.
    vi.stubEnv('VITE_MOCK_USER_ID', '3');
  });

  it('arată rezervările cu statusurile colorate și numărul din fiecare filtru', async () => {
    renderWithProviders(<MyReservationsPage />);

    expect(await screen.findByRole('radio', { name: 'Toate (5)' })).toBeInTheDocument();
    await screen.findByText('Spectrometru Raman');
    const pending = rowOf('Microscop electronic SEM', /12 noiembrie/);
    expect(within(pending).getByText('În așteptare')).toBeInTheDocument();
    expect(within(pending).getByText('Nanostructuri pentru senzori de gaz')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Active (1)' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Istoric (4)' })).toBeInTheDocument();
    expect(screen.getByText('Anulată automat')).toBeInTheDocument();
  });

  it('filtrează doar rezervările active', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MyReservationsPage />);
    await screen.findByText('Spectrometru Raman');

    await user.click(screen.getByRole('radio', { name: /^Active/ }));

    await waitFor(() => {
      expect(screen.queryByText('Spectrometru Raman')).not.toBeInTheDocument();
    });
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });

  it('deschide detaliile cu istoricul aprobărilor', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MyReservationsPage />);

    await user.click(await screen.findByRole('button', { name: 'Detalii rezervarea 1042' }));

    const drawer = await screen.findByRole('dialog', { name: 'Rezervarea 1042' });
    expect(
      await within(drawer).findByText('Aprobată de Andrei Rusu (coordonatorul echipei)'),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByText('Așteaptă avizul administratorului resursei'),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByText('Imagini SEM pentru probele de ZnO depuse în octombrie.'),
    ).toBeInTheDocument();
  });

  it('anulează o cerere cu motiv, iar rezervarea apare anulată', async () => {
    // Cu o zi înainte de cererea 1042 (12.11.2026, 10:00), cât se mai poate anula.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-11T12:00:00+02:00'));
    vi.stubEnv('VITE_MOCK_NOW', '2026-11-11T12:00:00+02:00');
    const user = userEvent.setup();
    renderWithProviders(<MyReservationsPage />);

    await user.click(await screen.findByRole('button', { name: 'Anulează rezervarea 1042' }));
    const dialog = await screen.findByRole('dialog', { name: 'Anulezi rezervarea?' });
    await user.type(within(dialog).getByLabelText(/Motivul/), 'Proba nu este gata.');
    await user.click(within(dialog).getByRole('button', { name: 'Anulează rezervarea' }));

    expect(
      await screen.findByText('Rezervarea pentru „Microscop electronic SEM” a fost anulată.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /^Anulează rezervarea/ }),
      ).not.toBeInTheDocument();
    });
    expect(await screen.findByRole('radio', { name: 'Active (0)' })).toBeInTheDocument();
  });

  it('nu mai arată anularea după începutul rezervării (KAN-249)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-12T10:30:00+02:00'));
    renderWithProviders(<MyReservationsPage />);

    await screen.findByRole('button', { name: 'Detalii rezervarea 1042' });
    expect(
      screen.queryByRole('button', { name: 'Anulează rezervarea 1042' }),
    ).not.toBeInTheDocument();
  });

  it('arată mesajul serverului pentru un rol fără rezervări proprii, după o singură cerere', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '4');
    const requests: string[] = [];
    const record = ({ request }: { request: Request }): void => {
      requests.push(request.url);
    };
    mockServer.events.on('request:start', record);
    renderWithProviders(<MyReservationsPage />);

    expect(
      await screen.findByText('Doar studenții și cercetătorii au rezervări proprii.'),
    ).toBeInTheDocument();
    mockServer.events.removeListener('request:start', record);
    // Numerele din filtre nu se mai cer după ce lista a dat 403.
    expect(requests.filter((url) => url.includes('/api/users/me/reservations'))).toHaveLength(1);
  });

  it('efectuează check-in WEB și apoi check-out pentru o rezervare confirmată', async () => {
    // Andrei Rusu (2): rezervarea 1046 este CONFIRMED pe Microscop electronic SEM, 13.11, 09:00.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-13T09:05:00+02:00'));
    vi.stubEnv('VITE_MOCK_USER_ID', '2');
    const user = userEvent.setup();
    renderWithProviders(<MyReservationsPage />);

    await user.click(await screen.findByRole('button', { name: 'Check-in rezervarea 1046' }));
    const dialog = await screen.findByRole('dialog', { name: 'Check-in rezervare' });
    await user.click(within(dialog).getByRole('button', { name: 'Confirmă check-in' }));

    expect(
      await screen.findByText('Check-in înregistrat pentru „Microscop electronic SEM”.'),
    ).toBeInTheDocument();
    const checkOutBtn = await screen.findByRole('button', { name: 'Check-out rezervarea 1046' });
    await user.click(checkOutBtn);

    expect(
      await screen.findByText('Check-out înregistrat pentru „Microscop electronic SEM”.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: 'Check-out rezervarea 1046' }),
      ).not.toBeInTheDocument();
    });
  });

  it('arată check-in-ul doar de la începutul rezervării (KAN-253)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-13T07:30:00+02:00'));
    vi.stubEnv('VITE_MOCK_USER_ID', '2');
    renderWithProviders(<MyReservationsPage />);

    expect(await screen.findByText('Check-in de la 09:00')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Check-in rezervarea 1046' }),
    ).not.toBeInTheDocument();
  });

  it('ascunde check-in-ul după sfârșitul rezervării (KAN-253)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-13T11:30:00+02:00'));
    vi.stubEnv('VITE_MOCK_USER_ID', '2');
    renderWithProviders(<MyReservationsPage />);

    await screen.findByRole('button', { name: 'Detalii rezervarea 1046' });
    expect(
      screen.queryByRole('button', { name: 'Check-in rezervarea 1046' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Check-in de la/)).not.toBeInTheDocument();
  });

  it('afișează eroarea serverului la cod QR greșit pentru check-in', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-13T09:05:00+02:00'));
    vi.stubEnv('VITE_MOCK_USER_ID', '2');
    const user = userEvent.setup();
    renderWithProviders(<MyReservationsPage />);

    await user.click(await screen.findByRole('button', { name: 'Check-in rezervarea 1046' }));
    const dialog = await screen.findByRole('dialog', { name: 'Check-in rezervare' });
    await user.click(within(dialog).getByText('Cod QR resursă'));
    await user.type(within(dialog).getByLabelText(/Codul QR/), 'COD-GRESIT');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmă check-in' }));

    expect(
      await within(dialog).findByText('Codul QR nu corespunde resursei rezervate.'),
    ).toBeInTheDocument();
  });
});
