import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import api from '../services/api';
import { ADMIN, DEV, dashboardHandlers, list, loggedInAs, loggedOut, ok, renderApp } from '../test/utils';

describe('Protected routes', () => {
  it('shows a loading state while the session is being checked', async () => {
    renderApp('/', { 'GET /auth/me': () => new Promise(() => {}) }); // never answers
    expect(await screen.findByText('Checking your session…')).toBeInTheDocument();
  });

  it('sends a logged-out visitor to the login page', async () => {
    renderApp('/incidents', loggedOut);
    expect(await screen.findByText('Log in to PulseOps')).toBeInTheDocument();
  });

  it('keeps a logged-in user away from the login page', async () => {
    renderApp('/login', { ...loggedInAs(DEV), ...dashboardHandlers });
    expect(await screen.findByText(/Welcome back, Dev/)).toBeInTheDocument();
  });

  it('hides admin navigation and blocks admin pages for developers', async () => {
    renderApp('/users', { ...loggedInAs(DEV), ...dashboardHandlers });
    // redirected to the dashboard instead of the users page
    expect(await screen.findByText(/Welcome back, Dev/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Users' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Analytics' })).toBeNull();
    expect(api.get).not.toHaveBeenCalledWith('/users', expect.anything());
  });

  it('lets admins open the users page', async () => {
    renderApp('/users', { ...loggedInAs(ADMIN), 'GET /users': list([ADMIN, DEV]) });
    expect(await screen.findByText('Manage roles and access. Deactivated users can no longer log in.')).toBeInTheDocument();
    expect(await screen.findByText('Dev Dana')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Analytics' })).toBeInTheDocument();
  });

  it('hides service management controls from developers', async () => {
    renderApp('/services', {
      ...loggedInAs(DEV),
      'GET /services': list([{ _id: 's1', name: 'Checkout API', environment: 'production', status: 'operational', owner: { name: 'Ada' } }]),
    });
    expect(await screen.findByText('Checkout API')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Add service/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Delete Checkout API/ })).toBeNull();
  });

  it('logs out and returns to the login page', async () => {
    const user = userEvent.setup();
    renderApp('/', { ...loggedInAs(ADMIN), ...dashboardHandlers, 'POST /auth/logout': ok(null) });
    await screen.findByText(/Welcome back, Ada/);

    await user.click(screen.getByRole('button', { name: 'Logout' }));

    expect(await screen.findByText('Log in to PulseOps')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/auth/logout');
  });

  it('shows the 404 page for unknown routes', async () => {
    renderApp('/definitely-not-a-page', loggedOut);
    expect(await screen.findByText(/doesn't exist/)).toBeInTheDocument();
  });
});
