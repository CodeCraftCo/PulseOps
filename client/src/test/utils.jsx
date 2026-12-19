import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '../services/api';
import App from '../App';

// ---- fake users ----
export const ADMIN = { _id: 'u-admin', name: 'Ada Admin', email: 'ada@test.com', role: 'admin', isActive: true };
export const DEV = { _id: 'u-dev', name: 'Dev Dana', email: 'dana@test.com', role: 'developer', isActive: true };

// ---- fake API errors, shaped like Axios errors ----
export const apiError = (status, message, details) =>
  Object.assign(new Error(message), { response: { status, data: { success: false, message, ...(details && { details }) } }, config: { url: '' } });
export const networkError = () => Object.assign(new Error('Network Error'), { request: {} });

// ---- response helpers ----
export const ok = (data) => ({ success: true, data });
export const list = (items, pagination) => ({
  success: true,
  data: items,
  pagination: pagination || { total: items.length, page: 1, limit: 10, totalPages: 1 },
});

// ---- session handlers ----
export const loggedInAs = (user) => ({ 'GET /auth/me': ok({ user }) });
export const loggedOut = { 'GET /auth/me': () => { throw apiError(401, 'Authentication required. Please log in.'); } };

export const dashboardHandlers = {
  'GET /dashboard/stats': ok({
    totals: { services: 1, incidents: 2, open: 1, critical: 0, resolved: 1 },
    bySeverity: { low: 1, medium: 0, high: 1, critical: 0 },
    byStatus: { open: 1, investigating: 0, resolved: 1 },
    serviceHealth: { operational: 1, degraded: 0, down: 0 },
    services: [{ _id: 's1', name: 'Checkout API', environment: 'production', status: 'operational' }],
  }),
  'GET /dashboard/recent-incidents': ok([
    { _id: 'i1', title: 'Slow checkout', severity: 'high', status: 'open', createdAt: '2026-01-01T10:00:00Z', serviceId: { name: 'Checkout API', environment: 'production' } },
  ]),
};

/**
 * Replaces the API with a fake. `handlers` maps "METHOD /path" to either a response body or a
 * function ({ body, params }) => response body (throw apiError(...) to simulate a failure).
 * Any request without a handler fails with 404, so forgotten calls are easy to spot.
 */
export function mockApi(handlers = {}) {
  const make = (method) => async (url, a, b) => {
    const handler = handlers[`${method} ${url}`];
    if (handler === undefined) throw apiError(404, `No mock for ${method} ${url}`);
    const hasBody = method === 'POST' || method === 'PATCH';
    const ctx = { body: hasBody ? a : undefined, params: (hasBody ? b : a)?.params };
    const out = typeof handler === 'function' ? await handler(ctx) : handler;
    return { data: out };
  };
  api.get.mockImplementation(make('GET'));
  api.post.mockImplementation(make('POST'));
  api.patch.mockImplementation(make('PATCH'));
  api.delete.mockImplementation(make('DELETE'));
}

// Renders the whole app at `route` with a fake API.
export function renderApp(route, handlers) {
  mockApi(handlers);
  return render(
    <MemoryRouter initialEntries={[route]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </MemoryRouter>
  );
}

// All calls made to a given fake endpoint, e.g. callsTo('get', '/incidents').
export const callsTo = (method, url) => api[method].mock.calls.filter(([u]) => u === url);
