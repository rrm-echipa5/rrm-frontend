import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { startMockServer } from '../../test/mockServer';
import { renderWithProviders } from '../../test/render';
import { SettingsPage } from './SettingsPage';

startMockServer();

function saveButton(key: string): HTMLElement {
  const button = document.querySelector<HTMLElement>(`[data-cy="setting-save-${key}"]`);
  if (button === null) {
    throw new Error(`Butonul de salvare pentru ${key} lipsește.`);
  }
  return button;
}

beforeEach(() => {
  vi.stubEnv('VITE_MOCK_USER_ID', '1');
});

describe('SettingsPage', () => {
  it('arată fiecare setare cu valoarea și unitatea ei', async () => {
    renderWithProviders(<SettingsPage />);

    expect(await screen.findByLabelText(/Remindere înainte de rezervare/)).toHaveValue('24, 1');
    expect(screen.getByLabelText(/Intervalul maxim al calendarului/)).toHaveValue('31');
    expect(screen.getByLabelText(/Rezervări în avans/)).toHaveValue('365');
    expect(screen.getAllByText('zile')).toHaveLength(3);
    expect(screen.getAllByText('minute')).toHaveLength(2);
    expect(screen.getByText('ore')).toBeInTheDocument();
  });

  it('o setare salvată rămâne după reîncărcarea paginii', async () => {
    const user = userEvent.setup();
    const first = renderWithProviders(<SettingsPage />);
    const field = await screen.findByLabelText(/Intervalul maxim al calendarului/);

    await user.clear(field);
    await user.type(field, '14');
    await user.click(saveButton('calendar.maxRangeDays'));
    expect(await screen.findByText(/a fost salvată/)).toBeInTheDocument();
    first.unmount();

    renderWithProviders(<SettingsPage />);
    expect(await screen.findByLabelText(/Intervalul maxim al calendarului/)).toHaveValue('14');
  });

  it('salvează o listă scrisă cu virgule', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SettingsPage />);
    const field = await screen.findByLabelText(/Remindere înainte de rezervare/);

    await user.clear(field);
    await user.type(field, '48, 2');
    await user.click(saveButton('reminders.hoursBefore'));

    await waitFor(() => {
      expect(screen.getByLabelText(/Remindere înainte de rezervare/)).toHaveValue('48, 2');
    });
    expect((await screen.findAllByText(/a fost salvată/)).length).toBeGreaterThan(0);
  });

  it('nu trimite o listă invalidă și arată eroarea lângă câmp', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SettingsPage />);
    const field = await screen.findByLabelText(/Remindere înainte de rezervare/);

    await user.clear(field);
    await user.type(field, '24, 0');
    await user.click(saveButton('reminders.hoursBefore'));

    expect(
      await screen.findByText('Scrie numere întregi pozitive, separate prin virgulă.'),
    ).toBeInTheDocument();
  });

  it('nu trimite o setare numerică goală', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SettingsPage />);
    const field = await screen.findByLabelText(/Intervalul maxim al calendarului/);

    await user.clear(field);
    await user.click(saveButton('calendar.maxRangeDays'));

    expect(await screen.findByText('Scrie un număr întreg pozitiv.')).toBeInTheDocument();
  });

  it('butonul de salvare e inactiv cât timp valoarea nu s-a schimbat', async () => {
    renderWithProviders(<SettingsPage />);
    await screen.findByLabelText(/Intervalul maxim al calendarului/);

    expect(saveButton('calendar.maxRangeDays')).toBeDisabled();
  });
});
