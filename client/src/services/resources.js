// Thin wrappers so pages never build URLs by hand.
import api from './api';

const unwrap = (promise) => promise.then((res) => res.data);

export const incidentsApi = {
  list: (params) => unwrap(api.get('/incidents', { params })),
  get: (id) => unwrap(api.get(`/incidents/${id}`)),
  create: (body) => unwrap(api.post('/incidents', body)),
  update: (id, body) => unwrap(api.patch(`/incidents/${id}`, body)),
  remove: (id) => unwrap(api.delete(`/incidents/${id}`)),
  timeline: (id) => unwrap(api.get(`/incidents/${id}/timeline`)),
  addNote: (id, note) => unwrap(api.post(`/incidents/${id}/notes`, { note })),
};

export const servicesApi = {
  list: (params) => unwrap(api.get('/services', { params })),
  get: (id) => unwrap(api.get(`/services/${id}`)),
  create: (body) => unwrap(api.post('/services', body)),
  update: (id, body) => unwrap(api.patch(`/services/${id}`, body)),
  remove: (id) => unwrap(api.delete(`/services/${id}`)),
  createIngestKey: (id) => unwrap(api.post(`/services/${id}/ingest-key`)),
  revokeIngestKey: (id) => unwrap(api.delete(`/services/${id}/ingest-key`)),
};

export const usersApi = {
  list: (params) => unwrap(api.get('/users', { params })),
  update: (id, body) => unwrap(api.patch(`/users/${id}`, body)),
  deactivate: (id) => unwrap(api.delete(`/users/${id}`)),
};

export const dashboardApi = {
  stats: () => unwrap(api.get('/dashboard/stats')),
  recent: (limit = 6) => unwrap(api.get('/dashboard/recent-incidents', { params: { limit } })),
  analytics: (days) => unwrap(api.get('/dashboard/analytics', { params: { days } })),
};

export const alertsApi = {
  list: (params) => unwrap(api.get('/alerts', { params })),
};

export const statusApi = {
  get: () => unwrap(api.get('/status')),
};
