import { notifications } from '@mantine/notifications';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { startMockServer } from '../../test/mockServer';
import { renderWithProviders } from '../../test/render';
import { ResourceDetailPage } from './ResourceDetailPage';

startMockServer();

function renderDetail(resourceId: number | string, hash = ''): void {
  renderWithProviders(
    <Routes>
      <Route path="/catalog/:resourceId" element={<ResourceDetailPage />} />
    </Routes>,
    { route: `/catalog/${String(resourceId)}${hash}` },
  );
}

/** Cardul care conține titlul dat. */
function card(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title });
  const element = heading.closest<HTMLElement>('.mantine-Card-root');
  if (element === null) {
    throw new Error(`Cardul „${title}” lipsește.`);
  }
  return element;
}

describe('ResourceDetailPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-16T12:00:00+02:00'));
  });
  afterEach(() => {
    vi.useRealTimers();
    // Store-ul notificărilor Mantine e global: o notificare rămasă ar apărea și în testul următor.
    act(() => {
      notifications.clean();
    });
  });

  it('afișează specificațiile, administratorul și manualele resursei', async () => {
    renderDetail(7);

    expect(await screen.findByRole('heading', { name: 'Microscop electronic SEM' })).toBeVisible();
    const overview = card('Specificații');
    expect(within(overview).getByText('Mihai Ionescu')).toBeInTheDocument();
    expect(within(overview).getByText('EDS Oxford Ultim Max 65')).toBeInTheDocument();
    // Manualul se descarcă prin API, cu token-ul sesiunii, nu printr-un link simplu.
    const manual = within(overview).getByRole('button', { name: /Manual de utilizare SEM/ });
    expect(within(manual).getByText('2,4 MB')).toBeInTheDocument();
  });

  it('descarcă manualul prin API și anunță când conținutul lipsește', async () => {
    const user = userEvent.setup();
    renderDetail(7);

    await screen.findByRole('heading', { name: 'Microscop electronic SEM' });
    await user.click(screen.getByRole('button', { name: /Manual de utilizare SEM/ }));

    // Datele mock au doar metadatele fișierelor, ca `db/seed.sql`: răspunsul e 404.
    expect(
      await screen.findByText('Manualul „Manual de utilizare SEM” nu s-a putut descărca'),
    ).toBeInTheDocument();
  });

  it('afișează regulile de utilizare și cele două etape de aprobare', async () => {
    renderDetail(7);

    await screen.findByRole('heading', { name: 'Microscop electronic SEM' });
    const rules = card('Reguli de utilizare');
    expect(within(rules).getByText('30 min – 4 h')).toBeInTheDocument();
    expect(within(rules).getByText('15 min')).toBeInTheDocument();
    expect(within(rules).getByText('Nivel 2')).toBeInTheDocument();
    expect(within(rules).getByText('Coordonator')).toBeInTheDocument();
    expect(within(rules).getByText('Administrator Resursă')).toBeInTheDocument();
  });

  it('afișează certificarea valabilă a utilizatorului curent', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '3'); // Ana Popescu, studentă certificată pentru SEM
    renderDetail(7);

    await screen.findByRole('heading', { name: 'Microscop electronic SEM' });
    const certification = card('Certificarea ta');
    expect(await within(certification).findByText('Validă')).toBeInTheDocument();
    expect(
      within(certification).getByText('Nivel 2 · valabilă până la 31 octombrie 2027'),
    ).toBeInTheDocument();
  });

  it('spune când utilizatorul nu are certificarea cerută', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '3');
    renderDetail(9);

    await screen.findByRole('heading', { name: 'Microscop electronic TEM' });
    expect(
      await screen.findByText('Nu ai certificare pentru această resursă; este cerut nivelul 3.'),
    ).toBeInTheDocument();
  });

  it('anunță calibrarea programată a microscopului SEM', async () => {
    renderDetail(7);

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('Calibrare programată')).toBeInTheDocument();
    expect(within(alert).getByText(/Calibrarea anuală a detectorului EDS/)).toBeInTheDocument();
  });

  it('în timpul calibrării, resursa apare în mentenanță și nu poate fi rezervată', async () => {
    vi.setSystemTime(new Date('2026-11-20T10:00:00+02:00'));
    vi.stubEnv('VITE_MOCK_USER_ID', '3');
    renderDetail(7);

    await screen.findByRole('heading', { name: 'Microscop electronic SEM' });
    expect(screen.getAllByText('În mentenanță')[0]).toBeInTheDocument();
    expect(screen.getByText('Calibrare în curs')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Solicită rezervare' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('nu arată cererea de rezervare unui administrator, care nu are rezervări proprii', async () => {
    // Utilizatorul implicit al mock-ului: Mihai Ionescu, administrator de resurse.
    renderDetail(7);

    await screen.findByRole('heading', { name: 'Microscop electronic SEM' });
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Solicită rezervare' })).not.toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: 'Vezi calendarul' })).toBeInTheDocument();
  });

  it('derulează la calendar când adresa are #calendar, după ce fișa s-a încărcat', async () => {
    const scrolled: Element[] = [];
    vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(function (
      this: HTMLElement,
    ) {
      scrolled.push(this);
    });
    renderDetail(7, '#calendar');

    await screen.findByRole('heading', { name: 'Calendar disponibilitate' });
    expect(scrolled.map((element) => element.id)).toContain('calendar');
  });

  it('afișează eroarea din API pentru o resursă care nu există', async () => {
    renderDetail(99);

    expect(await screen.findByText('Resursa 99 nu există.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Înapoi la catalog' })).toHaveAttribute(
      'href',
      '/catalog',
    );
  });
});
