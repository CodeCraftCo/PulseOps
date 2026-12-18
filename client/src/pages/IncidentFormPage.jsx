import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import { SelectField, TextAreaField, TextField } from '../components/ui/Field';
import { EmptyState, ErrorBanner, PageLoader } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { incidentsApi, servicesApi, usersApi } from '../services/resources';
import { SEVERITIES, capitalize, getErrorMessage, getFieldErrors } from '../utils/helpers';
import { validateIncident } from '../utils/validation';

export default function IncidentFormPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState({ title: '', description: '', serviceId: '', severity: 'medium', status: 'open', assignedTo: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([servicesApi.list({ limit: 100 }), isAdmin ? usersApi.list({ isActive: 'true', limit: 100 }) : Promise.resolve({ data: [] })])
      .then(([s, u]) => {
        setServices(s.data);
        setUsers(u.data);
      })
      .catch((err) => setLoadError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [isAdmin]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateIncident(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const body = { title: form.title.trim(), description: form.description.trim(), serviceId: form.serviceId, severity: form.severity, status: form.status };
      if (isAdmin && form.assignedTo) body.assignedTo = form.assignedTo;
      const res = await incidentsApi.create(body);
      toast.success('Incident created');
      navigate(`/incidents/${res.data.incident._id}`);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader />;
  if (loadError) return <ErrorBanner message={loadError} />;

  return (
    <>
      <PageHeader title="New incident" subtitle="Describe what is wrong and which service it affects." />
      {services.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No services registered"
            message={isAdmin ? 'An incident must belong to a service. Register one first.' : 'Ask an admin to register a service before you report an incident.'}
            action={isAdmin && <Link to="/services/new"><Button>Add a service</Button></Link>}
          />
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="card max-w-2xl space-y-4 p-6">
          <TextField label="Title" name="title" value={form.title} onChange={handleChange} error={errors.title} placeholder="e.g. Checkout requests are timing out" />
          <TextAreaField label="Description" name="description" value={form.description} onChange={handleChange} error={errors.description} hint="What happened, when it started, and who is affected." />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Affected service" name="serviceId" placeholder="Choose a service" options={services.map((s) => ({ value: s._id, label: `${s.name} (${s.environment})` }))} value={form.serviceId} onChange={handleChange} error={errors.serviceId} />
            <SelectField label="Severity" name="severity" options={SEVERITIES.map((v) => ({ value: v, label: capitalize(v) }))} value={form.severity} onChange={handleChange} error={errors.severity} />
            <SelectField label="Status" name="status" options={[{ value: 'open', label: 'Open' }, { value: 'investigating', label: 'Investigating' }]} value={form.status} onChange={handleChange} />
            {isAdmin && (
              <SelectField label="Assign to" name="assignedTo" placeholder="Unassigned" options={users.map((u) => ({ value: u._id, label: `${u.name} (${u.role})` }))} value={form.assignedTo} onChange={handleChange} error={errors.assignedTo} />
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Link to="/incidents"><Button variant="secondary">Cancel</Button></Link>
            <Button type="submit" loading={submitting}>Create incident</Button>
          </div>
        </form>
      )}
    </>
  );
}
