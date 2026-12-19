import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowRightLeft, BellRing, CheckCircle2, FilePlus2, MessageSquare, Pencil, RotateCcw, ShieldAlert, UserCheck } from 'lucide-react';
import Button from './ui/Button';
import { TextAreaField } from './ui/Field';
import { ErrorBanner, PageLoader } from './ui/Feedback';
import { useToast } from '../context/ToastContext';
import { incidentsApi } from '../services/resources';
import { formatDate, getErrorMessage } from '../utils/helpers';

const ACTIONS = {
  incident_created: { icon: FilePlus2, tone: 'bg-blue-50 text-primary', label: 'Incident created' },
  alert_received: { icon: BellRing, tone: 'bg-amber-50 text-amber-700', label: 'Alert received' },
  severity_updated: { icon: ShieldAlert, tone: 'bg-orange-50 text-orange-700', label: 'Severity updated' },
  status_changed: { icon: ArrowRightLeft, tone: 'bg-slate-100 text-slate-700', label: 'Status changed' },
  developer_assigned: { icon: UserCheck, tone: 'bg-indigo-50 text-indigo-700', label: 'Assignment changed' },
  details_updated: { icon: Pencil, tone: 'bg-slate-100 text-slate-700', label: 'Details updated' },
  note_added: { icon: MessageSquare, tone: 'bg-green-50 text-green-700', label: 'Investigation note' },
  incident_resolved: { icon: CheckCircle2, tone: 'bg-green-50 text-success', label: 'Incident resolved' },
  incident_reopened: { icon: RotateCcw, tone: 'bg-red-50 text-critical', label: 'Incident reopened' },
};

const whoDid = (entry) => {
  if (entry.performedBy?.name) return entry.performedBy.name;
  return entry.source === 'alert' ? 'Alert system' : 'System';
};

// refreshKey: change it (e.g. incident.updatedAt) to reload after the incident is edited elsewhere.
export default function IncidentTimeline({ incidentId, canAddNote, refreshKey }) {
  const toast = useToast();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await incidentsApi.timeline(incidentId);
      setEntries(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const submitNote = async (e) => {
    e.preventDefault();
    if (!note.trim()) return setNoteError('Write a note before saving');
    setNoteError('');
    setSaving(true);
    try {
      await incidentsApi.addNote(incidentId, note.trim());
      setNote('');
      toast.success('Note added');
      await load();
    } catch (err) {
      setNoteError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card mt-4 p-5" aria-label="Incident timeline">
      <h2 className="mb-4 font-semibold">Timeline</h2>

      {canAddNote && (
        <form onSubmit={submitNote} noValidate className="mb-6 space-y-2">
          <TextAreaField label="Add an investigation note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} error={noteError} placeholder="What did you check? What did you find?" />
          <Button type="submit" loading={saving}>Add note</Button>
        </form>
      )}

      {loading ? (
        <PageLoader label="Loading timeline…" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : entries.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-slate-500"><AlertCircle className="h-4 w-4" aria-hidden="true" />No activity recorded yet.</p>
      ) : (
        <ol className="space-y-4">
          {[...entries].reverse().map((entry) => {
            const meta = ACTIONS[entry.action] || ACTIONS.details_updated;
            const Icon = meta.icon;
            return (
              <li key={entry._id} className="flex gap-3">
                <div className={`mt-0.5 h-8 w-8 shrink-0 rounded-full p-1.5 ${meta.tone}`}>
                  <Icon className="h-full w-full" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{meta.label}</p>
                  {entry.details && <p className="whitespace-pre-wrap break-words text-sm text-slate-600">{entry.details}</p>}
                  <p className="mt-0.5 text-xs text-slate-500">
                    {whoDid(entry)} · {formatDate(entry.createdAt)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
