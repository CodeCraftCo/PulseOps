const jwt = require('jsonwebtoken');
const config = require('../config/env');

const COOKIE_NAME = 'token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// Local dev: Vite (5173) -> API (5000) is same-site, so 'lax' works.
// Production: Vercel -> Render are different sites, so the cookie needs sameSite 'none' + secure.
const cookieOptions = () => ({
  httpOnly: true,
  secure: config.isProduction,
  sameSite: config.isProduction ? 'none' : 'lax',
});

const signToken = (userId) => jwt.sign({ id: userId }, config.jwtSecret, { expiresIn: '7d' });

const setAuthCookie = (res, userId) => {
  res.cookie(COOKIE_NAME, signToken(userId), { ...cookieOptions(), maxAge: SEVEN_DAYS_MS });
};

const clearAuthCookie = (res) => res.clearCookie(COOKIE_NAME, cookieOptions());

module.exports = { COOKIE_NAME, setAuthCookie, clearAuthCookie };
