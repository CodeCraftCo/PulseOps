import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import api from '../services/api';
import { ADMIN, apiError, dashboardHandlers, loggedOut, networkError, ok, renderApp } from '../test/utils';

const fillLogin = async (user, email, password) => {
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Log in' }));
};

describe('Login form', () => {
  it('shows validation errors and does not call the API when the form is empty', async () => {
    const user = userEvent.setup();
    renderApp('/login', loggedOut);
    await screen.findByText('Log in to PulseOps');

    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('rejects a badly formatted email before calling the API', async () => {
    const user = userEvent.setup();
    renderApp('/login', loggedOut);
    await screen.findByText('Log in to PulseOps');

    await fillLogin(user, 'not-an-email', 'whatever1');

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('shows the server message when the credentials are wrong', async () => {
    const user = userEvent.setup();
    renderApp('/login', { ...loggedOut, 'POST /auth/login': () => { throw apiError(401, 'Invalid email or password'); } });
    await screen.findByText('Log in to PulseOps');

    await fillLogin(user, 'ada@test.com', 'WrongPass1');

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('shows a friendly message when the server cannot be reached', async () => {
    const user = userEvent.setup();
    renderApp('/login', { ...loggedOut, 'POST /auth/login': () => { throw networkError(); } });
    await screen.findByText('Log in to PulseOps');

    await fillLogin(user, 'ada@test.com', 'Passw0rd1');

    expect(await screen.findByText(/Cannot reach the server/)).toBeInTheDocument();
  });

  it('logs in and lands on the dashboard', async () => {
    const user = userEvent.setup();
    renderApp('/login', { ...loggedOut, ...dashboardHandlers, 'POST /auth/login': ok({ user: ADMIN }) });
    await screen.findByText('Log in to PulseOps');

    await fillLogin(user, 'ada@test.com', 'Passw0rd1');

    expect(await screen.findByText(/Welcome back, Ada/)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/auth/login', { email: 'ada@test.com', password: 'Passw0rd1' });
  });
});

describe('Register form', () => {
  it('validates every field and checks the passwords match', async () => {
    const user = userEvent.setup();
    renderApp('/register', loggedOut);
    await screen.findByText('Create your account');

    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Full name'), 'Sakshi');
    await user.type(screen.getByLabelText('Email'), 's@test.com');
    await user.type(screen.getByLabelText('Password'), 'Passw0rd1');
    await user.type(screen.getByLabelText('Confirm password'), 'Different1');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('registers and sends the user to the login page', async () => {
    const user = userEvent.setup();
    renderApp('/register', { ...loggedOut, 'POST /auth/register': ok({ user: DEV_LIKE }) });
    await screen.findByText('Create your account');

    await user.type(screen.getByLabelText('Full name'), 'Sakshi');
    await user.type(screen.getByLabelText('Email'), 's@test.com');
    await user.type(screen.getByLabelText('Password'), 'Passw0rd1');
    await user.type(screen.getByLabelText('Confirm password'), 'Passw0rd1');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Log in to PulseOps')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/auth/register', { name: 'Sakshi', email: 's@test.com', password: 'Passw0rd1' });
  });

  it('shows a duplicate-email error from the server', async () => {
    const user = userEvent.setup();
    renderApp('/register', { ...loggedOut, 'POST /auth/register': () => { throw apiError(409, 'Email is already registered'); } });
    await screen.findByText('Create your account');

    await user.type(screen.getByLabelText('Full name'), 'Sakshi');
    await user.type(screen.getByLabelText('Email'), 's@test.com');
    await user.type(screen.getByLabelText('Password'), 'Passw0rd1');
    await user.type(screen.getByLabelText('Confirm password'), 'Passw0rd1');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Email is already registered'));
  });
});

const DEV_LIKE = { _id: 'new', name: 'Sakshi', email: 's@test.com', role: 'developer' };
