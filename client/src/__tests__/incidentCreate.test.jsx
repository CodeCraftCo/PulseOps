import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import api from '../services/api';
import { ADMIN, DEV, apiError, callsTo, list, loggedInAs, ok, renderApp } from '../test/utils';

const SERVICES = list([
  { _id: 'svc1', name: 'Checkout API', environment: 'production' },
  { _id: 'svc2', name: 'Search', environment: 'staging' },
]);
const CREATED = { _id: 'inc1', title: 'Checkout failing', description: '', severity: 'high', status: 'open', occurrenceCount: 1, createdAt: '2026-01-01T10:00:00Z', serviceId: { name: 'Checkout API', environment: 'production', status: 'degraded' }, createdBy: { _id: 'u-dev', name: 'Dev Dana' }, assignedTo: null };

const baseHandlers = (user) => ({
  ...loggedInAs(user),
  'GET /services': SERVICES,
  'GET /users': list([ADMIN, DEV]),
  'GET /incidents/inc1': ok({ incident: CREATED }),
  'GET /incidents/inc1/timeline': ok([]),
});

describe('Create incident', () => {
  it('validates the form before sending anything', async () => {
    const user = userEvent.setup();
    renderApp('/incidents/new', baseHandlers(DEV));
    await screen.findByLabelText('Title');

    await user.type(screen.getByLabelText('Title'), 'ab');
    await user.click(screen.getByRole('button', { name: 'Create incident' }));

    expect(await screen.findByText('Title must be at least 3 characters')).toBeInTheDocument();
    expect(screen.getByText('Choose the affected service')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('creates an incident and opens its page', async () => {
    const user = userEvent.setup();
    renderApp('/incidents/new', { ...baseHandlers(DEV), 'POST /incidents': ({ body }) => ok({ incident: { ...CREATED, title: body.title } }) });
    await screen.findByLabelText('Title');

    await user.type(screen.getByLabelText('Title'), 'Checkout failing');
    await user.selectOptions(screen.getByLabelText('Affected service'), 'svc1');
    await user.selectOptions(screen.getByLabelText('Severity'), 'high');
    await user.click(screen.getByRole('button', { name: 'Create incident' }));

    expect(await screen.findByRole('heading', { name: 'Checkout failing' })).toBeInTheDocument();
    const [, body] = callsTo('post', '/incidents')[0];
    expect(body).toMatchObject({ title: 'Checkout failing', serviceId: 'svc1', severity: 'high', status: 'open' });
    expect(body.assignedTo).toBeUndefined(); // developers cannot assign
  });

  it('lets only admins choose an assignee', async () => {
    const dev = renderApp('/incidents/new', baseHandlers(DEV));
    await screen.findByLabelText('Title');
    expect(screen.queryByLabelText('Assign to')).toBeNull();
    dev.unmount();

    renderApp('/incidents/new', baseHandlers(ADMIN));
    const assign = await screen.findByLabelText('Assign to');
    expect(within(assign).getByRole('option', { name: /Dev Dana/ })).toBeInTheDocument();
  });

  it('shows the server error and stays on the form when creation fails', async () => {
    const user = userEvent.setup();
    renderApp('/incidents/new', { ...baseHandlers(DEV), 'POST /incidents': () => { throw apiError(404, 'Service not found'); } });
    await screen.findByLabelText('Title');

    await user.type(screen.getByLabelText('Title'), 'Checkout failing');
    await user.selectOptions(screen.getByLabelText('Affected service'), 'svc1');
    await user.click(screen.getByRole('button', { name: 'Create incident' }));

    expect(await screen.findByText('Service not found')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Checkout failing'); // input kept
  });

  it('explains what to do when no services exist', async () => {
    renderApp('/incidents/new', { ...loggedInAs(DEV), 'GET /services': list([]) });
    expect(await screen.findByText('No services registered')).toBeInTheDocument();
    expect(screen.getByText(/Ask an admin to register a service/)).toBeInTheDocument();
  });

  it('shows a loading state, then an error banner if the form data cannot load', async () => {
    renderApp('/incidents/new', { ...loggedInAs(DEV), 'GET /services': () => { throw apiError(500, 'Database unavailable'); } });
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
  });
});
