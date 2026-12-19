import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Modal, { ConfirmDialog } from '../components/ui/Modal';
import { SelectField, TextAreaField, TextField } from '../components/ui/Field';
import { ErrorBanner, PageLoader } from '../components/ui/Feedback';
import IncidentTimeline from '../components/IncidentTimeline';
import { SeverityBadge, ServiceStatusBadge, StatusBadge } from '../components/ui/Badges';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { incidentsApi, usersApi } from '../services/resources';
import { INCIDENT_STATUSES, SEVERITIES, capitalize, formatDate, getErrorMessage } from '../utils/helpers';

const toOptions = (list) => list.map((v) => ({ value: v, label: capitalize(v) }));

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm">{children}</dd>
    </div>
  );
}

export default function IncidentDetailsPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [manage, setManage] = useState({ severity: '', status: '', assignedTo: '' });
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', description: '' });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const applyIncident = useCallback((inc) => {
    setIncident(inc);
    setManage({ severity: inc.severity, status: inc.status, assignedTo: inc.assignedTo?._id || '' });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await incidentsApi.get(id);
      applyIncident(res.data.incident);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, applyIncident]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (isAdmin) usersApi.list({ isActive: 'true', limit: 100 }).then((r) => setUsers(r.data)).catch(() => setUsers([]));
  }, [isAdmin]);

  if (loading) return <PageLoader label="Loading incident…" />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const isAssignee = incident.assignedTo?._id === user._id;
  const canUpdate = isAdmin || isAssignee;
  const canAddNote = canUpdate || incident.createdBy?._id === user._id;

  const save = async (changes, successMessage) => {
    setSaving(true);
    try {
      const res = await incidentsApi.update(incident._id, changes);
      applyIncident(res.data.incident);
      toast.success(successMessage);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      setSaving(false);
    }
  };

  // Admin: send only the fields that actually changed.
  const handleAdminSave = () => {
    const changes = {};
    if (manage.severity !== incident.severity) changes.severity = manage.severity;
    if (manage.status !== incident.status) changes.status = manage.status;
    if (manage.assignedTo !== (incident.assignedTo?._id || '')) changes.assignedTo = manage.assignedTo || null;
    if (!Object.keys(changes).length) return toast.error('No changes to save');
    return save(changes, 'Incident updated');
  };

  const openEdit = () => {
    setEditForm({ title: incident.title, description: incident.description || '' });
    setEditing(true);
  };

  const handleEditSave = async () => {
    if (editForm.title.trim().length < 3) return toast.error('Title must be at least 3 characters');
    const ok = await save({ title: editForm.title.trim(), description: editForm.description.trim() }, 'Details updated');
    if (ok) setEditing(false);
    return ok;
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await incidentsApi.remove(incident._id);
      toast.success('Incident deleted');
      navigate('/incidents', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <>
      <Link to="/incidents" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-primary">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All incidents
      </Link>

      <PageHeader
        title={incident.title}
        subtitle={`Reported ${formatDate(incident.createdAt)} by ${incident.createdBy?.name || 'an automated alert'}`}
        actions={
          <>
            {canUpdate && <Button variant="secondary" onClick={openEdit}><Pencil className="h-4 w-4" aria-hidden="true" />Edit details</Button>}
            {isAdmin && <Button variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" aria-hidden="true" />Delete</Button>}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap gap-2">
            <SeverityBadge value={incident.severity} />
            <StatusBadge value={incident.status} />
          </div>
          <h2 className="mb-1 text-sm font-semibold">Description</h2>
          <p className="whitespace-pre-wrap text-sm text-slate-700">{incident.description || 'No description provided.'}</p>

          <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <Detail label="Service">
              {incident.serviceId?.name} ({incident.serviceId?.environment})
              <div className="mt-1"><ServiceStatusBadge value={incident.serviceId?.status} /></div>
            </Detail>
            <Detail label="Assigned to">{incident.assignedTo ? `${incident.assignedTo.name}` : 'Unassigned'}</Detail>
            <Detail label="Times seen">{incident.occurrenceCount}</Detail>
            <Detail label="Last seen">{formatDate(incident.lastOccurrence)}</Detail>
            <Detail label="First seen">{formatDate(incident.firstOccurrence)}</Detail>
            <Detail label="Resolved">{formatDate(incident.resolvedAt)}</Detail>
          </dl>
        </div>

        <div className="card h-fit p-5">
          <h2 className="mb-3 font-semibold">Manage incident</h2>
          {isAdmin ? (
            <div className="space-y-3">
              <SelectField label="Severity" options={toOptions(SEVERITIES)} value={manage.severity} onChange={(e) => setManage({ ...manage, severity: e.target.value })} />
              <SelectField label="Status" options={toOptions(INCIDENT_STATUSES)} value={manage.status} onChange={(e) => setManage({ ...manage, status: e.target.value })} />
              <SelectField label="Assigned to" placeholder="Unassigned" options={users.map((u) => ({ value: u._id, label: u.name }))} value={manage.assignedTo} onChange={(e) => setManage({ ...manage, assignedTo: e.target.value })} />
              <Button loading={saving} onClick={handleAdminSave} className="w-full">Save changes</Button>
            </div>
          ) : isAssignee ? (
            <div className="space-y-2">
              <p className="text-sm text-slate-500">This incident is assigned to you.</p>
              {incident.status === 'open' && (
                <Button loading={saving} onClick={() => save({ status: 'investigating' }, 'Marked as investigating')} className="w-full">Start investigating</Button>
              )}
              {incident.status !== 'resolved' && (
                <Button variant="secondary" loading={saving} onClick={() => save({ status: 'resolved' }, 'Incident resolved')} className="w-full">Mark as resolved</Button>
              )}
              {incident.status === 'resolved' && <p className="text-sm text-slate-500">Resolved. Only an admin can reopen it.</p>}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Only an admin or the assigned developer can change this incident.</p>
          )}
        </div>
      </div>

      <IncidentTimeline incidentId={incident._id} canAddNote={canAddNote} refreshKey={incident.updatedAt} />

      {editing && (
        <Modal
          title="Edit incident details"
          onClose={() => setEditing(false)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
              <Button loading={saving} onClick={handleEditSave}>Save details</Button>
            </>
          }
        >
          <div className="space-y-4">
            <TextField label="Title" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
            <TextAreaField label="Description" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <ConfirmDialog
          danger
          title="Delete this incident?"
          message="The incident and its history will be removed permanently. The service status will be recalculated."
          confirmLabel="Delete incident"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}
