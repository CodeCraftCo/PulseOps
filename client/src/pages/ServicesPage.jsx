import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Pagination from '../components/ui/Pagination';
import { ConfirmDialog } from '../components/ui/Modal';
import { SelectField, TextField } from '../components/ui/Field';
import { EmptyState, ErrorBanner, PageLoader } from '../components/ui/Feedback';
import { ServiceStatusBadge } from '../components/ui/Badges';
import IngestKeyModal from '../components/IngestKeyModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useDebounce from '../hooks/useDebounce';
import { servicesApi } from '../services/resources';
import { ENVIRONMENTS, SERVICE_STATUSES, capitalize, cleanParams, getErrorMessage } from '../utils/helpers';

const toOptions = (list) => list.map((v) => ({ value: v, label: capitalize(v) }));

export default function ServicesPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [filters, setFilters] = useState({ search: '', environment: '', status: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [keyService, setKeyService] = useState(null);
  const debouncedSearch = useDebounce(filters.search);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await servicesApi.list(cleanParams({ page, limit: 10, search: debouncedSearch, environment: filters.environment, status: filters.status }));
      setData({ items: res.data, pagination: res.pagination });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filters.environment, filters.status]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (name, value) => {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(1);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await servicesApi.remove(toDelete._id);
      toast.success(`${toDelete.name} deleted`);
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <>
      <PageHeader
        title="Services"
        subtitle="The applications you monitor. Health updates automatically from open incidents."
        actions={isAdmin && <Link to="/services/new"><Button><Plus className="h-4 w-4" aria-hidden="true" />Add service</Button></Link>}
      />

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <TextField label="Search" placeholder="Service name" value={filters.search} onChange={(e) => setFilter('search', e.target.value)} className="pl-9" />
          <Search className="pointer-events-none absolute bottom-2.5 left-3 h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>
        <SelectField label="Environment" placeholder="All environments" options={toOptions(ENVIRONMENTS)} value={filters.environment} onChange={(e) => setFilter('environment', e.target.value)} />
        <SelectField label="Health" placeholder="Any health" options={toOptions(SERVICE_STATUSES)} value={filters.status} onChange={(e) => setFilter('status', e.target.value)} />
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {!error && (
        <div className="card overflow-hidden">
          {loading ? (
            <PageLoader label="Loading services…" />
          ) : data.items.length === 0 ? (
            <EmptyState
              title={hasFilters ? 'No services match these filters' : 'No services registered'}
              message={hasFilters ? 'Try clearing a filter.' : isAdmin ? 'Add your first service to start tracking its health.' : 'An admin has not registered any services yet.'}
              action={!hasFilters && isAdmin && <Link to="/services/new"><Button>Add service</Button></Link>}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="th">Service</th>
                      <th className="th">Environment</th>
                      <th className="th">Owner</th>
                      <th className="th">Health</th>
                      {isAdmin && <th className="th">Alert key</th>}
                      {isAdmin && <th className="th text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.items.map((s) => (
                      <tr key={s._id} className="hover:bg-slate-50">
                        <td className="td">
                          <p className="font-medium">{s.name}</p>
                          {s.description && <p className="max-w-xs truncate text-xs text-slate-500">{s.description}</p>}
                        </td>
                        <td className="td">{capitalize(s.environment)}</td>
                        <td className="td">{s.owner?.name || '—'}</td>
                        <td className="td"><ServiceStatusBadge value={s.status} /></td>
                        {isAdmin && <td className="td text-xs text-slate-500">{s.ingestKeyCreatedAt ? 'Active' : 'Not set'}</td>}
                        {isAdmin && (
                          <td className="td">
                            <div className="flex justify-end gap-1">
                              <button onClick={() => setKeyService(s)} aria-label={`Alert key for ${s.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-primary">
                                <KeyRound className="h-4 w-4" />
                              </button>
                              <Link to={`/services/${s._id}/edit`} aria-label={`Edit ${s.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-primary">
                                <Pencil className="h-4 w-4" />
                              </Link>
                              <button onClick={() => setToDelete(s)} aria-label={`Delete ${s.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-critical">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        )}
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

      {keyService && (
        <IngestKeyModal service={keyService} onClose={() => setKeyService(null)} onChanged={() => { load(); }} />
      )}

      {toDelete && (
        <ConfirmDialog
          danger
          title={`Delete ${toDelete.name}?`}
          message="Its resolved incidents and alert history will be deleted too. A service with unresolved incidents cannot be deleted."
          confirmLabel="Delete service"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
