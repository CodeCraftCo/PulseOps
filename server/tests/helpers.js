const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const User = require('../models/User');
const Service = require('../models/Service');

let mongod;

// Starts a temporary in-memory MongoDB so tests never touch your Atlas data.
const connectTestDB = async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
};

const clearTestDB = async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
};

const closeTestDB = async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
};

let counter = 0;
const PASSWORD = 'Passw0rd123';

// Creates a user in the DB and returns a logged-in supertest agent (keeps the auth cookie).
const loginAs = async (role = 'developer') => {
  counter += 1;
  const email = `${role}${counter}@test.com`;
  const user = await User.create({ name: `Test ${role} ${counter}`, email, password: PASSWORD, role });
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
  return { agent, user, email, password: PASSWORD };
};

const createService = async (owner, overrides = {}) =>
  Service.create({
    name: `svc-${++counter}`,
    environment: 'production',
    owner: owner._id,
    createdBy: owner._id,
    ...overrides,
  });

module.exports = { app, connectTestDB, clearTestDB, closeTestDB, loginAs, createService, PASSWORD };
