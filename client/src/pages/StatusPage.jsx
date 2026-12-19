import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, AlertTriangle, XOctagon } from 'lucide-react';
import { ServiceStatusBadge } from '../components/ui/Badges';
import { ErrorBanner, PageLoader } from '../components/ui/Feedback';
import { statusApi } from '../services/resources';
import { capitalize, getErrorMessage } from '../utils/helpers';

const BANNERS = {
  operational: { text: 'All systems operational', icon: CheckCircle2, cls: 'bg-green-50 border-green-200 text-green-800' },
  degraded: { text: 'Some services are degraded', icon: AlertTriangle, cls: 'bg-amber-50 border-amber-200 text-amber-900' },
  major_outage: { text: 'Some services are down', icon: XOctagon, cls: 'bg-red-50 border-red-200 text-red-800' },
};

// PUBLIC page: no login. Shows health only - never incident details.
export default function StatusPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await statusApi.get();
      setData(res.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000); // refresh every 30 seconds
    return () => clearInterval(timer);
  }, [load]);

  const banner = data ? BANNERS[data.overall] : null;
  const environments = data ? [...new Set(data.services.map((s) => s.environment))] : [];

  return (
    <div className="min-h-screen bg-surface">
      <header className="bg-sidebar">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 text-white">
          <div className="flex items-center gap-2">
            <Activity className="h-6 w-6 text-primary" aria-hidden="true" />
            <span className="text-lg font-semibold">PulseOps status</span>
          </div>
          <Link to="/login" className="text-sm text-slate-300 underline hover:text-white">Team login</Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl p-4 sm:py-8">
        {error && <ErrorBanner message={error} onRetry={load} />}
        {!data && !error && <PageLoader label="Checking service status…" />}

        {data && (
          <>
            <div role="status" className={`flex items-center gap-3 rounded-xl border p-5 ${banner.cls}`}>
              <banner.icon className="h-7 w-7 shrink-0" aria-hidden="true" />
              <div>
                <h1 className="text-xl font-semibold">{banner.text}</h1>
                {data.availability !== null && <p className="text-sm">{data.availability}% of services are operational right now.</p>}
              </div>
            </div>

            {data.services.length === 0 ? (
              <p className="mt-6 text-center text-sm text-slate-500">No services are being monitored yet.</p>
            ) : (
              environments.map((env) => (
                <section key={env} className="card mt-6">
                  <h2 className="border-b border-slate-100 px-4 py-3 font-semibold">{capitalize(env)}</h2>
                  <ul className="divide-y divide-slate-100">
                    {data.services.filter((s) => s.environment === env).map((s) => (
                      <li key={`${s.name}-${s.environment}`} className="flex items-center justify-between gap-3 px-4 py-3">
                        <span className="font-medium">{s.name}</span>
                        <ServiceStatusBadge value={s.status} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))
            )}
            <p className="mt-6 text-center text-xs text-slate-500">
              Updates automatically every 30 seconds. Last checked {new Date(data.updatedAt).toLocaleTimeString()}.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
