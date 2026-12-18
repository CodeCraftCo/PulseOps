export const SEVERITIES = ['low', 'medium', 'high', 'critical'];
export const INCIDENT_STATUSES = ['open', 'investigating', 'resolved'];
export const SERVICE_STATUSES = ['operational', 'degraded', 'down'];
export const ENVIRONMENTS = ['development', 'staging', 'production'];

export const capitalize = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');

export const formatDate = (value) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

// Turns any Axios error into one readable sentence for the user.
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const data = error?.response?.data;
  if (data?.details?.length) return data.details.map((d) => d.message || d).join('. ');
  if (data?.message) return data.message;
  if (error?.request && !error?.response) return 'Cannot reach the server. Check your connection and try again.';
  return fallback;
};

// Maps backend validation details ([{field, message}]) to { field: message } for inline form errors.
export const getFieldErrors = (error) => {
  const details = error?.response?.data?.details;
  if (!Array.isArray(details)) return {};
  return details.reduce((acc, d) => (d.field ? { ...acc, [d.field]: d.message } : acc), {});
};

// Removes empty values so they are not sent as filters.
export const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== false));
