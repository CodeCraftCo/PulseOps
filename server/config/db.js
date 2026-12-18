// MongoDB connection using Mongoose.
const mongoose = require('mongoose');
const config = require('./env');

const connectDB = async () => {
  if (!config.mongoUri) {
    throw new Error(
      'mongodb+srv://PulseOps_db_user:Or4TspQwFam1YNAP@cluster0.pb3piez.mongodb.net/pulseops?retryWrites=true&w=majoritypiez.mongodb.net/'
    );
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(config.mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
