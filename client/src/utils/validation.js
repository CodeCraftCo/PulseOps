// Client-side checks. The backend validates everything again - these just give fast feedback.
const EMAIL = /^\S+@\S+\.\S+$/;

export const validateLogin = ({ email, password }) => {
  const errors = {};
  if (!email.trim()) errors.email = 'Email is required';
  else if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
};

export const validatePassword = (password) => {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Za-z]/.test(password)) return 'Password must contain a letter';
  if (!/\d/.test(password)) return 'Password must contain a number';
  return '';
};

export const validateRegister = ({ name, email, password, confirmPassword }) => {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!email.trim()) errors.email = 'Email is required';
  else if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address';
  const passwordError = validatePassword(password);
  if (passwordError) errors.password = passwordError;
  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  return errors;
};

export const validateIncident = ({ title, serviceId, severity }) => {
  const errors = {};
  if (title.trim().length < 3) errors.title = 'Title must be at least 3 characters';
  if (!serviceId) errors.serviceId = 'Choose the affected service';
  if (!severity) errors.severity = 'Choose a severity';
  return errors;
};

export const validateService = ({ name, environment, owner }) => {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Service name must be at least 2 characters';
  if (!environment) errors.environment = 'Choose an environment';
  if (!owner) errors.owner = 'Choose an owner';
  return errors;
};
