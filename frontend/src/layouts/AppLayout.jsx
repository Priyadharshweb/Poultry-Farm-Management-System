import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, Feather, LogOut } from 'lucide-react';
import { NAV, TITLES } from './nav';
import { healthApi } from '../api';
import { fmtDate, todayISO } from '../utils/format';
import { useAuth } from '../auth/AuthContext';

function useBackendStatus() {
  const [s, setS] = useState({ state: 'wait', info: null });
  useEffect(() => {
    let alive = true;
    const check = () =>
      healthApi.db()
        .then((info) => alive && setS({ state: info?.status === 'UP' ? 'up' : 'down', info }))
        .catch(() => alive && setS({ state: 'down', info: null }));
    check();
    const t = setInterval(check, 45000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return s;
}

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const status = useBackendStatus();
  const { user, isAdmin, logout } = useAuth();
  useEffect(() => setOpen(false), [pathname]);

  const base = '/' + (pathname.split('/')[1] || '');
  const title = TITLES[base] || 'Poultry Farm Management';
  const label = { up: 'Backend connected', down: 'Backend offline', wait: 'Checking backend…' }[status.state];

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="brand">
          <div className="brand-mark"><Feather size={22} /></div>
          <div>
            <div className="brand-name">Poultry Farm</div>
            <div className="brand-sub">Flock, feed & egg tracking</div>
          </div>
        </div>
        <nav className="nav">
          {NAV.filter((g) => !g.adminOnly || isAdmin).map((g) => (
            <div key={g.group}>
              <div className="nav-group">{g.group}</div>
              {g.items.map((it) => (
                <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => (isActive ? 'active' : '')}>
                  <it.icon size={18} /> {it.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          {isAdmin ? (status.info?.schemaUser ? `${status.info.schemaUser} @ ${status.info.container}` : 'Oracle schema: —') : (user?.fullName || '')}
        </div>
      </aside>
      <div className={`scrim ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={22} /></button>
          <span className="topbar-title">{title}</span>
          <span className="spacer" />
          <span className="topbar-date">{fmtDate(todayISO())}</span>
          <span className={`status-pill ${status.state === 'up' ? '' : status.state}`} title={status.info?.farms !== undefined ? `${isAdmin ? 'All data' : 'Your data'}: ${status.info.farms} farms · ${status.info.sheds} sheds · ${status.info.flocks} flocks` : undefined}>
            <span className="dot" /> {label}
          </span>
          <span className="topbar-user" title={user?.username}>{user?.fullName}</span>
          <button className="btn btn-sm" onClick={logout}><LogOut size={14} /> Log out</button>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
