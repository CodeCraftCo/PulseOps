import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Pagination from '../components/ui/Pagination';
import { SelectField, TextField } from '../components/ui/Field';
import { EmptyState, ErrorBanner, PageLoader } from '../components/ui/Feedback';
import { SeverityBadge, StatusBadge } from '../components/ui/Badges';
import useDebounce from '../hooks/useDebounce';
import { alertsApi, servicesApi } from '../services/resources';
import { SEVERITIES, capitalize, cleanParams, formatDate, getErrorMessage } from '../utils/helpers';

const EMPTY = { search: '', severity: '', serviceId: '' };

export default function AlertsPage() {
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [services, setServices] = useState([]);
  const [data, setData] = useState({ items: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const debouncedSearch = useDebounce(filters.search);

  useEffect(() => {
    servicesApi.list({ limit: 100 }).then((r) => setServices(r.data)).catch(() => setServices([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await alertsApi.list(cleanParams({ page, limit: 15, search: debouncedSearch, severity: filters.severity, serviceId: filters.serviceId }));
      setData({ items: res.data, pagination: res.pagination });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filters.severity, filters.serviceId]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (name, value) => {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(1);
  };
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <>
      <PageHeader title="Alerts" subtitle="Every alert received from your applications. Repeated alerts are grouped into one incident." />

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <TextField label="Search" placeholder="Alert message" value={filters.search} onChange={(e) => setFilter('search', e.target.value)} className="pl-9" />
          <Search className="pointer-events-none absolute bottom-2.5 left-3 h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>
        <SelectField label="Severity" placeholder="All severities" options={SEVERITIES.map((v) => ({ value: v, label: capitalize(v) }))} value={filters.severity} onChange={(e) => setFilter('severity', e.target.value)} />
        <SelectField label="Service" placeholder="All services" options={services.map((s) => ({ value: s._id, label: `${s.name} (${s.environment})` }))} value={filters.serviceId} onChange={(e) => setFilter('serviceId', e.target.value)} />
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {!error && (
        <div className="card overflow-hidden">
          {loading ? (
            <PageLoader label="Loading alerts…" />
          ) : data.items.length === 0 ? (
            <EmptyState
              title={hasFilters ? 'No alerts match these filters' : 'No alerts received yet'}
              message={hasFilters ? 'Try clearing a filter.' : 'Create an alert API key on the Services page, then send your first alert.'}
              action={hasFilters ? <Button variant="secondary" onClick={() => { setFilters(EMPTY); setPage(1); }}>Clear filters</Button> : <Link to="/services"><Button>Go to services</Button></Link>}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="th">Received</th>
                      <th className="th">Alert</th>
                      <th className="th">Severity</th>
                      <th className="th">Service</th>
                      <th className="th">Incident</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.items.map((a) => (
                      <tr key={a._id} className="hover:bg-slate-50">
                        <td className="td whitespace-nowrap text-slate-500">{formatDate(a.receivedAt)}</td>
                        <td className="td">
                          <p className="max-w-md break-words">{a.message}</p>
                          <p className="text-xs text-slate-500">from {a.source}</p>
                        </td>
                        <td className="td"><SeverityBadge value={a.severity} /></td>
                        <td className="td">{a.serviceId?.name} <span className="text-xs text-slate-500">({a.serviceId?.environment})</span></td>
                        <td className="td">
                          {a.incidentId ? (
                            <div>
                              <Link to={`/incidents/${a.incidentId._id}`} className="font-medium hover:text-primary">{a.incidentId.title}</Link>
                              <div className="mt-1 flex items-center gap-2">
                                <StatusBadge value={a.incidentId.status} />
                                {a.incidentId.occurrenceCount > 1 && <span className="text-xs text-slate-500">grouped ×{a.incidentId.occurrenceCount}</span>}
                              </div>
                            </div>
                          ) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={data.pagination} onPageChange={setPage} />
            </>
          )}
        </div>
      )}
    </>
  );
}
