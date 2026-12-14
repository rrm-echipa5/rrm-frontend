import type { AppSetting, Problem, UserAccount, UserAccountPage } from '../api/types';
import { startMockServer } from '../test/mockServer';

startMockServer();

beforeEach(() => {
  vi.stubEnv('VITE_MOCK_USER_ID', '1');
});

async function send<T>(method: string, path: string, body?: unknown): Promise<[number, T]> {
  const response = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return [response.status, (await response.json()) as T];
}

const ANA = {
  name: 'Ana Popescu',
  email: 'ana.popescu@student.usv.ro',
  role: 'STUDENT',
  isActive: true,
};

describe('handlerele mock pentru utilizatori', () => {
  it('filtrează după rol și stare, în ordinea numelui', async () => {
    const [, body] = await send<UserAccountPage>('GET', '/api/users?role=RESEARCHER&active=true');
    expect(body.content.map((user) => user.name)).toEqual(['Andrei Rusu', 'Radu Stan']);
    expect(body.content[0]?.twoFactorEnabled).toBe(true);
  });

  it('caută în nume și e-mail, fără să țină cont de majuscule', async () => {
    const [, body] = await send<UserAccountPage>('GET', '/api/users?q=POPA');
    expect(body.content.map((user) => user.id)).toEqual([7]);
  });

  it('pentru celelalte roluri arată doar conturile active, fără starea 2FA', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '3');
    const [, body] = await send<UserAccountPage>('GET', '/api/users?active=false');
    expect(body.content.length).toBe(7);
    expect(body.content.every((user) => user.twoFactorEnabled === null)).toBe(true);
  });

  it('creează un cont activ, fără 2FA, cu e-mailul scris cu litere mici', async () => {
    const [status, user] = await send<UserAccount>('POST', '/api/users', {
      name: ' Maria Pavel ',
      email: 'Maria.Pavel@usv.ro',
      role: 'RESEARCHER',
      password: 'parola-lunga',
    });
    expect(status).toBe(201);
    expect(user).toMatchObject({
      id: 8,
      name: 'Maria Pavel',
      email: 'maria.pavel@usv.ro',
      isActive: true,
      twoFactorEnabled: false,
    });
  });

  it('respinge un e-mail existent cu 409 EMAIL_EXISTS', async () => {
    const [status, problem] = await send<Problem>('POST', '/api/users', {
      name: 'Altă Ana',
      email: 'ANA.POPESCU@student.usv.ro',
      role: 'STUDENT',
      password: 'parola-lunga',
    });
    expect([status, problem.code]).toEqual([409, 'EMAIL_EXISTS']);
  });

  it('întoarce erorile pe câmpuri pentru o parolă scurtă și un e-mail invalid', async () => {
    const [status, problem] = await send<Problem>('POST', '/api/users', {
      name: 'Maria',
      email: 'maria',
      role: 'STUDENT',
      password: 'scurt',
    });
    expect(status).toBe(400);
    expect(problem.errors?.map((error) => error.field)).toEqual(['email', 'password']);
  });

  it('dezactivează un student, iar contul apare la conturile dezactivate', async () => {
    const [status, user] = await send<UserAccount>('PUT', '/api/users/3', {
      ...ANA,
      isActive: false,
    });
    expect([status, user.isActive]).toEqual([200, false]);
    const [, page] = await send<UserAccountPage>('GET', '/api/users?active=false');
    expect(page.content.map((account) => account.id)).toEqual([3]);
  });

  it.each([
    [2, 'coordonatorul unei echipe'],
    [4, 'administratorul unei resurse'],
  ])('nu dezactivează %s (%s): 422 USER_HAS_RESPONSIBILITIES', async (userId) => {
    const [, list] = await send<UserAccountPage>('GET', '/api/users');
    const user = list.content.find((account) => account.id === userId);
    const [status, problem] = await send<Problem>('PUT', `/api/users/${String(userId)}`, {
      ...user,
      isActive: false,
    });
    expect([status, problem.code]).toEqual([422, 'USER_HAS_RESPONSIBILITIES']);
  });

  it('nu schimbă rolul ultimului administrator de sistem activ', async () => {
    const [status, problem] = await send<Problem>('PUT', '/api/users/1', {
      name: 'Elena Marin',
      email: 'elena.marin@usv.ro',
      role: 'RESEARCHER',
      isActive: true,
    });
    expect([status, problem.code]).toEqual([422, 'LAST_SYSTEM_ADMIN']);
  });

  it('refuză modificarea unui cont de către alt rol decât SYSTEM_ADMIN', async () => {
    vi.stubEnv('VITE_MOCK_USER_ID', '4');
    const [status] = await send<Problem>('PUT', '/api/users/3', { ...ANA, isActive: false });
    expect(status).toBe(403);
  });
});

describe('handlerele mock pentru setări', () => {
  it('salvează o setare, iar valoarea nouă apare la citire', async () => {
    const [status, saved] = await send<AppSetting>('PUT', '/api/settings/calendar.maxRangeDays', {
      value: 14,
    });
    expect([status, saved.value, saved.updatedBy?.id]).toEqual([200, 14, 1]);
    const [, all] = await send<AppSetting[]>('GET', '/api/settings');
    expect(all.find((setting) => setting.key === 'calendar.maxRangeDays')?.value).toBe(14);
  });

  it.each([
    ['calendar.maxRangeDays', [14]],
    ['calendar.maxRangeDays', 0],
    ['reminders.hoursBefore', 24],
    ['reminders.hoursBefore', []],
    ['reminders.hoursBefore', [24, -1]],
  ])('respinge pentru %s valoarea %j cu 400 pe câmpul value', async (key, value) => {
    const [status, problem] = await send<Problem>('PUT', `/api/settings/${key}`, { value });
    expect([status, problem.errors?.[0]?.field]).toEqual([400, 'value']);
  });

  it('întoarce 404 pentru o cheie necunoscută', async () => {
    const [status] = await send<Problem>('PUT', '/api/settings/nu.exista', { value: 1 });
    expect(status).toBe(404);
  });
});
