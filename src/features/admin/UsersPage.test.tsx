import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { mockServer, startMockServer } from '../../test/mockServer';
import { renderWithProviders } from '../../test/render';
import { UsersPage } from './UsersPage';

startMockServer();

beforeEach(() => {
  vi.stubEnv('VITE_MOCK_USER_ID', '1');
});

async function row(name: string): Promise<HTMLElement> {
  const cell = await within(await screen.findByRole('table')).findByText(name);
  const tableRow = cell.closest('tr');
  if (tableRow === null) {
    throw new Error(`Rândul lui ${name} lipsește.`);
  }
  return tableRow;
}

describe('UsersPage', () => {
  it('arată conturile cu rolul, starea și verificarea în 2 pași', async () => {
    renderWithProviders(<UsersPage />);

    const elena = await row('Elena Marin');
    expect(within(elena).getByText('Administrator de sistem')).toBeInTheDocument();
    expect(within(elena).getByText('Activ')).toBeInTheDocument();
    expect(within(elena).getByText('Activă')).toBeInTheDocument();
    expect(within(await row('Mihai Ionescu')).getByText('Inactivă')).toBeInTheDocument();
    expect(
      within(await row('Ana Popescu')).getByText('Laboratorul de Nanomateriale'),
    ).toBeInTheDocument();
  });

  it('caută după nume', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />);
    await row('Elena Marin');

    await user.type(screen.getByLabelText('Caută'), 'stan');

    await waitFor(() => {
      expect(screen.queryByText('Elena Marin')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Radu Stan')).toBeInTheDocument();
  });

  it('filtrează conturile după stare', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />);
    await row('Elena Marin');

    await user.click(screen.getByPlaceholderText('Toate conturile'));
    await user.click(await screen.findByRole('option', { name: 'Dezactivate' }));

    expect(await screen.findByText('Niciun cont nu corespunde căutării.')).toBeInTheDocument();
  });

  it('creează un cont, care apare în listă', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />);
    await row('Elena Marin');

    await user.click(screen.getByRole('button', { name: 'Adaugă utilizator' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Nume/), 'Maria Pavel');
    await user.type(within(dialog).getByLabelText(/E-mail/), 'maria.pavel@usv.ro');
    await user.type(within(dialog).getByLabelText(/Parola inițială/), 'parola-lunga');
    await user.click(within(dialog).getByRole('button', { name: 'Creează contul' }));

    expect(await row('Maria Pavel')).toBeInTheDocument();
    expect(await screen.findByText('Contul lui Maria Pavel a fost creat.')).toBeInTheDocument();
  });

  it('nu trimite formularul cu o parolă scurtă', async () => {
    const posts: string[] = [];
    mockServer.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') {
        posts.push(request.url);
      }
    });
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />);
    await row('Elena Marin');

    await user.click(screen.getByRole('button', { name: 'Adaugă utilizator' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Nume/), 'Maria Pavel');
    await user.type(within(dialog).getByLabelText(/E-mail/), 'maria.pavel@usv.ro');
    await user.type(within(dialog).getByLabelText(/Parola inițială/), 'scurt');
    await user.click(within(dialog).getByRole('button', { name: 'Creează contul' }));

    expect(
      await within(dialog).findByText('Parola trebuie să aibă cel puțin 8 caractere.'),
    ).toBeInTheDocument();
    expect(posts).toEqual([]);
    mockServer.events.removeAllListeners();
  });

  it('arată 409 EMAIL_EXISTS lângă câmpul de e-mail', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />);
    await row('Elena Marin');

    await user.click(screen.getByRole('button', { name: 'Adaugă utilizator' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Nume/), 'Altă Ana');
    await user.type(within(dialog).getByLabelText(/E-mail/), 'ana.popescu@student.usv.ro');
    await user.type(within(dialog).getByLabelText(/Parola inițială/), 'parola-lunga');
    const email = within(dialog).getByLabelText(/E-mail/);
    await user.click(within(dialog).getByRole('button', { name: 'Creează contul' }));

    expect(
      await within(dialog).findByText('Există deja un cont cu acest e-mail.'),
    ).toBeInTheDocument();
    expect(email).toHaveAttribute('aria-invalid', 'true');
  });

  it('schimbă rolul unui cont', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />);

    await user.click(within(await row('Ioana Dumitru')).getByLabelText('Modifică Ioana Dumitru'));
    const dialog = await screen.findByRole('dialog');
    const role = dialog.querySelector<HTMLElement>('[data-cy="user-role"]');
    if (role === null) {
      throw new Error('Câmpul Rol lipsește.');
    }
    await user.click(role);
    await user.click(await screen.findByRole('option', { name: 'Cercetător' }));
    await user.click(within(dialog).getByRole('button', { name: 'Salvează modificările' }));

    await waitFor(async () => {
      expect(within(await row('Ioana Dumitru')).getByText('Cercetător')).toBeInTheDocument();
    });
  });

  it('arată în formular explicația 422 când rolul nu se poate schimba', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />);

    await user.click(within(await row('Andrei Rusu')).getByLabelText('Modifică Andrei Rusu'));
    const dialog = await screen.findByRole('dialog');
    const role = dialog.querySelector<HTMLElement>('[data-cy="user-role"]');
    if (role === null) {
      throw new Error('Câmpul Rol lipsește.');
    }
    await user.click(role);
    await user.click(await screen.findByRole('option', { name: 'Student' }));
    await user.click(within(dialog).getByRole('button', { name: 'Salvează modificările' }));

    expect(await within(dialog).findByText(/coordonează o echipă/)).toBeInTheDocument();
    expect(within(await row('Andrei Rusu')).getByText('Cercetător')).toBeInTheDocument();
  });

  it('dezactivează un cont după confirmare', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />);

    await user.click(within(await row('Ana Popescu')).getByLabelText('Dezactivează Ana Popescu'));
    const dialog = await screen.findByRole('dialog', { name: 'Dezactivezi contul?' });
    // Textul e neutru, corect pentru orice utilizator (KAN-240).
    expect(
      within(dialog).getByText(/sesiunile deschise ale contului se închid/),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Dezactivează' }));

    await waitFor(async () => {
      expect(within(await row('Ana Popescu')).getByText('Dezactivat')).toBeInTheDocument();
    });
  });

  it('arată explicația când contul are responsabilități (422)', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />);

    await user.click(within(await row('Andrei Rusu')).getByLabelText('Dezactivează Andrei Rusu'));
    const dialog = await screen.findByRole('dialog', { name: 'Dezactivezi contul?' });
    await user.click(within(dialog).getByRole('button', { name: 'Dezactivează' }));

    expect(await within(dialog).findByText(/coordonează o echipă/)).toBeInTheDocument();
    expect(within(await row('Andrei Rusu')).getByText('Activ')).toBeInTheDocument();
  });
});
