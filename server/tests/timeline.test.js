const { connectTestDB, clearTestDB, closeTestDB, loginAs, createService } = require('./helpers');

beforeAll(connectTestDB, 120000);
afterEach(clearTestDB);
afterAll(closeTestDB);

const makeIncident = async (admin, adminUser, extra = {}) => {
  const svc = await createService(adminUser);
  const res = await admin.post('/api/incidents').send({ title: 'Search is slow', serviceId: svc._id, severity: 'medium', ...extra });
  return res.body.data.incident._id;
};

describe('Timeline and notes', () => {
  it('returns the timeline oldest-first with who did what', async () => {
    const { agent: admin, user } = await loginAs('admin');
    const id = await makeIncident(admin, user);
    await admin.patch(`/api/incidents/${id}`).send({ severity: 'high' });
    await admin.patch(`/api/incidents/${id}`).send({ status: 'investigating' });

    const res = await admin.get(`/api/incidents/${id}/timeline`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.map((e) => e.action)).toEqual(['incident_created', 'severity_updated', 'status_changed']);
    expect(res.body.data[0].performedBy.name).toBeTruthy();
    expect(res.body.data[0].source).toBe('user');
    expect(res.body.data[0].createdAt).toBeTruthy();
  });

  it('adds an investigation note as a timeline entry', async () => {
    const { agent: admin, user } = await loginAs('admin');
    const id = await makeIncident(admin, user);
    const res = await admin.post(`/api/incidents/${id}/notes`).send({ note: 'Restarted the search pod, watching metrics.' });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.entry.action).toBe('note_added');

    const timeline = await admin.get(`/api/incidents/${id}/timeline`);
    expect(timeline.body.data.at(-1).details).toMatch(/Restarted the search pod/);
  });

  it('rejects empty notes, unknown incidents and bad ids', async () => {
    const { agent: admin, user } = await loginAs('admin');
    const id = await makeIncident(admin, user);
    expect((await admin.post(`/api/incidents/${id}/notes`).send({ note: '   ' })).statusCode).toBe(400);
    expect((await admin.post('/api/incidents/64b64b64b64b64b64b64b64b/notes').send({ note: 'hello' })).statusCode).toBe(404);
    expect((await admin.get('/api/incidents/64b64b64b64b64b64b64b64b/timeline')).statusCode).toBe(404);
    expect((await admin.get('/api/incidents/xyz/timeline')).statusCode).toBe(400);
  });

  it('only admin, assignee or reporter may add notes', async () => {
    const { agent: admin, user: adminUser } = await loginAs('admin');
    const { agent: assignee, user: assigneeUser } = await loginAs('developer');
    const { agent: stranger } = await loginAs('developer');
    const id = await makeIncident(admin, adminUser, { assignedTo: assigneeUser._id });

    expect((await stranger.post(`/api/incidents/${id}/notes`).send({ note: 'drive-by comment' })).statusCode).toBe(403);
    expect((await assignee.post(`/api/incidents/${id}/notes`).send({ note: 'looking into it' })).statusCode).toBe(201);
    // anyone logged in may read the timeline
    expect((await stranger.get(`/api/incidents/${id}/timeline`)).statusCode).toBe(200);
  });

  it('requires login', async () => {
    const request = require('supertest');
    const { app } = require('./helpers');
    expect((await request(app).get('/api/incidents/64b64b64b64b64b64b64b64b/timeline')).statusCode).toBe(401);
  });
});
