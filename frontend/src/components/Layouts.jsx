import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { ENTITIES, ENTITY_ORDER, canCreate } from '../entities.js';
import { ROLE_LABEL } from '../format.js';
import CookieBanner from './CookieBanner.jsx';
import Footer from './Footer.jsx';

export function PublicLayout() {
  const { user } = useAuth();
  return (
    <div className="site">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">ARMS</Link>
          <nav className="topnav">
            <a href="/#features">Features</a>
            <a href="/#about">About</a>
            <Link to="/terms">Terms</Link>
            {user ? (
              <Link to="/dashboard" className="btn primary">Open dashboard</Link>
            ) : (
              <Link to="/login" className="btn primary">Sign in</Link>
            )}
          </nav>
        </div>
      </header>
      <main className="site-main"><Outlet /></main>
      <Footer />
      <CookieBanner />
    </div>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const createAllowed = ENTITY_ORDER.some((k) => canCreate(ENTITIES[k], user));

  const signOut = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/dashboard" className="brand">ARMS</Link>
        <nav className="sidenav">
          <NavLink to="/dashboard">Dashboard</NavLink>
          {ENTITY_ORDER.map((k) => (
            <NavLink key={k} to={`/records/${k}`}>{ENTITIES[k].navLabel}</NavLink>
          ))}
          {createAllowed && <NavLink to="/records/new">New record</NavLink>}
          <NavLink to="/account">My account</NavLink>
        </nav>
      </aside>
      <div className="shell-main">
        <header className="appbar">
          <div className="who">
            <span className="avatar" aria-hidden="true">{(user.first_name || user.username).charAt(0).toUpperCase()}</span>
            <span>{user.first_name || user.username}</span>
            <span className="role-pill">{ROLE_LABEL[user.role]}{user.department_name ? `, ${user.department_name}` : ''}</span>
          </div>
          <button className="btn" onClick={signOut}>Sign out</button>
        </header>
        <main className="content"><Outlet /></main>
        <Footer />
      </div>
      <CookieBanner />
    </div>
  );
}
