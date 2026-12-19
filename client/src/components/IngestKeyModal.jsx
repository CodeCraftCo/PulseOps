import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import Modal from './ui/Modal';
import Button from './ui/Button';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { servicesApi } from '../services/resources';
import { formatDate, getErrorMessage } from '../utils/helpers';

// Lets an admin create, replace or revoke the key an external app uses to send alerts.
export default function IngestKeyModal({ service, onClose, onChanged }) {
  const toast = useToast();
  const [newKey, setNewKey] = useState('');
  const [hasKey, setHasKey] = useState(Boolean(service.ingestKeyCreatedAt));
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // When the API is reached through a relative path (e.g. /api behind a Vercel proxy), show the full URL.
  const configured = api.defaults.baseURL;
  const base = configured.startsWith('/') ? `${window.location.origin}${configured}` : configured;
  const example = `curl -X POST ${base}/alerts/ingest \\\n  -H "x-api-key: ${newKey || '<your-key>'}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"message":"Payment gateway timeout after 3000ms","severity":"high","source":"payments-api"}'`;

  const generate = async () => {
    setBusy(true);
    try {
      const res = await servicesApi.createIngestKey(service._id);
      setNewKey(res.data.ingestKey);
      setHasKey(true);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async () => {
    setBusy(true);
    try {
      await servicesApi.revokeIngestKey(service._id);
      setNewKey('');
      setHasKey(false);
      toast.success('Key revoked. Alerts using it are now rejected.');
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(newKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy. Select the key and copy it manually.');
    }
  };

  return (
    <Modal
      title={`Alert API key · ${service.name}`}
      onClose={onClose}
      footer={<Button variant="secondary" onClick={onClose}>Close</Button>}
    >
      <p className="text-sm text-slate-600">
        External applications send alerts to this service with an API key. Each service has its own key.
      </p>

      {newKey && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="mb-2 text-sm font-medium text-amber-900">Copy this key now. It will not be shown again.</p>
          <div className="flex gap-2">
            <input readOnly aria-label="New API key" value={newKey} className="input font-mono text-xs" onFocus={(e) => e.target.select()} />
            <Button variant="secondary" onClick={copy} aria-label="Copy key">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      )}

      <p className="mt-4 text-sm">
        Status:{' '}
        <strong>{hasKey ? (newKey ? 'Key created just now' : `Key created ${formatDate(service.ingestKeyCreatedAt)}`) : 'No key yet'}</strong>
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button loading={busy} onClick={generate}>{hasKey ? 'Replace key' : 'Create key'}</Button>
        {hasKey && <Button variant="danger" loading={busy} onClick={revoke}>Revoke key</Button>}
      </div>
      {hasKey && <p className="mt-2 text-xs text-slate-500">Replacing the key immediately stops the old one from working.</p>}

      <h3 className="mt-5 text-sm font-semibold">Send a test alert</h3>
      <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">{example}</pre>
    </Modal>
  );
}
