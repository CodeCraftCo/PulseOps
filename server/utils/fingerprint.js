const crypto = require('crypto');

// Makes two messages that differ only by "noise" (numbers, ids, timestamps, IPs) look identical.
//   "Timeout after 3021ms calling 10.0.0.5"  ->  "timeout after <n>ms calling <ip>"
const normalizeMessage = (message) =>
  String(message)
    .toLowerCase()
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '<uuid>')
    .replace(/\d{4}-\d{2}-\d{2}[t ]\d{2}:\d{2}:\d{2}(\.\d+)?z?/g, '<ts>')
    .replace(/\b\d{1,3}(\.\d{1,3}){3}(:\d+)?\b/g, '<ip>')
    .replace(/0x[0-9a-f]+/g, '<hex>')
    .replace(/\d+(\.\d+)?/g, '<n>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);

// Same service + same normalized message = same fingerprint.
const createFingerprint = (serviceId, message) =>
  crypto.createHash('sha256').update(`${serviceId}:${normalizeMessage(message)}`).digest('hex');

module.exports = { normalizeMessage, createFingerprint };
