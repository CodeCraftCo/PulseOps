// Entry point: validate env, connect to MongoDB, then start listening.
const config = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

const start = async () => {
  try {
    config.validateEnv();
    await connectDB();
    app.listen(config.port, () => {
      console.log(`PulseOps API running on http://localhost:${config.port} (${config.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

start();
