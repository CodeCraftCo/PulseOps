const request = require('supertest');
const { app, connectTestDB, clearTestDB, closeTestDB, loginAs, createService } = require('./helpers');
const Incident = require('../models/Incident');
const Alert = require('../models/Alert');
const Timeline = require('../models/Timeline');
const Service = require('../models/Service');

beforeAll(connectTestDB, 120000);
afterEach(clearTestDB);
afterAll(closeTestDB);

// Creates a service and an ingest key through the real admin API.
const setup = async () => {
  const { agent, user } = await loginAs('admin');
  const service = await createService(user);
  const res = await agent.post(`/api/services/${service._id}/ingest-key`).expect(201);
  return { admin: agent, user, service, key: res.body.data.ingestKey };
};

const send = (key, body) => request(app).post('/api/alerts/ingest').set('x-api-key', key).send(body);

describe('Alert ingestion', () => {
  it('creates an incident from a valid alert', async () => {
    const { key, service } = await setup();
    const res = await send(key, { message: 'Database connection refused', source: 'api-gateway' });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.deduplicated).toBe(false);

    const incident = await Incident.findById(res.body.data.incidentId);
    expect(incident.severity).toBe('high'); // "refused" keyword
    expect(incident.createdBy).toBeNull();
    expect(incident.occurrenceCount).toBe(1);

    const actions = (await Timeline.find({ incidentId: incident._id })).map((e) => e.action);
    expect(actions).toEqual(expect.arrayContaining(['incident_created', 'alert_received']));
    expect((await Service.findById(service._id)).status).toBe('degraded');
  });

  it('rejects an invalid payload with 400', async () => {
    const { key } = await setup();
    expect((await send(key, {})).statusCode).toBe(400);
    expect((await send(key, { message: 'ab' })).statusCode).toBe(400);
    expect((await send(key, { message: 'valid message', severity: 'urgent' })).statusCode).toBe(400);
  });

  it('rejects missing, invalid and revoked API keys with 401', async () => {
    const { admin, service, key } = await setup();
    expect((await request(app).post('/api/alerts/ingest').send({ message: 'no key here' })).statusCode).toBe(401);
    expect((await send('pulse_wrong', { message: 'bad key here' })).statusCode).toBe(401);

    await admin.delete(`/api/services/${service._id}/ingest-key`).expect(200);
    expect((await send(key, { message: 'revoked key' })).statusCode).toBe(401);
  });

  it('rejects an alert whose serviceId does not match the key (403)', async () => {
    const { key, user } = await setup();
    const other = await createService(user);
    const res = await send(key, { message: 'wrong service', serviceId: other._id });
    expect(res.statusCode).toBe(403);
  });

  it('stops working once the service is deleted', async () => {
    const { admin, service, key } = await setup();
    await admin.delete(`/api/services/${service._id}`).expect(200);
    expect((await send(key, { message: 'orphan alert' })).statusCode).toBe(401);
  });

  it('never stores the plain key', async () => {
    const { service, key } = await setup();
    const stored = await Service.findById(service._id).select('+ingestKeyHash');
    expect(stored.ingestKeyHash).toBeDefined();
    expect(stored.ingestKeyHash).not.toBe(key);
    const listed = await request(app).get('/api/health'); // sanity: app still fine
    expect(listed.statusCode).toBe(200);
  });
});

describe('Duplicate alert detection', () => {
  it('groups repeated alerts into one incident and counts occurrences', async () => {
    const { key } = await setup();
    const first = await send(key, { message: 'Timeout after 3021ms calling user-db' });
    const second = await send(key, { message: 'Timeout after 2987ms calling user-db' });
    const third = await send(key, { message: 'TIMEOUT after 150ms calling user-db' });

    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(200);
    expect(second.body.data.deduplicated).toBe(true);
    expect(third.body.data.incidentId).toBe(first.body.data.incidentId);

    expect(await Incident.countDocuments()).toBe(1);
    expect(await Alert.countDocuments()).toBe(3);
    const incident = await Incident.findById(first.body.data.incidentId);
    expect(incident.occurrenceCount).toBe(3);
    expect(incident.lastOccurrence.getTime()).toBeGreaterThanOrEqual(incident.firstOccurrence.getTime());
  });

  it('counts correctly when alerts arrive at the same time', async () => {
    const { key } = await setup();
    await send(key, { message: 'cache node unreachable' }); // creates the incident
    await Promise.all(Array.from({ length: 5 }, () => send(key, { message: 'cache node unreachable' })));
    const incident = await Incident.findOne();
    expect(incident.occurrenceCount).toBe(6);
  });

  it('creates a new incident for a different error', async () => {
    const { key } = await setup();
    await send(key, { message: 'disk full on node 1' });
    await send(key, { message: 'queue backlog growing' });
    expect(await Incident.countDocuments()).toBe(2);
  });

  it('does not group across different services', async () => {
    const a = await setup();
    const { admin } = a;
    const second = await createService(a.user);
    const key2 = (await admin.post(`/api/services/${second._id}/ingest-key`)).body.data.ingestKey;
    await send(a.key, { message: 'same error text' });
    await send(key2, { message: 'same error text' });
    expect(await Incident.countDocuments()).toBe(2);
  });

  it('starts a new incident once the time window has passed', async () => {
    const { key } = await setup();
    const first = await send(key, { message: 'worker heartbeat missed' });
    await Incident.updateOne({ _id: first.body.data.incidentId }, { lastOccurrence: new Date(Date.now() - 2 * 60 * 60 * 1000) });
    const second = await send(key, { message: 'worker heartbeat missed' });
    expect(second.statusCode).toBe(201);
    expect(await Incident.countDocuments()).toBe(2);
  });

  it('starts a new incident when the previous one is resolved', async () => {
    const { key } = await setup();
    const first = await send(key, { message: 'job failed' });
    await Incident.updateOne({ _id: first.body.data.incidentId }, { status: 'resolved', resolvedAt: new Date() });
    const second = await send(key, { message: 'job failed' });
    expect(second.statusCode).toBe(201);
    expect(second.body.data.incidentId).not.toBe(first.body.data.incidentId);
  });

  it('raises severity automatically after many repeats and logs it on the timeline', async () => {
    const { key } = await setup();
    let last;
    for (let i = 0; i < 10; i += 1) last = await send(key, { message: 'cache warmed slowly', severity: 'low' });
    const incident = await Incident.findById(last.body.data.incidentId);
    expect(incident.occurrenceCount).toBe(10);
    expect(incident.severity).toBe('high');
    const entries = await Timeline.find({ incidentId: incident._id, action: 'severity_updated' });
    expect(entries.length).toBeGreaterThan(0);
    expect(entries[0].source).toBe('system');
  });
});

describe('Alert listing', () => {
  it('requires login and supports filters', async () => {
    const { key } = await setup();
    await send(key, { message: 'fatal: disk full' });
    await send(key, { message: 'cache warmed', severity: 'low' });
    expect((await request(app).get('/api/alerts')).statusCode).toBe(401);

    const { agent } = await loginAs('developer');
    const all = await agent.get('/api/alerts');
    expect(all.body.pagination.total).toBe(2);
    expect((await agent.get('/api/alerts?severity=critical')).body.data).toHaveLength(1);
    expect((await agent.get('/api/alerts?search=cache')).body.data).toHaveLength(1);

    const one = await agent.get(`/api/alerts/${all.body.data[0]._id}`);
    expect(one.statusCode).toBe(200);
    expect((await agent.get('/api/alerts/not-an-id')).statusCode).toBe(400);
  });
});

describe('Service ingest keys', () => {
  it('only admins can create or revoke keys', async () => {
    const { user } = await setup();
    const svc = await createService(user);
    const { agent: dev } = await loginAs('developer');
    expect((await dev.post(`/api/services/${svc._id}/ingest-key`)).statusCode).toBe(403);
    expect((await dev.delete(`/api/services/${svc._id}/ingest-key`)).statusCode).toBe(403);
  });

  it('exposes only whether a key exists, never the hash', async () => {
    const { admin, service } = await setup();
    const res = await admin.get(`/api/services/${service._id}`);
    expect(res.body.data.service.ingestKeyCreatedAt).toBeTruthy();
    expect(res.body.data.service.ingestKeyHash).toBeUndefined();
  });
});
