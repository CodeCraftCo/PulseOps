import { validateLogin, validatePassword, validateRegister, validateIncident, validateService } from '../utils/validation';
import { cleanParams, formatDuration, getErrorMessage, getFieldErrors } from '../utils/helpers';

describe('form validation', () => {
  it('login requires a valid email and a password', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({ email: 'Email is required', password: 'Password is required' });
    expect(validateLogin({ email: 'not-an-email', password: 'x' }).email).toMatch(/valid email/);
    expect(validateLogin({ email: 'a@b.co', password: 'x' })).toEqual({});
  });

  it('password must be 8+ characters with a letter and a number', () => {
    expect(validatePassword('')).toMatch(/required/);
    expect(validatePassword('short1')).toMatch(/8 characters/);
    expect(validatePassword('12345678')).toMatch(/letter/);
    expect(validatePassword('abcdefgh')).toMatch(/number/);
    expect(validatePassword('abcdefg1')).toBe('');
  });

  it('registration checks name, email, password and confirmation', () => {
    const errors = validateRegister({ name: 'A', email: 'bad', password: 'abc', confirmPassword: 'xyz' });
    expect(Object.keys(errors).sort()).toEqual(['confirmPassword', 'email', 'name', 'password']);
    expect(validateRegister({ name: 'Sakshi', email: 's@x.io', password: 'Passw0rd1', confirmPassword: 'Passw0rd1' })).toEqual({});
  });

  it('incident needs a title, a service and a severity', () => {
    expect(validateIncident({ title: 'ab', serviceId: '', severity: '' })).toEqual({
      title: 'Title must be at least 3 characters',
      serviceId: 'Choose the affected service',
      severity: 'Choose a severity',
    });
    expect(validateIncident({ title: 'Checkout down', serviceId: 's1', severity: 'high' })).toEqual({});
  });

  it('service needs a name, an environment and an owner', () => {
    expect(Object.keys(validateService({ name: '', environment: '', owner: '' }))).toEqual(['name', 'environment', 'owner']);
    expect(validateService({ name: 'API', environment: 'production', owner: 'u1' })).toEqual({});
  });
});

describe('helpers', () => {
  it('getErrorMessage prefers validation details, then the server message, then a network message', () => {
    const withDetails = { response: { data: { message: 'Validation failed', details: [{ message: 'Title is required' }, { message: 'Severity is invalid' }] } } };
    expect(getErrorMessage(withDetails)).toBe('Title is required. Severity is invalid');
    expect(getErrorMessage({ response: { data: { message: 'Incident not found' } } })).toBe('Incident not found');
    expect(getErrorMessage({ request: {} })).toMatch(/Cannot reach the server/);
    expect(getErrorMessage({}, 'custom fallback')).toBe('custom fallback');
  });

  it('getFieldErrors maps backend details to field names', () => {
    const err = { response: { data: { details: [{ field: 'email', message: 'Email is invalid' }] } } };
    expect(getFieldErrors(err)).toEqual({ email: 'Email is invalid' });
    expect(getFieldErrors({})).toEqual({});
  });

  it('cleanParams drops empty filters', () => {
    expect(cleanParams({ page: 1, search: '', status: undefined, mine: false, severity: 'high' })).toEqual({ page: 1, severity: 'high' });
  });

  it('formatDuration is human readable', () => {
    expect(formatDuration(null)).toBe('—');
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(135)).toBe('2h 15m');
    expect(formatDuration(60 * 50)).toBe('2d 2h');
  });
});
