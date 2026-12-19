const request = require('supertest');
const { app, connectTestDB, clearTestDB, closeTestDB, loginAs, createService } = require('./helpers');

beforeAll(connectTestDB, 120000);
afterEach(clearTestDB);
afterAll(closeTestDB);

describe('Public status page API', () => {
  it('is public and shows only name, environment and status', async () => {
    const { agent, user } = await loginAs('admin');
    const svc = await createService(user, { name: 'Checkout' });
    await agent.post('/api/incidents').send({ title: 'Secret internal detail', description: 'private', serviceId: svc._id, severity: 'critical' });

    const res = await request(app).get('/api/status'); // no cookie
    expect(res.statusCode).toBe(200);
    expect(res.body.data.overall).toBe('major_outage');
    expect(res.body.data.services).toEqual([{ name: 'Checkout', environment: 'production', status: 'down' }]);
    expect(JSON.stringify(res.body)).not.toMatch(/Secret internal detail|owner|createdBy|_id/);
  });

  it('reports operational with 100% availability when nothing is wrong', async () => {
    const { user } = await loginAs('admin');
    await createService(user);
    const res = await request(app).get('/api/status');
    expect(res.body.data.overall).toBe('operational');
    expect(res.body.data.availability).toBe(100);
  });

  it('handles an empty system', async () => {
    const res = await request(app).get('/api/status');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.services).toEqual([]);
    expect(res.body.data.availability).toBeNull();
  });
});

describe('Analytics API', () => {
  it('is admin only', async () => {
    const { agent: dev } = await loginAs('developer');
    expect((await dev.get('/api/dashboard/analytics')).statusCode).toBe(403);
    expect((await request(app).get('/api/dashboard/analytics')).statusCode).toBe(401);
  });

  it('computes series, MTTR and top services from the database', async () => {
    const { agent, user } = await loginAs('admin');
    const svc = await createService(user, { name: 'Busy API' });
    const a = await agent.post('/api/incidents').send({ title: 'First problem', serviceId: svc._id, severity: 'low' });
    await agent.post('/api/incidents').send({ title: 'Second problem', serviceId: svc._id, severity: 'low' });
    await agent.patch(`/api/incidents/${a.body.data.incident._id}`).send({ status: 'resolved' });

    const res = await agent.get('/api/dashboard/analytics?days=7');
    expect(res.statusCode).toBe(200);
    const d = res.body.data;
    expect(d.incidentsPerDay).toHaveLength(7);
    expect(d.incidentsPerDay.at(-1).count).toBe(2);
    expect(d.resolvedCount).toBe(1);
    expect(d.meanTimeToResolveMinutes).toBeGreaterThanOrEqual(0);
    expect(d.topServices[0]).toMatchObject({ name: 'Busy API', incidents: 2 });
    expect((await agent.get('/api/dashboard/analytics?days=3')).statusCode).toBe(400);
  });
});
