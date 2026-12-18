// Single source of truth for allowed values used by models, validators and services.
module.exports = {
  ROLES: { ADMIN: 'admin', DEVELOPER: 'developer' },
  SEVERITIES: ['low', 'medium', 'high', 'critical'],
  INCIDENT_STATUSES: ['open', 'investigating', 'resolved'],
  SERVICE_STATUSES: ['operational', 'degraded', 'down'],
  ENVIRONMENTS: ['development', 'staging', 'production'],
  TIMELINE_ACTIONS: [
    'incident_created',
    'alert_received',
    'severity_updated',
    'status_changed',
    'developer_assigned',
    'details_updated',
    'note_added',
    'incident_resolved',
    'incident_reopened',
  ],
  TIMELINE_SOURCES: ['user', 'system', 'alert'],
  // Statuses a developer may set on an incident assigned to them.
  DEVELOPER_ALLOWED_STATUSES: ['investigating', 'resolved'],
};
