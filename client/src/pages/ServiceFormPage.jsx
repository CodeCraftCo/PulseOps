import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import { SelectField, TextAreaField, TextField } from '../components/ui/Field';
import { ErrorBanner, PageLoader } from '../components/ui/Feedback';
import { useToast } from '../context/ToastContext';
import { servicesApi, usersApi } from '../services/resources';
import { ENVIRONMENTS, capitalize, getErrorMessage, getFieldErrors } from '../utils/helpers';
import { validateService } from '../utils/validation';

export default function ServiceFormPage() {
  const { id } = useParams(); // present when editing
  const isEdit = Boolean(id);
  const toast = useToast();
  const navigate = useNavigate();
  const [owners, setOwners] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', environment: 'production', owner: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const requests = [usersApi.list({ isActive: 'true', limit: 100 })];
    if (isEdit) requests.push(servicesApi.get(id));
    Promise.all(requests)
      .then(([u, s]) => {
        setOwners(u.data);
        if (s) {
          const svc = s.data.service;
          setForm({ name: svc.name, description: svc.description || '', environment: svc.environment, owner: svc.owner?._id || '' });
        }
      })
      .catch((err) => setLoadError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateService(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const body = { ...form, name: form.name.trim(), description: form.description.trim() };
      if (isEdit) await servicesApi.update(id, body);
      else await servicesApi.create(body);
      toast.success(isEdit ? 'Service updated' : 'Service created');
      navigate('/services');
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
      <PageHeader title={isEdit ? 'Edit service' : 'Add service'} subtitle="A service is an application or component you want to monitor." />
      <form onSubmit={handleSubmit} noValidate className="card max-w-2xl space-y-4 p-6">
        <TextField label="Service name" name="name" value={form.name} onChange={handleChange} error={errors.name} placeholder="e.g. Payments API" />
        <TextAreaField label="Description" name="description" rows={3} value={form.description} onChange={handleChange} error={errors.description} />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Environment" name="environment" options={ENVIRONMENTS.map((v) => ({ value: v, label: capitalize(v) }))} value={form.environment} onChange={handleChange} error={errors.environment} />
          <SelectField label="Owner" name="owner" placeholder="Choose an owner" options={owners.map((u) => ({ value: u._id, label: u.name }))} value={form.owner} onChange={handleChange} error={errors.owner} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Link to="/services"><Button variant="secondary">Cancel</Button></Link>
          <Button type="submit" loading={submitting}>{isEdit ? 'Save changes' : 'Create service'}</Button>
        </div>
      </form>
    </>
  );
}
