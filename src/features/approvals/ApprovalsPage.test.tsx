import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import { mockServer, startMockServer } from '../../test/mockServer';
import { renderWithProviders } from '../../test/render';
import { ApprovalsPage } from './ApprovalsPage';

startMockServer();

describe('ApprovalsPage', () => {
  it('arată administratorului de resurse cererea 1042 cu verificările și aprobarea anterioară', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '4');
    const user = userEvent.setup();
    renderWithProviders(<ApprovalsPage />);

    expect(await screen.findByText('Microscop electronic SEM')).toBeInTheDocument();
    expect(screen.getByText('Ana Popescu')).toBeInTheDocument();
    expect(screen.getByText('Eligibilă')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Analizează cererea 1042' }));
    const drawer = await screen.findByRole('dialog', { name: 'Cererea #1042' });
    expect(await within(drawer).findByText('Resursa este activă')).toBeInTheDocument();
    expect(
      within(drawer).getByText('Aprobată de Andrei Rusu (coordonatorul echipei)'),
    ).toBeInTheDocument();
    expect(within(drawer).getByRole('button', { name: 'Aprobă cererea' })).toBeEnabled();
  });

  it('aprobă cererea 1042, arată confirmarea și o scoate din listă', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '4');
    const user = userEvent.setup();
    renderWithProviders(<ApprovalsPage />);

    await user.click(await screen.findByRole('button', { name: 'Analizează cererea 1042' }));
    const drawer = await screen.findByRole('dialog', { name: 'Cererea #1042' });
    await user.type(within(drawer).getByLabelText(/Comentariu aprobare/), 'Aviz acordat.');
    await user.click(within(drawer).getByRole('button', { name: 'Aprobă cererea' }));

    expect(
      await screen.findByText('Cererea #1042 pentru „Microscop electronic SEM” a fost confirmată.'),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Nu există cereri care așteaptă decizia ta.'),
    ).toBeInTheDocument();
  });

  it('coordonatorul vede cererea 1048 și o poate respinge doar cu motiv de cel puțin 3 caractere', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '2');
    const user = userEvent.setup();
    renderWithProviders(<ApprovalsPage />);

    expect(await screen.findByText('Spectrometru Raman')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Analizează cererea 1048' }));
    const drawer = await screen.findByRole('dialog', { name: 'Cererea #1048' });

    await user.click(within(drawer).getByRole('button', { name: 'Respinge' }));
    const confirmBtn = within(drawer).getByRole('button', { name: 'Confirmă respingerea' });
    expect(confirmBtn).toBeDisabled();

    const reasonInput = within(drawer).getByLabelText(/Motivul respingerii/);
    await user.type(reasonInput, 'Nu');
    expect(confirmBtn).toBeDisabled();

    await user.type(reasonInput, ' avem probe pregătite.');
    expect(confirmBtn).toBeEnabled();
    await user.click(confirmBtn);

    expect(
      await screen.findByText('Cererea #1048 pentru „Spectrometru Raman” a fost respinsă.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('Spectrometru Raman')).not.toBeInTheDocument();
    });
  });

  it('dezactivează butonul de aprobare când verificările automate blochează cererea', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '4');
    mockServer.use(
      http.get('/api/approval-requests/1042', () =>
        HttpResponse.json({
          reservationId: 1042,
          resource: { id: 7, name: 'Microscop electronic SEM' },
          requester: { id: 3, name: 'Ana Popescu' },
          project: {
            id: 1,
            title: 'Nanostructuri pentru senzori de gaz',
            team: { id: 1, name: 'Laboratorul de Nanomateriale' },
            budgetHours: 120,
            usedHours: 119,
            remainingHours: 1,
          },
          start: '2026-11-12T10:00:00+02:00',
          end: '2026-11-12T12:00:00+02:00',
          hours: 2,
          purpose: 'Imagini SEM.',
          status: 'PENDING_ADMIN',
          approvalFlow: 'COORDINATOR_AND_ADMIN',
          stage: 'RESOURCE_ADMIN',
          createdAt: '2026-11-06T18:40:00+02:00',
          previousApprovals: [],
          checks: {
            resourceActive: true,
            certificationValid: true,
            requiredCertificationLevel: 2,
            requesterCertificationLevel: 2,
            projectMember: true,
            budgetSufficient: false,
            remainingHours: 1,
            canApprove: false,
            blockingCodes: ['BUDGET_EXCEEDED'],
          },
        }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<ApprovalsPage />);

    await user.click(await screen.findByRole('button', { name: 'Analizează cererea 1042' }));
    const drawer = await screen.findByRole('dialog', { name: 'Cererea #1042' });
    expect(await within(drawer).findByText('Cererea nu poate fi aprobată')).toBeInTheDocument();
    expect(within(drawer).getByRole('button', { name: 'Aprobă cererea' })).toBeDisabled();
    expect(within(drawer).getByRole('button', { name: 'Respinge' })).toBeEnabled();
  });

  it('afișează eroarea 409 când cererea a fost deja decisă sau anulată între timp', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '4');
    mockServer.use(
      http.post('/api/reservations/1042/approve', () =>
        HttpResponse.json(
          {
            type: 'about:blank',
            title: 'Conflict',
            status: 409,
            code: 'INVALID_STATE',
            detail: 'Cererea are statusul CANCELLED și nu mai așteaptă o decizie.',
          },
          { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<ApprovalsPage />);

    await user.click(await screen.findByRole('button', { name: 'Analizează cererea 1042' }));
    const drawer = await screen.findByRole('dialog', { name: 'Cererea #1042' });
    await user.click(within(drawer).getByRole('button', { name: 'Aprobă cererea' }));

    expect(await within(drawer).findByText('Cererea nu mai este în așteptare')).toBeInTheDocument();
    expect(
      within(drawer).getByText('Cererea are statusul CANCELLED și nu mai așteaptă o decizie.'),
    ).toBeInTheDocument();
  });

  it('afișează eroarea 422 dacă o regulă eșuează la momentul aprobării', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '4');
    mockServer.use(
      http.post('/api/reservations/1042/approve', () =>
        HttpResponse.json(
          {
            type: 'about:blank',
            title: 'Unprocessable Entity',
            status: 422,
            code: 'CERTIFICATION_MISSING',
            detail: 'Solicitantul nu mai are certificarea cerută.',
          },
          { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<ApprovalsPage />);

    await user.click(await screen.findByRole('button', { name: 'Analizează cererea 1042' }));
    const drawer = await screen.findByRole('dialog', { name: 'Cererea #1042' });
    await user.click(within(drawer).getByRole('button', { name: 'Aprobă cererea' }));

    expect(await within(drawer).findByText('Aprobarea este blocată de reguli')).toBeInTheDocument();
    expect(
      within(drawer).getByText('Solicitantul nu mai are certificarea cerută.'),
    ).toBeInTheDocument();
  });

  it('afișează mesajul serverului (403) pentru un student', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '3');
    renderWithProviders(<ApprovalsPage />);

    expect(
      await screen.findByText('Doar coordonatorii și administratorii de resurse aprobă cereri.'),
    ).toBeInTheDocument();
  });
});
