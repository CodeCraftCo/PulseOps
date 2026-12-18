const request = require('supertest');
const { app, connectTestDB, clearTestDB, closeTestDB, loginAs, createService } = require('./helpers');

beforeAll(connectTestDB, 120000);
afterEach(clearTestDB);
afterAll(closeTestDB);

describe('Dashboard', () => {
  it('requires login', async () => {
    expect((await request(app).get('/api/dashboard/stats')).statusCode).toBe(401);
  });

  it('calculates statistics from the database', async () => {
    const { agent, user } = await loginAs('admin');
    const svc = await createService(user);
    await agent.post('/api/incidents').send({ title: 'One', serviceId: svc._id, severity: 'critical' });
    const two = await agent.post('/api/incidents').send({ title: 'Two', serviceId: svc._id, severity: 'low' });
    await agent.patch(`/api/incidents/${two.body.data.incident._id}`).send({ status: 'resolved' });

    const res = await agent.get('/api/dashboard/stats');
    expect(res.statusCode).toBe(200);
    const { totals, bySeverity, byStatus, serviceHealth } = res.body.data;
    expect(totals).toEqual({ services: 1, incidents: 2, open: 1, critical: 1, resolved: 1 });
    expect(bySeverity).toEqual({ low: 1, medium: 0, high: 0, critical: 1 });
    expect(byStatus.resolved).toBe(1);
    expect(serviceHealth.down).toBe(1);
  });

  it('returns recent incidents newest first', async () => {
    const { agent, user } = await loginAs('admin');
    const svc = await createService(user);
    await agent.post('/api/incidents').send({ title: 'First', serviceId: svc._id, severity: 'low' });
    await agent.post('/api/incidents').send({ title: 'Second', serviceId: svc._id, severity: 'low' });
    const res = await agent.get('/api/dashboard/recent-incidents?limit=1');
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Second');
  });
});
