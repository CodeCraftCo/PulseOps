import { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import PageHeader from '../components/ui/PageHeader';
import { SelectField } from '../components/ui/Field';
import { EmptyState, ErrorBanner, PageLoader } from '../components/ui/Feedback';
import { dashboardApi } from '../services/resources';
import { formatDuration, getErrorMessage } from '../utils/helpers';

function Metric({ label, value, hint }) {
  return (
    <div className="card p-4">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm font-medium">{label}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export default function AnalyticsPage() {
  const [days, setDays] = useState('14');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.analytics(days);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  const series = data
    ? data.incidentsPerDay.map((d, i) => ({ date: d.date.slice(5), incidents: d.count, alerts: data.alertsPerDay[i].count }))
    : [];

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="How incidents and alerts are trending across all services."
        actions={
          <div className="w-40">
            <SelectField label="Period" options={[{ value: '7', label: 'Last 7 days' }, { value: '14', label: 'Last 14 days' }, { value: '30', label: 'Last 30 days' }]} value={days} onChange={(e) => setDays(e.target.value)} />
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={load} />}
      {loading && !data && <PageLoader label="Loading analytics…" />}

      {data && !error && (
        <div className={loading ? 'opacity-60' : ''}>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key numbers">
            <Metric label="Mean time to resolve" value={formatDuration(data.meanTimeToResolveMinutes)} hint={`across ${data.resolvedCount} resolved incident${data.resolvedCount === 1 ? '' : 's'}`} />
            <Metric label="Alerts received" value={data.totalAlerts} hint="all time" />
            <Metric label="Duplicates grouped" value={data.duplicatesGrouped} hint="alerts that did not create a new incident" />
            <Metric label="Resolved incidents" value={data.resolvedCount} hint="all time" />
          </section>

          <section className="card mt-4 p-4">
            <h2 className="mb-3 font-semibold">Incidents and alerts per day</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="incidents" name="Incidents" stroke="#DC2626" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="alerts" name="Alerts" stroke="#2563EB" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="card mt-4 p-4">
            <h2 className="mb-3 font-semibold">Services with the most incidents</h2>
            {data.topServices.length === 0 ? (
              <EmptyState title="No incidents yet" message="This chart fills in as incidents are reported." />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.topServices.map((s) => ({ ...s, label: `${s.name} (${s.environment})` }))} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="label" width={170} />
                    <Tooltip />
                    <Bar dataKey="incidents" name="Incidents" fill="#2563EB" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
