const { connectTestDB, clearTestDB, closeTestDB, loginAs, PASSWORD } = require('./helpers');

beforeAll(connectTestDB, 120000);
afterEach(clearTestDB);
afterAll(closeTestDB);

describe('Users', () => {
  it('only admin can list users', async () => {
    const { agent: dev } = await loginAs('developer');
    const { agent: admin } = await loginAs('admin');
    expect((await dev.get('/api/users')).statusCode).toBe(403);
    const res = await admin.get('/api/users');
    expect(res.statusCode).toBe(200);
    expect(res.body.data[0].password).toBeUndefined();
  });

  it('admin deactivates another user but not themself', async () => {
    const { agent: admin, user: adminUser } = await loginAs('admin');
    const { user: dev } = await loginAs('developer');
    expect((await admin.delete(`/api/users/${dev._id}`)).statusCode).toBe(200);
    expect((await admin.delete(`/api/users/${adminUser._id}`)).statusCode).toBe(400);
  });

  it('a developer cannot promote themself', async () => {
    const { agent, user } = await loginAs('developer');
    const res = await agent.patch(`/api/users/${user._id}`).send({ role: 'admin' });
    expect(res.statusCode).toBe(403);
  });

  it('a user can change their own password with the current password', async () => {
    const { agent, user } = await loginAs('developer');
    expect((await agent.patch(`/api/users/${user._id}`).send({ password: 'NewPass123', currentPassword: 'wrong' })).statusCode).toBe(400);
    expect((await agent.patch(`/api/users/${user._id}`).send({ password: 'NewPass123', currentPassword: PASSWORD })).statusCode).toBe(200);
  });
});
