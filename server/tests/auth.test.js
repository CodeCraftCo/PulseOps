const request = require('supertest');
const { app, connectTestDB, clearTestDB, closeTestDB, loginAs, PASSWORD } = require('./helpers');

beforeAll(connectTestDB, 120000);
afterEach(clearTestDB);
afterAll(closeTestDB);

const valid = { name: 'Sakshi', email: 'sakshi@test.com', password: PASSWORD };

describe('Auth', () => {
  it('registers a new user as a developer and never returns the password', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...valid, role: 'admin' });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.user.email).toBe(valid.email);
    expect(res.body.data.user.role).toBe('developer'); // role from the client is ignored
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('rejects duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app).post('/api/auth/register').send(valid);
    expect(res.statusCode).toBe(409);
  });

  it('rejects an invalid registration payload', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '123' });
    expect(res.statusCode).toBe(400);
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  it('logs in with correct credentials and sets an HTTP-only cookie', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app).post('/api/auth/login').send({ email: valid.email, password: valid.password });
    expect(res.statusCode).toBe(200);
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/token=/);
    expect(cookie).toMatch(/HttpOnly/i);
  });

  it('rejects an invalid password', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app).post('/api/auth/login').send({ email: valid.email, password: 'WrongPass1' });
    expect(res.statusCode).toBe(401);
  });

  it('blocks protected routes without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });

  it('returns the current user when logged in, and logs out', async () => {
    const { agent, user } = await loginAs('developer');
    const me = await agent.get('/api/auth/me');
    expect(me.statusCode).toBe(200);
    expect(me.body.data.user.email).toBe(user.email);

    await agent.post('/api/auth/logout').expect(200);
    const after = await agent.get('/api/auth/me');
    expect(after.statusCode).toBe(401);
  });

  it('blocks a deactivated user', async () => {
    const { agent, user } = await loginAs('developer');
    user.isActive = false;
    await user.save();
    const res = await agent.get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });

  it('does not allow NoSQL operator injection in login', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
    expect(res.statusCode).toBe(400);
  });
});
