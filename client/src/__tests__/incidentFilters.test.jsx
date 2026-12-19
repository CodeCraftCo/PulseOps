import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ADMIN, apiError, callsTo, list, loggedInAs, renderApp } from '../test/utils';

const make = (n, over = {}) => ({
  _id: `i${n}`, title: `Incident ${n}`, description: '', severity: 'low', status: 'open', occurrenceCount: 1,
  createdAt: '2026-01-01T10:00:00Z', serviceId: { name: 'Checkout API', environment: 'production' }, assignedTo: null, ...over,
});

const DATA = [
  make(1, { title: 'Payment timeout', severity: 'critical', status: 'open' }),
  make(2, { title: 'Slow search', severity: 'medium', status: 'investigating', assignedTo: { name: 'Ada' } }),
  make(3, { title: 'Broken logo', severity: 'low', status: 'resolved' }),
  ...Array.from({ length: 9 }, (_, i) => make(i + 4, { title: `Filler ${i + 4}` })),
]; // 12 incidents

// A tiny fake server: filters the data the same way the real API does.
const incidentsHandler = ({ params = {} }) => {
  let rows = DATA;
  if (params.search) rows = rows.filter((r) => r.title.toLowerCase().includes(params.search.toLowerCase()));
  if (params.status) rows = rows.filter((r) => r.status === params.status);
  if (params.severity) rows = rows.filter((r) => r.severity === params.severity);
  if (params.assignedTo === 'me') rows = rows.filter((r) => r.assignedTo);
  const page = params.page || 1;
  const limit = params.limit || 10;
  return list(rows.slice((page - 1) * limit, page * limit), { total: rows.length, page, limit, totalPages: Math.max(Math.ceil(rows.length / limit), 1) });
};

const handlers = (over = {}) => ({
  ...loggedInAs(ADMIN),
  'GET /services': list([{ _id: 'svc1', name: 'Checkout API', environment: 'production' }]),
  'GET /incidents': incidentsHandler,
  ...over,
});

const lastParams = () => callsTo('get', '/incidents').at(-1)[1].params;

describe('Incident list: loading, search and filters', () => {
  it('shows a loading indicator, then the incidents with pagination info', async () => {
    let release;
    renderApp('/incidents', handlers({ 'GET /incidents': (ctx) => new Promise((resolve) => { release = () => resolve(incidentsHandler(ctx)); }) }));

    expect(await screen.findByText('Loading incidents…')).toBeInTheDocument();
    await waitFor(() => expect(release).toBeDefined());
    release();

    expect(await screen.findByText('Payment timeout')).toBeInTheDocument();
    expect(screen.getByText(/Showing 1.10 of 12/)).toBeInTheDocument();
  });

  it('searches by text (debounced) and sends the search term to the API', async () => {
    const user = userEvent.setup();
    renderApp('/incidents', handlers());
    await screen.findByText('Payment timeout');

    await user.type(screen.getByLabelText('Search'), 'slow');

    await waitFor(() => expect(screen.queryByText('Payment timeout')).toBeNull());
    expect(screen.getByText('Slow search')).toBeInTheDocument();
    expect(lastParams()).toMatchObject({ search: 'slow', page: 1 });
  });

  it('filters by status and by severity', async () => {
    const user = userEvent.setup();
    renderApp('/incidents', handlers());
    await screen.findByText('Payment timeout');

    await user.selectOptions(screen.getByLabelText('Status'), 'resolved');
    await waitFor(() => expect(screen.queryByText('Payment timeout')).toBeNull());
    expect(screen.getByText('Broken logo')).toBeInTheDocument();
    expect(lastParams().status).toBe('resolved');

    await user.selectOptions(screen.getByLabelText('Status'), '');
    await user.selectOptions(screen.getByLabelText('Severity'), 'critical');
    expect(await screen.findByText('Payment timeout')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Broken logo')).toBeNull());
    expect(lastParams().severity).toBe('critical');
  });

  it('filters to incidents assigned to me', async () => {
    const user = userEvent.setup();
    renderApp('/incidents', handlers());
    await screen.findByText('Payment timeout');

    await user.click(screen.getByLabelText('Assigned to me'));

    await waitFor(() => expect(screen.queryByText('Payment timeout')).toBeNull());
    expect(screen.getByText('Slow search')).toBeInTheDocument();
    expect(lastParams().assignedTo).toBe('me');
  });

  it('shows an empty state for no matches and clears the filters', async () => {
    const user = userEvent.setup();
    renderApp('/incidents', handlers());
    await screen.findByText('Payment timeout');

    await user.type(screen.getByLabelText('Search'), 'zzzz');
    expect(await screen.findByText('No incidents match these filters')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(await screen.findByText('Payment timeout')).toBeInTheDocument();
    expect(screen.getByLabelText('Search')).toHaveValue('');
  });

  it('shows a different empty state when there are no incidents at all', async () => {
    renderApp('/incidents', handlers({ 'GET /incidents': () => list([]) }));
    expect(await screen.findByText('No incidents yet')).toBeInTheDocument();
  });

  it('goes to the next page', async () => {
    const user = userEvent.setup();
    renderApp('/incidents', handlers());
    await screen.findByText('Payment timeout');

    await user.click(screen.getByRole('button', { name: 'Next page' }));

    expect(await screen.findByText(/Showing 11.12 of 12/)).toBeInTheDocument();
    expect(lastParams().page).toBe(2);
    expect(screen.queryByText('Payment timeout')).toBeNull();
  });

  it('shows an error banner and recovers when "Try again" is pressed', async () => {
    const user = userEvent.setup();
    let fail = true;
    renderApp('/incidents', handlers({ 'GET /incidents': (ctx) => { if (fail) throw apiError(500, 'Something broke on the server'); return incidentsHandler(ctx); } }));

    expect(await screen.findByText('Something broke on the server')).toBeInTheDocument();

    fail = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Payment timeout')).toBeInTheDocument();
    expect(screen.queryByText('Something broke on the server')).toBeNull();
  });

  it('each row links to the incident page', async () => {
    renderApp('/incidents', handlers());
    const link = await screen.findByRole('link', { name: 'Payment timeout' });
    expect(link).toHaveAttribute('href', '/incidents/i1');
    const row = link.closest('tr');
    expect(within(row).getByText('Critical')).toBeInTheDocument();
  });
});
