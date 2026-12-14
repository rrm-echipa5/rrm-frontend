import { screen, within } from '@testing-library/react';

import type { Certification, CurrentUser } from '../../api/types';
import { jsonResponse, renderWithProviders } from '../../test/render';
import { mockApi } from '../teams/teamTestData';
import { ProfilePage } from './ProfilePage';

const ANA: CurrentUser = {
  id: 3,
  name: 'Ana Popescu',
  email: 'ana.popescu@student.usv.ro',
  role: 'STUDENT',
  twoFactorEnabled: true,
  teams: [],
};

function certification(
  id: number,
  resource: string,
  status: Certification['status'],
  expiresAt: string | null,
): Certification {
  return {
    id,
    user: { id: 3, name: 'Ana Popescu' },
    resource: { id: id + 6, name: resource },
    level: 2,
    status,
    grantedAt: '2026-10-01T07:00:00Z',
    grantedBy: { id: 4, name: 'Mihai Ionescu' },
    expiresAt,
  };
}

describe('ProfilePage', () => {
  it('arată datele contului și certificările, cu starea fiecăreia', async () => {
    mockApi([
      ['GET', '/api/users/me', () => jsonResponse(ANA)],
      [
        'GET',
        '/api/users/me/certifications',
        () =>
          jsonResponse([
            certification(1, 'Microscop electronic SEM', 'ACTIVE', '2027-10-31'),
            certification(3, 'Microscop electronic TEM', 'REVOKED', null),
          ]),
      ],
    ]);

    renderWithProviders(<ProfilePage />);

    expect(await screen.findByRole('heading', { name: 'Ana Popescu' })).toBeInTheDocument();
    expect(screen.getByText('ana.popescu@student.usv.ro · Student')).toBeInTheDocument();
    const sem = (await screen.findByRole('link', { name: 'Microscop electronic SEM' })).closest(
      'tr',
    );
    expect(within(sem!).getByText('Validă')).toBeInTheDocument();
    const tem = screen.getByRole('link', { name: 'Microscop electronic TEM' }).closest('tr');
    expect(within(tem!).getByText('Retrasă')).toBeInTheDocument();
    expect(within(tem!).getByText('Nu expiră')).toBeInTheDocument();
  });

  it('spune când utilizatorul nu are certificări', async () => {
    mockApi([
      ['GET', '/api/users/me', () => jsonResponse(ANA)],
      ['GET', '/api/users/me/certifications', () => jsonResponse([])],
    ]);

    renderWithProviders(<ProfilePage />);

    expect(
      await screen.findByText('Nu ai încă nicio certificare pentru resurse.'),
    ).toBeInTheDocument();
  });
});
