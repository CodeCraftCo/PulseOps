// Loads .env and exposes settings in one place.
require('dotenv').config();

const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  // CLIENT_URL may hold several comma-separated origins. Trailing slashes are removed because
  // browsers send origins without one and a mismatch would block every request (CORS error).
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  isProduction: process.env.NODE_ENV === 'production',
  // How many reverse proxies sit in front of the API (Render = 1; Render behind a Vercel rewrite = 2).
  // Needed so rate limiting sees each visitor's real IP address.
  trustProxyHops: parseInt(process.env.TRUST_PROXY_HOPS, 10) || 1,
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
