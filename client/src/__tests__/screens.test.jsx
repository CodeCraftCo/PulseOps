import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import api from '../services/api';
import { ADMIN, DEV, apiError, callsTo, dashboardHandlers, list, loggedInAs, loggedOut, ok, renderApp } from '../test/utils';

describe('Dashboard states', () => {
  it('renders statistics, recent incidents and service health from the API', async () => {
    renderApp('/', { ...loggedInAs(ADMIN), ...dashboardHandlers });
    expect(await screen.findByText('Critical (unresolved)')).toBeInTheDocument();
    expect(screen.getByText('Slow checkout')).toBeInTheDocument();
    expect(screen.getByText('Checkout API')).toBeInTheDocument();
  });

  it('shows an error banner and can retry', async () => {
    const user = userEvent.setup();
    let fail = true;
    renderApp('/', {
      ...loggedInAs(ADMIN),
      ...dashboardHandlers,
      'GET /dashboard/stats': () => { if (fail) throw apiError(500, 'Stats are unavailable'); return dashboardHandlers['GET /dashboard/stats']; },
    });
    expect(await screen.findByText('Stats are unavailable')).toBeInTheDocument();

    fail = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Critical (unresolved)')).toBeInTheDocument();
  });
});

describe('Services page', () => {
  it('admin sees an empty state with a call to action', async () => {
    renderApp('/services', { ...loggedInAs(ADMIN), 'GET /services': list([]) });
    expect(await screen.findByText('No services registered')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Add service/ }).length).toBeGreaterThan(0);
  });

  it('admin can delete a service after confirming, and an API refusal is shown', async () => {
    const user = userEvent.setup();
    const service = { _id: 's1', name: 'Checkout API', environment: 'production', status: 'down', owner: { name: 'Ada' } };
    renderApp('/services', {
      ...loggedInAs(ADMIN),
      'GET /services': list([service]),
      'DELETE /services/s1': () => { throw apiError(409, 'Cannot delete: 1 unresolved incident(s) exist for this service'); },
    });
    await screen.findByText('Checkout API');

    await user.click(screen.getByRole('button', { name: 'Delete Checkout API' }));
    expect(screen.getByText('Delete Checkout API?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete service' }));

    expect(await screen.findByText(/Cannot delete: 1 unresolved incident/)).toBeInTheDocument();
    expect(callsTo('delete', '/services/s1')).toHaveLength(1);
  });
});

describe('Incident details', () => {
  const incident = (over = {}) => ({
    _id: 'inc1', title: 'Checkout failing', description: 'Payments are failing', severity: 'high', status: 'open', occurrenceCount: 3,
    createdAt: '2026-01-01T10:00:00Z', lastOccurrence: '2026-01-01T11:00:00Z', firstOccurrence: '2026-01-01T10:00:00Z',
    serviceId: { name: 'Checkout API', environment: 'production', status: 'degraded' }, createdBy: null, assignedTo: { _id: 'u-dev', name: 'Dev Dana' }, ...over,
  });

  it('lets the assigned developer start investigating, but not change severity', async () => {
    const user = userEvent.setup();
    renderApp('/incidents/inc1', {
      ...loggedInAs(DEV),
      'GET /incidents/inc1': ok({ incident: incident() }),
      'GET /incidents/inc1/timeline': ok([]),
      'PATCH /incidents/inc1': ({ body }) => ok({ incident: incident({ status: body.status }) }),
    });
    await screen.findByRole('heading', { name: 'Checkout failing' });
    expect(screen.queryByLabelText('Severity')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Start investigating' }));

    expect(await screen.findByText('Marked as investigating')).toBeInTheDocument();
    expect(api.patch).toHaveBeenCalledWith('/incidents/inc1', { status: 'investigating' });
  });

  it('tells other developers they cannot change the incident', async () => {
    renderApp('/incidents/inc1', {
      ...loggedInAs({ ...DEV, _id: 'someone-else' }),
      'GET /incidents/inc1': ok({ incident: incident() }),
      'GET /incidents/inc1/timeline': ok([]),
    });
    expect(await screen.findByText(/Only an admin or the assigned developer can change/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add note' })).toBeNull();
  });

  it('shows the timeline with who did what, and adds a note', async () => {
    const user = userEvent.setup();
    const entries = [
      { _id: 'e1', action: 'incident_created', details: 'Incident created automatically from an alert', source: 'alert', performedBy: null, createdAt: '2026-01-01T10:00:00Z' },
      { _id: 'e2', action: 'status_changed', details: 'Status changed from open to investigating', source: 'user', performedBy: { name: 'Ada Admin' }, createdAt: '2026-01-01T10:30:00Z' },
    ];
    renderApp('/incidents/inc1', {
      ...loggedInAs(ADMIN),
      'GET /users': list([ADMIN, DEV]),
      'GET /incidents/inc1': ok({ incident: incident() }),
      'GET /incidents/inc1/timeline': () => ok(entries),
      'POST /incidents/inc1/notes': ({ body }) => {
        entries.push({ _id: 'e3', action: 'note_added', details: body.note, source: 'user', performedBy: { name: 'Ada Admin' }, createdAt: '2026-01-01T11:00:00Z' });
        return ok({ entry: entries.at(-1) });
      },
    });

    expect(await screen.findByText('Incident created')).toBeInTheDocument();
    expect(screen.getByText(/Alert system/)).toBeInTheDocument();
    expect(screen.getByText(/Ada Admin ·/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add note' }));
    expect(await screen.findByText('Write a note before saving')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Add an investigation note'), 'Restarted the worker');
    await user.click(screen.getByRole('button', { name: 'Add note' }));
    expect(await screen.findByText('Investigation note')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/incidents/inc1/notes', { note: 'Restarted the worker' });
  });

  it('shows a clear message for an incident that does not exist', async () => {
    renderApp('/incidents/nope', { ...loggedInAs(ADMIN), 'GET /incidents/nope': () => { throw apiError(404, 'Incident not found'); } });
    expect(await screen.findByText('Incident not found')).toBeInTheDocument();
  });
});

describe('Public status page', () => {
  const status = (overall, services) => ok({ overall, availability: 50, services, updatedAt: '2026-01-01T10:00:00Z' });

  it('works without logging in and shows only service health', async () => {
    renderApp('/status', {
      ...loggedOut,
      'GET /status': status('major_outage', [
        { name: 'Checkout API', environment: 'production', status: 'down' },
        { name: 'Search', environment: 'staging', status: 'operational' },
      ]),
    });
    expect(await screen.findByText('Some services are down')).toBeInTheDocument();
    expect(screen.getByText('Checkout API')).toBeInTheDocument();
    expect(screen.getByText('Down')).toBeInTheDocument();
    expect(screen.getByText('Staging')).toBeInTheDocument();
    expect(screen.queryByText('Log in to PulseOps')).toBeNull();
  });

  it('shows the all-clear banner', async () => {
    renderApp('/status', { ...loggedOut, 'GET /status': status('operational', [{ name: 'API', environment: 'production', status: 'operational' }]) });
    expect(await screen.findByText('All systems operational')).toBeInTheDocument();
  });

  it('shows an error with retry when the status cannot load', async () => {
    renderApp('/status', { ...loggedOut, 'GET /status': () => { throw apiError(500, 'Status service unavailable'); } });
    expect(await screen.findByText('Status service unavailable')).toBeInTheDocument();
  });
});
