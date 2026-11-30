// Routes + role guard. Pages not built yet show "Coming soon".
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import Login from './pages/Login';
import Volunteers from './pages/Volunteers';

const A = 'Administrator', C = 'Coordinator', E = 'Data Entry';
const Soon = ({ name }) => <h2>{name} - coming soon</h2>;

// One list drives both the routes and the navbar.
export const pages = [
  { path: '/',              label: 'Dashboard',     roles: [A, C, E], el: <Soon name="Dashboard" /> },
  { path: '/volunteers',    label: 'Volunteers',    roles: [A, C, E], el: <Volunteers /> },
  { path: '/campaigns',     label: 'Campaigns',     roles: [A, C, E], el: <Soon name="Campaigns" /> },
  { path: '/assignments',   label: 'Assignments',   roles: [A, C],    el: <Soon name="Assignments" /> },
  { path: '/donors',        label: 'Donors',        roles: [A, E],    el: <Soon name="Donors" /> },
  { path: '/donations',     label: 'Donations',     roles: [A, C, E], el: <Soon name="Donations" /> },
  { path: '/beneficiaries', label: 'Beneficiaries', roles: [A, E],    el: <Soon name="Beneficiaries" /> },
  { path: '/distributions', label: 'Distributions', roles: [A, C, E], el: <Soon name="Distributions" /> },
  { path: '/staff',         label: 'Staff',         roles: [A],       el: <Soon name="Staff" /> },
  { path: '/reports',       label: 'Reports',       roles: [A],       el: <Soon name="Reports" /> },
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
