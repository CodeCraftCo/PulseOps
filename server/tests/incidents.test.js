const { connectTestDB, clearTestDB, closeTestDB, loginAs, createService } = require('./helpers');
const Timeline = require('../models/Timeline');
const Service = require('../models/Service');

beforeAll(connectTestDB, 120000);
afterEach(clearTestDB);
afterAll(closeTestDB);

const newIncident = (service, extra = {}) => ({ title: 'API errors spiking', serviceId: service._id, severity: 'high', ...extra });

describe('Incidents', () => {
  it('creates an incident, writes a timeline entry and degrades the service', async () => {
    const { agent, user } = await loginAs('developer');
    const svc = await createService(user);
    const res = await agent.post('/api/incidents').send(newIncident(svc));
    expect(res.statusCode).toBe(201);
    expect(res.body.data.incident.status).toBe('open');

    const entries = await Timeline.find({ incidentId: res.body.data.incident._id });
    expect(entries.map((e) => e.action)).toContain('incident_created');
    expect((await Service.findById(svc._id)).status).toBe('degraded');
  });

  it('marks a service down for a critical incident', async () => {
    const { agent, user } = await loginAs('developer');
    const svc = await createService(user);
    await agent.post('/api/incidents').send(newIncident(svc, { severity: 'critical' })).expect(201);
    expect((await Service.findById(svc._id)).status).toBe('down');
  });

  it('rejects an invalid severity', async () => {
    const { agent, user } = await loginAs('developer');
    const svc = await createService(user);
    const res = await agent.post('/api/incidents').send(newIncident(svc, { severity: 'catastrophic' }));
    expect(res.statusCode).toBe(400);
  });

  it('returns 404 when the service does not exist', async () => {
    const { agent } = await loginAs('developer');
    const res = await agent.post('/api/incidents').send({ title: 'Ghost', serviceId: '64b64b64b64b64b64b64b64b', severity: 'low' });
    expect(res.statusCode).toBe(404);
  });

  it('returns 404 for a nonexistent incident', async () => {
    const { agent } = await loginAs('admin');
    expect((await agent.get('/api/incidents/64b64b64b64b64b64b64b64b')).statusCode).toBe(404);
    expect((await agent.patch('/api/incidents/64b64b64b64b64b64b64b64b').send({ title: 'abc' })).statusCode).toBe(404);
  });

  it('admin assigns, changes severity, and resolves; timeline records each step', async () => {
    const { agent: admin, user: adminUser } = await loginAs('admin');
    const { user: dev } = await loginAs('developer');
    const svc = await createService(adminUser);
    const created = await admin.post('/api/incidents').send(newIncident(svc));
    const id = created.body.data.incident._id;

    await admin.patch(`/api/incidents/${id}`).send({ assignedTo: dev._id, severity: 'critical' }).expect(200);
    const resolved = await admin.patch(`/api/incidents/${id}`).send({ status: 'resolved' });
    expect(resolved.statusCode).toBe(200);
    expect(resolved.body.data.incident.resolvedAt).toBeTruthy();

    const actions = (await Timeline.find({ incidentId: id })).map((e) => e.action);
    expect(actions).toEqual(expect.arrayContaining(['incident_created', 'developer_assigned', 'severity_updated', 'incident_resolved']));
    expect((await Service.findById(svc._id)).status).toBe('operational');
  });

  it('developer cannot update an incident that is not assigned to them (403)', async () => {
    const { agent: admin, user: adminUser } = await loginAs('admin');
    const { agent: dev } = await loginAs('developer');
    const svc = await createService(adminUser);
    const id = (await admin.post('/api/incidents').send(newIncident(svc))).body.data.incident._id;
    const res = await dev.patch(`/api/incidents/${id}`).send({ status: 'investigating' });
    expect(res.statusCode).toBe(403);
  });

  it('assigned developer can investigate and resolve, but cannot change severity', async () => {
    const { agent: admin, user: adminUser } = await loginAs('admin');
    const { agent: dev, user: devUser } = await loginAs('developer');
    const svc = await createService(adminUser);
    const id = (await admin.post('/api/incidents').send(newIncident(svc, { assignedTo: devUser._id }))).body.data.incident._id;

    expect((await dev.patch(`/api/incidents/${id}`).send({ status: 'investigating' })).statusCode).toBe(200);
    expect((await dev.patch(`/api/incidents/${id}`).send({ severity: 'low' })).statusCode).toBe(403);
    expect((await dev.patch(`/api/incidents/${id}`).send({ status: 'resolved' })).statusCode).toBe(200);
    expect((await dev.patch(`/api/incidents/${id}`).send({ status: 'open' })).statusCode).toBe(403); // reopen = admin only
  });

  it('developer cannot assign incidents on creation', async () => {
    const { agent, user } = await loginAs('developer');
    const svc = await createService(user);
    const res = await agent.post('/api/incidents').send(newIncident(svc, { assignedTo: user._id }));
    expect(res.statusCode).toBe(403);
  });

  it('rejects assigning to an inactive user', async () => {
    const { agent: admin, user: adminUser } = await loginAs('admin');
    const { user: dev } = await loginAs('developer');
    dev.isActive = false;
    await dev.save();
    const svc = await createService(adminUser);
    const res = await admin.post('/api/incidents').send(newIncident(svc, { assignedTo: dev._id }));
    expect(res.statusCode).toBe(400);
  });

  it('blocks unauthenticated updates', async () => {
    const request = require('supertest');
    const { app } = require('./helpers');
    const res = await request(app).patch('/api/incidents/64b64b64b64b64b64b64b64b').send({ title: 'abc' });
    expect(res.statusCode).toBe(401);
  });

  it('filters by status and severity and searches by title', async () => {
    const { agent, user } = await loginAs('admin');
    const svc = await createService(user);
    await agent.post('/api/incidents').send(newIncident(svc, { title: 'Database slow', severity: 'low' }));
    await agent.post('/api/incidents').send(newIncident(svc, { title: 'Disk full', severity: 'critical' }));
    const bySeverity = await agent.get('/api/incidents?severity=critical');
    expect(bySeverity.body.data).toHaveLength(1);
    const bySearch = await agent.get('/api/incidents?search=database');
    expect(bySearch.body.data).toHaveLength(1);
    expect((await agent.get('/api/incidents?status=resolved')).body.data).toHaveLength(0);
  });

  it('only admin can delete an incident', async () => {
    const { agent: admin, user: adminUser } = await loginAs('admin');
    const { agent: dev } = await loginAs('developer');
    const svc = await createService(adminUser);
    const id = (await admin.post('/api/incidents').send(newIncident(svc))).body.data.incident._id;
    expect((await dev.delete(`/api/incidents/${id}`)).statusCode).toBe(403);
    expect((await admin.delete(`/api/incidents/${id}`)).statusCode).toBe(200);
  });
});
