import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Pagination from '../components/ui/Pagination';
import { SelectField, TextField } from '../components/ui/Field';
import { EmptyState, ErrorBanner, PageLoader } from '../components/ui/Feedback';
import { SeverityBadge, StatusBadge } from '../components/ui/Badges';
import useDebounce from '../hooks/useDebounce';
import { incidentsApi, servicesApi } from '../services/resources';
import { INCIDENT_STATUSES, SEVERITIES, capitalize, cleanParams, formatDate, getErrorMessage } from '../utils/helpers';

const toOptions = (list) => list.map((v) => ({ value: v, label: capitalize(v) }));
const EMPTY_FILTERS = { search: '', status: '', severity: '', serviceId: '', mine: false };

export default function IncidentsPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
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
      const res = await incidentsApi.list(
        cleanParams({
          page,
          limit: 10,
          search: debouncedSearch,
          status: filters.status,
          severity: filters.severity,
          serviceId: filters.serviceId,
          assignedTo: filters.mine ? 'me' : '',
        })
      );
      setData({ items: res.data, pagination: res.pagination });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filters.status, filters.severity, filters.serviceId, filters.mine]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (name, value) => {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(1);
  };

  const hasFilters = Object.entries(filters).some(([, v]) => v);

  return (
    <>
      <PageHeader
        title="Incidents"
        subtitle="Everything that has gone wrong, and who is handling it."
        actions={
          <Link to="/incidents/new">
            <Button><Plus className="h-4 w-4" aria-hidden="true" />New incident</Button>
          </Link>
        }
      />

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <TextField label="Search" placeholder="Title or description" value={filters.search} onChange={(e) => setFilter('search', e.target.value)} className="pl-9" />
          <Search className="pointer-events-none absolute bottom-2.5 left-3 h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>
        <SelectField label="Status" placeholder="All statuses" options={toOptions(INCIDENT_STATUSES)} value={filters.status} onChange={(e) => setFilter('status', e.target.value)} />
        <SelectField label="Severity" placeholder="All severities" options={toOptions(SEVERITIES)} value={filters.severity} onChange={(e) => setFilter('severity', e.target.value)} />
        <SelectField label="Service" placeholder="All services" options={services.map((s) => ({ value: s._id, label: `${s.name} (${s.environment})` }))} value={filters.serviceId} onChange={(e) => setFilter('serviceId', e.target.value)} />
        <div className="flex items-end justify-between gap-2">
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" checked={filters.mine} onChange={(e) => setFilter('mine', e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
            Assigned to me
          </label>
          {hasFilters && (
            <Button variant="ghost" onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }}>Clear</Button>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {!error && (
        <div className="card overflow-hidden">
          {loading ? (
            <PageLoader label="Loading incidents…" />
          ) : data.items.length === 0 ? (
            <EmptyState
              title={hasFilters ? 'No incidents match these filters' : 'No incidents yet'}
              message={hasFilters ? 'Try clearing a filter or searching for something else.' : 'Create the first incident to start tracking an issue.'}
              action={!hasFilters && <Link to="/incidents/new"><Button>New incident</Button></Link>}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="th">Incident</th>
                      <th className="th">Severity</th>
                      <th className="th">Status</th>
                      <th className="th">Assigned to</th>
                      <th className="th">Reported</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.items.map((i) => (
                      <tr key={i._id} className="hover:bg-slate-50">
                        <td className="td">
                          <Link to={`/incidents/${i._id}`} className="font-medium hover:text-primary">{i.title}</Link>
                          <p className="text-xs text-slate-500">
                            {i.serviceId?.name} · {i.serviceId?.environment}
                            {i.occurrenceCount > 1 && ` · seen ${i.occurrenceCount} times`}
                          </p>
                        </td>
                        <td className="td"><SeverityBadge value={i.severity} /></td>
                        <td className="td"><StatusBadge value={i.status} /></td>
                        <td className="td">{i.assignedTo?.name || <span className="text-slate-400">Unassigned</span>}</td>
                        <td className="td whitespace-nowrap text-slate-500">{formatDate(i.createdAt)}</td>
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
