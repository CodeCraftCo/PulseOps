// Loads .env and exposes settings in one place.
require('dotenv').config();

const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  isProduction: process.env.NODE_ENV === 'production',
  // Alerts with the same fingerprint inside this window are grouped into one incident.
  dedupeWindowMinutes: parseInt(process.env.DEDUPE_WINDOW_MINUTES, 10) || 30,
};

// Called at startup so a missing secret fails loudly instead of at first login.
const validateEnv = () => {
  if (!config.jwtSecret || config.jwtSecret.length < 16) {
    throw new Error('JWT_SECRET is missing or too short (use at least 16 characters) in server/.env');
  }
};

module.exports = config;
module.exports.validateEnv = validateEnv;
