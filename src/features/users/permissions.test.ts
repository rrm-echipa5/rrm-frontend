import type { CurrentUser } from '../../api/types';
import {
  canApprove,
  canEditResource,
  canReserve,
  canViewProjectHours,
  canViewReports,
  isTeamCoordinator,
  resourcePermissions,
} from './permissions';

function user(id: number, role: CurrentUser['role']): CurrentUser {
  return { id, name: 'Test', email: 'test@usv.ro', role, twoFactorEnabled: false, teams: [] };
}

describe('resourcePermissions', () => {
  it('urmează rolurile din rrm-api.yaml pentru adăugare, modificare și ștergere', () => {
    expect(resourcePermissions('STUDENT')).toEqual({
      canCreate: false,
      canEdit: false,
      canDelete: false,
    });
    expect(resourcePermissions('RESEARCHER').canEdit).toBe(false);
    expect(resourcePermissions('RESOURCE_ADMIN')).toEqual({
      canCreate: true,
      canEdit: true,
      canDelete: false,
    });
    expect(resourcePermissions('SYSTEM_ADMIN').canDelete).toBe(true);
  });

  it('cu rolul necunoscut lasă butoanele, iar serverul decide (403)', () => {
    expect(resourcePermissions(null)).toEqual({ canCreate: true, canEdit: true, canDelete: true });
  });
});

describe('canEditResource', () => {
  const sem = { administrator: { id: 4, name: 'Mihai Ionescu' } };

  it('administratorul de resurse modifică doar resursele pe care le administrează', () => {
    expect(canEditResource(user(4, 'RESOURCE_ADMIN'), sem)).toBe(true);
    expect(canEditResource(user(7, 'RESOURCE_ADMIN'), sem)).toBe(false);
  });

  it('administratorul de sistem modifică orice resursă, iar ceilalți niciuna', () => {
    expect(canEditResource(user(1, 'SYSTEM_ADMIN'), sem)).toBe(true);
    expect(canEditResource(user(4, 'RESEARCHER'), sem)).toBe(false);
  });

  it('cu utilizatorul necunoscut lasă formularul, iar serverul decide (403)', () => {
    expect(canEditResource(undefined, sem)).toBe(true);
  });
});

describe('canReserve', () => {
  it('lasă rezervările doar studenților și cercetătorilor, iar cu rolul necunoscut serverul decide', () => {
    expect(canReserve('STUDENT')).toBe(true);
    expect(canReserve('RESEARCHER')).toBe(true);
    expect(canReserve('RESOURCE_ADMIN')).toBe(false);
    expect(canReserve('SYSTEM_ADMIN')).toBe(false);
    expect(canReserve(null)).toBe(true);
  });
});

describe('canApprove', () => {
  it('lasă aprobările doar cercetătorilor și administratorilor de resurse', () => {
    expect(canApprove('STUDENT')).toBe(false);
    expect(canApprove('RESEARCHER')).toBe(true);
    expect(canApprove('RESOURCE_ADMIN')).toBe(true);
    expect(canApprove('SYSTEM_ADMIN')).toBe(false);
    expect(canApprove(null)).toBe(false);
  });
});

describe('rapoartele (KAN-223)', () => {
  const coordinator: CurrentUser = {
    ...user(2, 'RESEARCHER'),
    teams: [
      { id: 1, name: 'Nanomateriale', coordinator: { id: 2, name: 'Andrei Rusu' } },
      { id: 2, name: 'Calcul', coordinator: { id: 6, name: 'Radu Stan' } },
    ],
  };
  const member: CurrentUser = {
    ...user(6, 'RESEARCHER'),
    teams: [{ id: 1, name: 'Nanomateriale', coordinator: { id: 2, name: 'Andrei Rusu' } }],
  };

  it('coordonatorul e cercetătorul care conduce o echipă, nu orice membru', () => {
    expect(isTeamCoordinator(coordinator)).toBe(true);
    expect(isTeamCoordinator(member)).toBe(false);
    expect(isTeamCoordinator({ ...coordinator, role: 'STUDENT' })).toBe(false);
    expect(isTeamCoordinator(undefined)).toBe(false);
  });

  it('pagina e pentru administratori și coordonatori', () => {
    expect(canViewReports(user(1, 'SYSTEM_ADMIN'))).toBe(true);
    expect(canViewReports(user(4, 'RESOURCE_ADMIN'))).toBe(true);
    expect(canViewReports(coordinator)).toBe(true);
    expect(canViewReports(member)).toBe(false);
    expect(canViewReports(user(3, 'STUDENT'))).toBe(false);
    expect(canViewReports(undefined)).toBe(false);
  });

  it('orele pe proiecte nu sunt pentru administratorii de resurse', () => {
    expect(canViewProjectHours(user(1, 'SYSTEM_ADMIN'))).toBe(true);
    expect(canViewProjectHours(coordinator)).toBe(true);
    expect(canViewProjectHours(user(4, 'RESOURCE_ADMIN'))).toBe(false);
    expect(canViewProjectHours(member)).toBe(false);
  });
});
