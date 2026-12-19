const { normalizeMessage, createFingerprint } = require('../utils/fingerprint');
const { classifySeverity, severityFloorForOccurrences } = require('../services/severityService');

describe('normalizeMessage / createFingerprint', () => {
  it('ignores numbers, ids, ips and timestamps', () => {
    const a = 'Timeout after 3021ms calling 10.0.0.5:8080 at 2026-01-02T10:11:12Z for 5f0c1e2a-1111-4222-8333-444455556666';
    const b = 'Timeout after 98ms calling 192.168.1.20:9090 at 2026-03-04T01:02:03Z for aaaaaaaa-1111-4222-8333-444455556666';
    expect(normalizeMessage(a)).toBe(normalizeMessage(b));
    expect(createFingerprint('svc1', a)).toBe(createFingerprint('svc1', b));
  });

  it('is case and whitespace insensitive', () => {
    expect(createFingerprint('s', 'DB  Connection   Lost')).toBe(createFingerprint('s', 'db connection lost'));
  });

  it('differs for different messages or different services', () => {
    expect(createFingerprint('s', 'disk full')).not.toBe(createFingerprint('s', 'cache miss'));
    expect(createFingerprint('s1', 'disk full')).not.toBe(createFingerprint('s2', 'disk full'));
  });
});

describe('severity classification', () => {
  it('uses keywords when no severity is given', () => {
    expect(classifySeverity('FATAL: out of memory', undefined)).toBe('critical');
    expect(classifySeverity('Unhandled exception in worker', undefined)).toBe('high');
    expect(classifySeverity('Request timeout', undefined)).toBe('medium');
    expect(classifySeverity('Cache warmed', undefined)).toBe('low');
  });

  it('respects a higher sender severity and never goes below the message evidence', () => {
    expect(classifySeverity('Cache warmed', 'high')).toBe('high');
    expect(classifySeverity('fatal crash', 'low')).toBe('critical');
  });

  it('raises the floor for repeated problems', () => {
    expect(severityFloorForOccurrences(3)).toBe('low');
    expect(severityFloorForOccurrences(10)).toBe('high');
    expect(severityFloorForOccurrences(25)).toBe('critical');
  });
});
