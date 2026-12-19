const crypto = require('crypto');

// Keys are 192 random bits, so a plain SHA-256 hash is enough to store them safely.
const hashKey = (key) => crypto.createHash('sha256').update(key).digest('hex');

const generateIngestKey = () => {
  const key = `pulse_${crypto.randomBytes(24).toString('hex')}`;
  return { key, hash: hashKey(key) };
};

module.exports = { hashKey, generateIngestKey };
