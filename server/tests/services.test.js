const { connectTestDB, clearTestDB, closeTestDB, loginAs, createService } = require('./helpers');

beforeAll(connectTestDB, 120000);
afterEach(clearTestDB);
afterAll(closeTestDB);

describe('Services', () => {
  it('admin creates a service', async () => {
    const { agent, user } = await loginAs('admin');
    const res = await agent.post('/api/services').send({ name: 'Auth API', environment: 'production', owner: user._id });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.service.status).toBe('operational');
  });

  it('developer cannot create a service (403)', async () => {
    const { agent, user } = await loginAs('developer');
    const res = await agent.post('/api/services').send({ name: 'X API', environment: 'production', owner: user._id });
    expect(res.statusCode).toBe(403);
  });

  it('rejects an invalid environment', async () => {
    const { agent, user } = await loginAs('admin');
    const res = await agent.post('/api/services').send({ name: 'Auth API', environment: 'moon', owner: user._id });
    expect(res.statusCode).toBe(400);
  });

  it('lists services for any logged-in user with pagination and search', async () => {
    const { agent, user } = await loginAs('developer');
    await createService(user, { name: 'Payments' });
    await createService(user, { name: 'Search' });
    const res = await agent.get('/api/services?search=pay&limit=5');
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.pagination.total).toBe(1);
  });

  it('admin updates a service', async () => {
    const { agent, user } = await loginAs('admin');
    const svc = await createService(user);
    const res = await agent.patch(`/api/services/${svc._id}`).send({ description: 'Updated' });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.service.description).toBe('Updated');
  });

  it('admin deletes a service', async () => {
    const { agent, user } = await loginAs('admin');
    const svc = await createService(user);
    const res = await agent.delete(`/api/services/${svc._id}`);
    expect(res.statusCode).toBe(200);
    const again = await agent.get(`/api/services/${svc._id}`);
    expect(again.statusCode).toBe(404);
  });

  it('returns 400 for an invalid service id and 404 for a missing one', async () => {
    const { agent } = await loginAs('admin');
    expect((await agent.get('/api/services/not-an-id')).statusCode).toBe(400);
    expect((await agent.get('/api/services/64b64b64b64b64b64b64b64b')).statusCode).toBe(404);
  });

  it('blocks deleting a service that has unresolved incidents', async () => {
    const { agent, user } = await loginAs('admin');
    const svc = await createService(user);
    await agent.post('/api/incidents').send({ title: 'Down', serviceId: svc._id, severity: 'high' }).expect(201);
    const res = await agent.delete(`/api/services/${svc._id}`);
    expect(res.statusCode).toBe(409);
  });
});
