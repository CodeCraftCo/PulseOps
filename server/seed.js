// Seed script.
//   npm run seed         -> creates the admin from ADMIN_* env variables (safe to re-run)
//   npm run seed:demo    -> also creates demo developers, services and incidents (not in production)
const crypto = require('crypto');
const mongoose = require('mongoose');
const config = require('./config/env');
const connectDB = require('./config/db');
const User = require('./models/User');
const Service = require('./models/Service');
const incidentService = require('./services/incidentService');
const { ingestAlert } = require('./services/alertService');

const withDemo = process.argv.includes('--demo');

const seedAdmin = async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in server/.env first');
  }
  const email = ADMIN_EMAIL.toLowerCase().trim();
  let admin = await User.findOne({ email });
  if (admin) {
    console.log(`Admin already exists: ${email}`);
    return admin;
  }
  admin = await User.create({ name: ADMIN_NAME || 'Admin', email, password: ADMIN_PASSWORD, role: 'admin' });
  console.log(`Admin created: ${email}`);
  return admin;
};

const seedDemo = async (admin) => {
  if (config.isProduction) throw new Error('Demo data is disabled when NODE_ENV=production');
  if (await Service.countDocuments()) {
    console.log('Services already exist - skipping demo data');
    return;
  }

  const devPassword = `Dev${crypto.randomBytes(4).toString('hex')}9`;
  const devs = [];
  for (const [name, email] of [['Asha Developer', 'asha@pulseops.dev'], ['Ravi Developer', 'ravi@pulseops.dev']]) {
    devs.push((await User.findOne({ email })) || (await User.create({ name, email, password: devPassword, role: 'developer' })));
  }

  const defs = [
    ['Auth API', 'Handles login and tokens', 'production', admin],
    ['Payments API', 'Card and UPI payments', 'production', devs[0]],
    ['Web Frontend', 'Customer web app', 'production', devs[1]],
    ['Reporting Worker', 'Nightly report jobs', 'staging', devs[0]],
  ];
  const services = [];
  for (const [name, description, environment, owner] of defs) {
    services.push(await Service.create({ name, description, environment, owner: owner._id, createdBy: admin._id }));
  }

  const make = (i, title, description, severity, extra = {}) =>
    incidentService.createIncident({ title, description, serviceId: services[i]._id, severity, ...extra }, admin);

  const a = await make(1, 'Payment gateway timeouts', 'Requests to the gateway time out intermittently', 'critical', { assignedTo: devs[0]._id });
  await make(0, 'Slow token refresh', 'p95 latency above 2s on /refresh', 'medium');
  const c = await make(2, 'Broken image carousel on home page', 'Images fail to load for some users', 'low');
  const d = await make(3, 'Nightly job failed', 'Report job exited with code 1', 'high', { assignedTo: devs[1]._id });

  await incidentService.updateIncident(a._id, { status: 'investigating' }, admin);
  await incidentService.updateIncident(c._id, { status: 'resolved' }, admin);
  await incidentService.updateIncident(d._id, { status: 'resolved' }, admin);

  // Simulate an external app sending alerts: the three timeouts are grouped into ONE incident.
  for (const ms of [3021, 2987, 3410]) {
    await ingestAlert(services[0], { message: `Request to user-db timed out after ${ms}ms`, source: 'demo-script' });
  }
  await ingestAlert(services[2], { message: 'Unhandled exception: Cannot read properties of undefined', severity: 'medium', source: 'demo-script' });

  console.log('Demo data created: 2 developers, 4 services, 6 incidents (4 manual, 2 from alerts)');
  console.log(`Demo developer password (shown once): ${devPassword}`);
};

(async () => {
  try {
    await connectDB();
    const admin = await seedAdmin();
    if (withDemo) await seedDemo(admin);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
