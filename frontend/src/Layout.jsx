// Navbar (only links the role may use) + page area.
import { NavLink } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function Layout({ pages, children }) {
  const { user, logout } = useAuth();
  return (
    <>
      <nav className="nav">
        <strong>FFP</strong>
        {pages.map((p) => (
          <NavLink key={p.path} to={p.path} end>{p.label}</NavLink>
        ))}
        <span className="spacer" />
        <span>{user.full_name} ({user.role})</span>
        <button onClick={logout}>Logout</button>
      </nav>
      <main className="page">{children}</main>
    </>
  );
}
