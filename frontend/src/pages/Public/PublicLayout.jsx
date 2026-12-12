import { Link, NavLink, Outlet } from 'react-router-dom';
import { Feather } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';

/** Frame of the public website: navigation bar, page, footer. Anyone can open these pages without signing in. */
export default function PublicLayout() {
  const { status, user } = useAuth();
  const signedIn = status === 'authed';
  const active = ({ isActive }) => (isActive ? 'active' : '');

  return (
    <div className="pub-page">
      <header className="pub-header">
        <div className="pub-wrap pub-header-row">
          <Link to="/" className="pub-brand" aria-label="Poultry Farm Management System home">
            <span className="pub-brand-mark"><Feather size={20} /></span>
            <span className="pub-brand-name">Poultry Farm Management System</span>
          </Link>
          <nav className="pub-nav" aria-label="Site">
            <NavLink to="/" end className={active}>Home</NavLink>
            <NavLink to="/about" className={active}>About Us</NavLink>
            {signedIn ? (
              <Link to="/dashboard" className="pub-btn pub-btn-solid">Dashboard{user?.fullName ? ` · ${user.fullName.split(' ')[0]}` : ''}</Link>
            ) : (
              <>
                <NavLink to="/login" className={active}>Login</NavLink>
                <Link to="/signup" className="pub-btn pub-btn-solid">Sign Up</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="pub-main"><Outlet /></main>
      <footer className="pub-footer">
        <div className="pub-wrap pub-footer-row">
          <div>
            <div className="pub-footer-brand"><Feather size={16} /> Poultry Farm Management System</div>
            <p>Records for farms, sheds, flocks, feed, mortality, vaccination and egg production, in one place.</p>
          </div>
          <div className="pub-footer-links">
            <Link to="/">Home</Link>
            <Link to="/about">About Us</Link>
            {signedIn ? <Link to="/dashboard">Dashboard</Link> : <><Link to="/login">Login</Link><Link to="/signup">Sign Up</Link></>}
          </div>
        </div>
        <div className="pub-wrap pub-copy">© {new Date().getFullYear()} Poultry Farm Management System</div>
      </footer>
    </div>
  );
}
