const rateLimit = require('express-rate-limit');

const isTest = process.env.NODE_ENV === 'test';

// Slows down password-guessing on login/register.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isTest,
  message: { success: false, message: 'Too many attempts. Please try again in 15 minutes.' },
});

// Used on alert ingestion in Phase 4.
const ingestLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isTest,
  message: { success: false, message: 'Too many alerts. Slow down.' },
});

module.exports = { authLimiter, ingestLimiter };
