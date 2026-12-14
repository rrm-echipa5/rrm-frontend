import type { CurrentUser } from '../../api/types';
import { canApprove, canEditResource, canReserve, resourcePermissions } from './permissions';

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
