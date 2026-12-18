// Runs before each test file (jest "setupFiles"): sets safe test-only settings.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-123456';
process.env.CLIENT_URL = 'http://localhost:5173';
