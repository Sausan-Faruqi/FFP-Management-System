import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Volunteers from './pages/Volunteers';
import Campaigns from './pages/Campaigns';
import Assignments from './pages/Assignments';
import Donors from './pages/Donors';
import Donations from './pages/Donations';
import Beneficiaries from './pages/Beneficiaries';
import Distributions from './pages/Distributions';
import Staff from './pages/Staff';
import Reports from './pages/Reports';

const A = 'Administrator', C = 'Coordinator', E = 'Data Entry';

export const pages = [
  { path: '/',              label: 'Dashboard',     roles: [A, C, E], el: <Dashboard /> },
  { path: '/volunteers',    label: 'Volunteers',    roles: [A, C, E], el: <Volunteers /> },
  { path: '/campaigns',     label: 'Campaigns',     roles: [A, C, E], el: <Campaigns /> },
  { path: '/assignments',   label: 'Assignments',   roles: [A, C],    el: <Assignments /> },
  { path: '/donors',        label: 'Donors',        roles: [A, E],    el: <Donors /> },
  { path: '/donations',     label: 'Donations',     roles: [A, C, E], el: <Donations /> },
  { path: '/beneficiaries', label: 'Beneficiaries', roles: [A, E],    el: <Beneficiaries /> },
  { path: '/distributions', label: 'Distributions', roles: [A, C, E], el: <Distributions /> },
  { path: '/staff',         label: 'Staff',         roles: [A],       el: <Staff /> },
  { path: '/reports',       label: 'Reports',       roles: [A],       el: <Reports /> },
];

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <p style={{ padding: 20 }}>Loading...</p>;
  if (!user) return <Login />;
  const allowed = pages.filter((p) => p.roles.includes(user.role));
  return (
    <Layout pages={allowed}>
      <Routes>
        {allowed.map((p) => <Route key={p.path} path={p.path} element={p.el} />)}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  );
}
