import { capitalize } from '../../utils/helpers';

const base = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium';

const SEVERITY = {
  critical: { cls: 'bg-red-50 text-red-700', dot: 'bg-red-600' },
  high: { cls: 'bg-orange-50 text-orange-700', dot: 'bg-orange-500' },
  medium: { cls: 'bg-yellow-50 text-yellow-800', dot: 'bg-yellow-500' },
  low: { cls: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' },
};

const INCIDENT_STATUS = {
  open: 'bg-red-50 text-red-700',
  investigating: 'bg-amber-50 text-amber-800',
  resolved: 'bg-green-50 text-green-700',
};

const SERVICE_STATUS = {
  operational: { cls: 'bg-green-50 text-green-700', dot: 'bg-green-600' },
  degraded: { cls: 'bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
  down: { cls: 'bg-red-50 text-red-700', dot: 'bg-red-600' },
};

export const SeverityBadge = ({ value }) => {
  const s = SEVERITY[value] || SEVERITY.low;
  return (
    <span className={`${base} ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {capitalize(value)}
    </span>
  );
};

export const StatusBadge = ({ value }) => (
  <span className={`${base} ${INCIDENT_STATUS[value] || 'bg-slate-100 text-slate-700'}`}>{capitalize(value)}</span>
);

export const ServiceStatusBadge = ({ value }) => {
  const s = SERVICE_STATUS[value] || SERVICE_STATUS.operational;
  return (
    <span className={`${base} ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {capitalize(value)}
    </span>
  );
};

export const RoleBadge = ({ value }) => (
  <span className={`${base} ${value === 'admin' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-700'}`}>
    {capitalize(value)}
  </span>
);
