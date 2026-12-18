import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Pagination from '../components/ui/Pagination';
import { ConfirmDialog } from '../components/ui/Modal';
import { SelectField, TextField } from '../components/ui/Field';
import { EmptyState, ErrorBanner, PageLoader } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useDebounce from '../hooks/useDebounce';
import { usersApi } from '../services/resources';
import { cleanParams, formatDate, getErrorMessage } from '../utils/helpers';

export default function UsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [filters, setFilters] = useState({ search: '', role: '', isActive: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDeactivate, setToDeactivate] = useState(null);
  const [busy, setBusy] = useState(false);
  const debouncedSearch = useDebounce(filters.search);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await usersApi.list(cleanParams({ page, limit: 10, search: debouncedSearch, role: filters.role, isActive: filters.isActive }));
      setData({ items: res.data, pagination: res.pagination });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filters.role, filters.isActive]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (name, value) => {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(1);
  };

  const changeRole = async (u, role) => {
    try {
      await usersApi.update(u._id, { role });
      toast.success(`${u.name} is now ${role === 'admin' ? 'an admin' : 'a developer'}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
    load();
  };

  const activate = async (u) => {
    try {
      await usersApi.update(u._id, { isActive: true });
      toast.success(`${u.name} reactivated`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
    load();
  };

  const deactivate = async () => {
    setBusy(true);
    try {
      await usersApi.deactivate(toDeactivate._id);
      toast.success(`${toDeactivate.name} deactivated`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
      setToDeactivate(null);
      load();
    }
  };

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <>
      <PageHeader title="Users" subtitle="Manage roles and access. Deactivated users can no longer log in." />

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <TextField label="Search" placeholder="Name or email" value={filters.search} onChange={(e) => setFilter('search', e.target.value)} className="pl-9" />
          <Search className="pointer-events-none absolute bottom-2.5 left-3 h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>
        <SelectField label="Role" placeholder="All roles" options={[{ value: 'admin', label: 'Admin' }, { value: 'developer', label: 'Developer' }]} value={filters.role} onChange={(e) => setFilter('role', e.target.value)} />
        <SelectField label="Account" placeholder="Active and inactive" options={[{ value: 'true', label: 'Active' }, { value: 'false', label: 'Deactivated' }]} value={filters.isActive} onChange={(e) => setFilter('isActive', e.target.value)} />
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {!error && (
        <div className="card overflow-hidden">
          {loading ? (
            <PageLoader label="Loading users…" />
          ) : data.items.length === 0 ? (
            <EmptyState title="No users found" message={hasFilters ? 'Try clearing a filter.' : 'No users have registered yet.'} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="th">User</th>
                      <th className="th">Role</th>
                      <th className="th">Account</th>
                      <th className="th">Joined</th>
                      <th className="th text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.items.map((u) => {
                      const isMe = u._id === me._id;
                      return (
                        <tr key={u._id} className="hover:bg-slate-50">
                          <td className="td">
                            <p className="font-medium">{u.name} {isMe && <span className="text-xs text-slate-400">(you)</span>}</p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </td>
                          <td className="td">
                            <select
                              aria-label={`Role for ${u.name}`}
                              className="input w-auto py-1"
                              value={u.role}
                              disabled={isMe}
                              onChange={(e) => changeRole(u, e.target.value)}
                            >
                              <option value="developer">Developer</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td className="td">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${u.isActive ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                              {u.isActive ? 'Active' : 'Deactivated'}
                            </span>
                          </td>
                          <td className="td whitespace-nowrap text-slate-500">{formatDate(u.createdAt)}</td>
                          <td className="td text-right">
                            {!isMe && (u.isActive ? (
                              <Button variant="secondary" onClick={() => setToDeactivate(u)}>Deactivate</Button>
                            ) : (
                              <Button variant="secondary" onClick={() => activate(u)}>Reactivate</Button>
                            ))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={data.pagination} onPageChange={setPage} />
            </>
          )}
        </div>
      )}

      {toDeactivate && (
        <ConfirmDialog
          danger
          title={`Deactivate ${toDeactivate.name}?`}
          message="They will be logged out and unable to sign in. Their incident history stays. You can reactivate them later."
          confirmLabel="Deactivate"
          loading={busy}
          onConfirm={deactivate}
          onCancel={() => setToDeactivate(null)}
        />
      )}
    </>
  );
}
