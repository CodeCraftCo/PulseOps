import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { AlertOctagon, AlertTriangle, CheckCircle2, Layers, Server } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { ErrorBanner, PageLoader, EmptyState } from '../components/ui/Feedback';
import { SeverityBadge, ServiceStatusBadge, StatusBadge } from '../components/ui/Badges';
import { dashboardApi } from '../services/resources';
import { capitalize, formatDate, getErrorMessage } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';

const SEVERITY_COLORS = { low: '#3B82F6', medium: '#EAB308', high: '#F97316', critical: '#DC2626' };
const STATUS_COLORS = { open: '#DC2626', investigating: '#F59E0B', resolved: '#16A34A' };

function StatCard({ label, value, icon: Icon, tone }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className={`rounded-lg p-2.5 ${tone}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div>
        <p className="text-2xl font-semibold leading-none">{value}</p>
        <p className="mt-1 text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}

const toChartData = (counts) => Object.entries(counts).map(([name, value]) => ({ name, value }));

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, r] = await Promise.all([dashboardApi.stats(), dashboardApi.recent(6)]);
      setStats(s.data);
      setRecent(r.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageLoader label="Loading dashboard…" />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const { totals, bySeverity, byStatus, serviceHealth, services } = stats;
  const severityData = toChartData(bySeverity);
  const statusData = toChartData(byStatus).filter((d) => d.value > 0);

  return (
    <>
      <PageHeader title={`Welcome back, ${user.name.split(' ')[0]}`} subtitle="Here is the current state of your services and incidents." />

      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Services" value={totals.services} icon={Server} tone="bg-blue-50 text-primary" />
        <StatCard label="Total incidents" value={totals.incidents} icon={Layers} tone="bg-slate-100 text-slate-700" />
        <StatCard label="Open incidents" value={totals.open} icon={AlertTriangle} tone="bg-amber-50 text-amber-700" />
        <StatCard label="Critical (unresolved)" value={totals.critical} icon={AlertOctagon} tone="bg-red-50 text-critical" />
        <StatCard label="Resolved" value={totals.resolved} icon={CheckCircle2} tone="bg-green-50 text-success" />
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <h2 className="mb-3 font-semibold">Incidents by severity</h2>
          {totals.incidents === 0 ? (
            <EmptyState title="No incidents yet" message="Charts appear once incidents are reported." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={severityData}>
                  <XAxis dataKey="name" tickFormatter={capitalize} />
                  <YAxis allowDecimals={false} />
                  <Tooltip formatter={(v) => [v, 'Incidents']} labelFormatter={capitalize} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {severityData.map((d) => (
                      <Cell key={d.name} fill={SEVERITY_COLORS[d.name]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-4">
          <h2 className="mb-3 font-semibold">Incidents by status</h2>
          {totals.incidents === 0 ? (
            <EmptyState title="No incidents yet" message="Charts appear once incidents are reported." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                    {statusData.map((d) => (
                      <Cell key={d.name} fill={STATUS_COLORS[d.name]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend formatter={capitalize} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between p-4 pb-2">
            <h2 className="font-semibold">Recent incidents</h2>
            <Link to="/incidents" className="text-sm font-medium text-primary hover:underline">View all</Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState title="No incidents reported" message="When something breaks, it will show up here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead>
                  <tr>
                    <th className="th">Incident</th>
                    <th className="th">Severity</th>
                    <th className="th">Status</th>
                    <th className="th">Reported</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map((i) => (
                    <tr key={i._id}>
                      <td className="td">
                        <Link to={`/incidents/${i._id}`} className="font-medium hover:text-primary">{i.title}</Link>
                        <p className="text-xs text-slate-500">{i.serviceId?.name} · {i.serviceId?.environment}</p>
                      </td>
                      <td className="td"><SeverityBadge value={i.severity} /></td>
                      <td className="td"><StatusBadge value={i.status} /></td>
                      <td className="td whitespace-nowrap text-slate-500">{formatDate(i.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card p-4">
          <h2 className="mb-1 font-semibold">Service health</h2>
          <p className="mb-3 text-sm text-slate-500">
            {serviceHealth.operational} operational · {serviceHealth.degraded} degraded · {serviceHealth.down} down
          </p>
          {services.length === 0 ? (
            <EmptyState title="No services" message="Register a service to start tracking its health." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {services.map((s) => (
                <li key={s._id} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-slate-500">{s.environment}</p>
                  </div>
                  <ServiceStatusBadge value={s.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
