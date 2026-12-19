import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import ProtectedRoute, { GuestRoute } from './ProtectedRoute';
import DashboardLayout from '../layouts/DashboardLayout';
import { PageLoader } from '../components/ui/Feedback';

// Pages load on demand (lazy) so the first page load stays small.
const LoginPage = lazy(() => import('../pages/LoginPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const IncidentsPage = lazy(() => import('../pages/IncidentsPage'));
const IncidentFormPage = lazy(() => import('../pages/IncidentFormPage'));
const IncidentDetailsPage = lazy(() => import('../pages/IncidentDetailsPage'));
const ServicesPage = lazy(() => import('../pages/ServicesPage'));
const ServiceFormPage = lazy(() => import('../pages/ServiceFormPage'));
const UsersPage = lazy(() => import('../pages/UsersPage'));
const ProfilePage = lazy(() => import('../pages/ProfilePage'));
const AlertsPage = lazy(() => import('../pages/AlertsPage'));
const AnalyticsPage = lazy(() => import('../pages/AnalyticsPage'));
const StatusPage = lazy(() => import('../pages/StatusPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

const adminOnly = (page) => <ProtectedRoute roles={['admin']}>{page}</ProtectedRoute>;

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
        <Route path="/status" element={<StatusPage />} />

        <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<DashboardPage />} />
          <Route path="incidents" element={<IncidentsPage />} />
          <Route path="incidents/new" element={<IncidentFormPage />} />
          <Route path="incidents/:id" element={<IncidentDetailsPage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="analytics" element={adminOnly(<AnalyticsPage />)} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="services/new" element={adminOnly(<ServiceFormPage />)} />
          <Route path="services/:id/edit" element={adminOnly(<ServiceFormPage />)} />
          <Route path="users" element={adminOnly(<UsersPage />)} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
