const { SEVERITIES } = require('../config/constants');

const rank = (severity) => SEVERITIES.indexOf(severity);
const maxSeverity = (...list) => list.reduce((a, b) => (rank(b) > rank(a) ? b : a));

// Simple keyword rules (checked from most to least severe). This is a heuristic, not machine learning.
const RULES = [
  { severity: 'critical', pattern: /\b(fatal|panic|out of memory|oom|data loss|corrupt(ed|ion)?|segfault|outage|service (is )?down|disk full)\b/i },
  { severity: 'high', pattern: /\b(exception|crash(ed|es)?|unhandled|connection refused|unreachable|failed|failure|deadlock)\b|\b(status|http|code|error)\W{0,3}5\d\d\b/i },
  { severity: 'medium', pattern: /\b(timeout|timed out|slow|latency|retry|retrying|degraded|high cpu|high memory|warning)\b/i },
];

const keywordSeverity = (message) => {
  const rule = RULES.find((r) => r.pattern.test(message));
  return rule ? rule.severity : 'low';
};

// The sender's severity is respected, but never lowered below what the message itself suggests.
const classifySeverity = (message, provided) => {
  const fromText = keywordSeverity(message);
  return provided ? maxSeverity(provided, fromText) : fromText;
};

// A problem that keeps repeating is more serious: 10+ occurrences -> at least high, 25+ -> critical.
const severityFloorForOccurrences = (count) => {
  if (count >= 25) return 'critical';
  if (count >= 10) return 'high';
  return 'low';
};

module.exports = { classifySeverity, keywordSeverity, maxSeverity, severityFloorForOccurrences };
