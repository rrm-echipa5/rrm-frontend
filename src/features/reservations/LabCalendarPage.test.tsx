import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { startMockServer } from '../../test/mockServer';
import { renderWithProviders } from '../../test/render';
import { LabCalendarPage } from './LabCalendarPage';

startMockServer();

describe('LabCalendarPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-12T09:00:00+02:00'));
    vi.stubEnv('VITE_MOCK_USER_ID', '3');
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('cere locația înainte de a afișa calendarul', () => {
    renderWithProviders(<LabCalendarPage />, { route: '/calendar' });

    expect(screen.getByText(/Scrie locația/)).toBeVisible();
  });

  it('afișează resursele din locație, una sub alta', async () => {
    renderWithProviders(<LabCalendarPage />, { route: '/calendar?location=Corp C' });

    expect(await screen.findByText('Microscop electronic SEM')).toBeVisible();
    expect(screen.getByText('Microscop electronic TEM')).toBeVisible();
    expect(screen.getByText('Sala de seminar C105')).toBeVisible();
    expect(screen.queryByText(/HPC/)).not.toBeInTheDocument();
  });

  it('filtrează resursele după categorie', async () => {
    renderWithProviders(<LabCalendarPage />, { route: '/calendar?location=Corp C&categoryId=3' });

    expect(await screen.findByText('Sala de seminar C105')).toBeVisible();
    expect(screen.queryByText('Microscop electronic SEM')).not.toBeInTheDocument();
  });

  it('alege un interval liber al unei resurse și duce la formularul cererii', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LabCalendarPage />, { route: '/calendar?location=Corp C&categoryId=1' });
    await screen.findByText('Microscop electronic SEM');

    await user.click(
      screen.getByRole('button', { name: /^Interval Microscop electronic SEM 2026-11-12 14:00/ }),
    );

    expect(await screen.findByText(/joi, 12 noiembrie, 14:00 – 14:30/)).toBeVisible();
    expect(document.querySelector('[data-cy="lab-selected-resource"]')).toHaveTextContent(
      'Microscop electronic SEM',
    );
    const link = screen.getByRole('link', { name: 'Continuă cu cererea' });
    const target = new URL(link.getAttribute('href') ?? '', 'http://localhost');
    expect(target.pathname).toBe('/catalog/7/request');
    expect(new Date(target.searchParams.get('start') ?? '')).toEqual(
      new Date('2026-11-12T14:00:00+02:00'),
    );
  });

  it('pe săptămână arată intervalele ocupate pe rândul fiecărei resurse', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LabCalendarPage />, { route: '/calendar?location=Corp C' });
    await screen.findByText('Microscop electronic SEM');

    await user.click(screen.getByRole('tab', { name: 'Vizualizare pe săptămână' }));

    expect(await screen.findByRole('button', { name: 'Săptămâna următoare' })).toBeVisible();
    expect(
      (await screen.findAllByText('Rezervarea ta', { selector: '[class*="Event"] *' })).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText('Ocupat', { selector: '[class*="Event"] *' }).length,
    ).toBeGreaterThan(0);
  });

  it('spune când nu există resurse în locație', async () => {
    renderWithProviders(<LabCalendarPage />, { route: '/calendar?location=Corp Z' });

    expect(await screen.findByText(/Nu există resurse disponibile în „Corp Z”/)).toBeVisible();
  });

  it('administratorii văd calendarul fără alegerea intervalului', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '4');
    renderWithProviders(<LabCalendarPage />, { route: '/calendar?location=Corp C' });

    const row = await screen.findByText('Microscop electronic SEM');
    expect(within(document.body).queryByText(/Alege un interval liber/)).not.toBeInTheDocument();
    expect(row).toBeVisible();
  });
});
