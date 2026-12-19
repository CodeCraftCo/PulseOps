import '@testing-library/jest-dom/vitest';
import { createElement, cloneElement } from 'react';
import { afterEach, vi } from 'vitest';
import { cleanup, configure } from '@testing-library/react';

// Every test talks to a fake API - no backend or database is needed to run these tests.
vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    defaults: { baseURL: 'http://test/api' },
  },
}));

// jsdom cannot measure layout, so charts get a fixed size instead of warning about 0x0.
vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }) =>
      createElement('div', { style: { width: 500, height: 300 } }, cloneElement(children, { width: 500, height: 300 })),
  };
});

// Hide one kind of harmless noise: React's "not wrapped in act()" notice for state updates
// that finish after a test's last assertion. All other errors are still printed.
const originalError = console.error;
console.error = (...args) => {
  if (typeof args[0] === 'string' && args[0].includes('not wrapped in act')) return;
  originalError(...args);
};

// jsdom has no ResizeObserver, which the Recharts charts need.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Lazy-loaded pages can take a moment to compile the first time.
configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
