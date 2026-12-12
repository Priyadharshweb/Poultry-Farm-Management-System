import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AxiosError } from 'axios';
import client, { setAuthToken } from '../api/client';
import App from '../App';
import { ToastProvider } from '../hooks/useToast';
import { AuthProvider } from '../auth/AuthContext';

let calls;
let handlers;

function fail(config, status, message) {
  throw new AxiosError(message, 'ERR_BAD_REQUEST', config, {}, { status, statusText: 'x', data: { message }, headers: {}, config });
}

beforeEach(() => {
  calls = [];
  handlers = {};
  sessionStorage.clear();
  setAuthToken(null);
  client.defaults.adapter = async (config) => {
    const key = `${config.method.toUpperCase()} ${config.url}`;
    const auth = config.headers?.get ? config.headers.get('Authorization') : config.headers?.Authorization;
    calls.push({ key, auth, body: config.data ? JSON.parse(config.data) : null });
    const h = handlers[key];
    let out = h ? h(config) : (key === 'GET /health/db' ? { status: 'UP' } : []);
    if (out && out.__status) {
      if (out.__status >= 400) fail(config, out.__status, out.message);
      out = out.data;
    }
    return { data: out, status: 200, statusText: 'OK', headers: {}, config, request: {} };
  };
});

const err = (status, message) => () => ({ __status: status, message });
const MANAGER = { id: 5, username: 'manager1', fullName: 'Farm Manager', email: 'm@x.com', phone: '1', role: 'FARM_MANAGER' };
const ADMIN = { id: 1, username: 'admin', fullName: 'The Admin', email: 'a@x.com', phone: '1', role: 'ADMIN' };

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider><AuthProvider><App /></AuthProvider></ToastProvider>
    </MemoryRouter>,
  );
}
function saveSession(user) {
  sessionStorage.setItem('poultry.session', JSON.stringify({ token: 'tok-' + user.id, user }));
  handlers['GET /auth/me'] = () => user;
}

describe('public website', () => {
  it('Home is the landing page at / and needs no sign-in or API call', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Smart Poultry Farm Management System' })).toBeTruthy();
    const nav = screen.getByRole('navigation', { name: /site/i });
    for (const name of ['Home', 'About Us', 'Login', 'Sign Up']) expect(within(nav).getByRole('link', { name })).toBeTruthy();
    expect(within(nav).queryByRole('link', { name: /dashboard/i })).toBeNull();
    expect(calls.filter((c) => c.key !== 'GET /health/db')).toEqual([]);          // nothing protected was requested
  });

  it('shows the About Us section, all eight feature cards and a footer', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    expect(screen.getByRole('heading', { name: 'About Us' })).toBeTruthy();
    for (const f of ['Farm Management', 'Shed Management', 'Flock Management', 'Feed Management', 'Mortality Tracking', 'Vaccination', 'Egg Production', 'Reports']) {
      expect(screen.getByRole('heading', { name: f })).toBeTruthy();
    }
    expect(screen.getByRole('contentinfo')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /^services$/i })).toBeNull();     // no Services page / section
  });

  it('Get Started leads to the login page', async () => {
    renderApp('/');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('link', { name: /get started/i }));
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeTruthy();
  });

  it('About Us is public: mission, vision, why digital management matters, benefits', async () => {
    renderApp('/about');
    expect(await screen.findByRole('heading', { name: /about our poultry management system/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Our mission' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Our vision' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /why digital poultry farm management matters/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /benefits of using our application/i })).toBeTruthy();
    expect(calls.filter((c) => c.key !== 'GET /health/db')).toEqual([]);
  });

  it('the navigation bar links work: Home <-> About Us, Login, Sign Up', async () => {
    renderApp('/');
    const u = userEvent.setup();
    const nav = await screen.findByRole('navigation', { name: /site/i });
    await u.click(within(nav).getByRole('link', { name: 'About Us' }));
    expect(await screen.findByRole('heading', { name: /about our poultry management system/i })).toBeTruthy();
    await u.click(within(screen.getByRole('navigation', { name: /site/i })).getByRole('link', { name: 'Home' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Smart Poultry Farm Management System' })).toBeTruthy();
    await u.click(within(screen.getByRole('navigation', { name: /site/i })).getByRole('link', { name: 'Sign Up' }));
    expect(await screen.findByRole('heading', { name: /create your account/i })).toBeTruthy();
  });

  it('login and signup stay public', async () => {
    renderApp('/login');
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeTruthy();
  });

  it('a signed-in visitor sees a Dashboard link instead of Login / Sign Up', async () => {
    saveSession(MANAGER);
    renderApp('/');
    const nav = await screen.findByRole('navigation', { name: /site/i });
    await waitFor(() => expect(within(nav).getByRole('link', { name: /dashboard/i })).toBeTruthy());
    expect(within(nav).queryByRole('link', { name: 'Login' })).toBeNull();
    expect(within(nav).queryByRole('link', { name: 'Sign Up' })).toBeNull();
  });
});

describe('dashboard route', () => {
  it('login always lands on /dashboard', async () => {
    handlers['POST /auth/login'] = () => ({ token: 'jwt-1', tokenType: 'Bearer', expiresInSeconds: 3600, user: MANAGER });
    renderApp('/login');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText(/username/i), 'manager1');
    await u.type(screen.getByLabelText(/password/i), 'Priya@9210');
    await u.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/welcome! start by adding your first farm/i)).toBeTruthy();
    expect(screen.getByRole('link', { name: /^dashboard$/i }).getAttribute('href')).toBe('/dashboard');
  });

  it('a manager who already owns farms opening /login is taken to /dashboard, not Home', async () => {
    saveSession(MANAGER);
    handlers['GET /farms'] = () => [{ id: 1, farmCode: 'F1', farmName: 'Green Valley', status: 'ACTIVE' }];
    renderApp('/login');
    expect(await screen.findByRole('link', { name: /^dashboard$/i })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /sign in/i })).toBeNull();
  });

  it('the old dashboard URL "/" is now the public Home page, even when signed in', async () => {
    saveSession(MANAGER);
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Smart Poultry Farm Management System' })).toBeTruthy();
  });
});

describe('suppliers', () => {
  const mine = [{ id: 500, supplierCode: 'SUP-01', supplierName: 'Green Feeds', contactPerson: 'A', phone: '9876543210', email: 'a@b.com', status: 'ACTIVE' }];

  it('a Farm Manager can add a supplier; the request carries no owner field', async () => {
    saveSession(MANAGER);
    handlers['GET /suppliers'] = () => mine;
    handlers['POST /suppliers'] = (c) => ({ id: 501, ...JSON.parse(c.data) });
    renderApp('/suppliers');
    const u = userEvent.setup();
    await screen.findByText('Green Feeds');
    await u.click(screen.getByRole('button', { name: /add supplier/i }));
    await u.type(await screen.findByLabelText(/supplier code/i), 'sup-02');
    await u.type(screen.getByLabelText(/supplier name/i), 'Farm Fresh Feeds');
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^add supplier$/i }));
    await waitFor(() => expect(calls.some((c) => c.key === 'POST /suppliers')).toBe(true));
    const body = calls.find((c) => c.key === 'POST /suppliers').body;
    expect(body.supplierName).toBe('Farm Fresh Feeds');
    expect(Object.keys(body).some((k) => /owner|user/i.test(k))).toBe(false);
  });

  it('a Farm Manager can edit but not delete a supplier', async () => {
    saveSession(MANAGER);
    handlers['GET /suppliers'] = () => mine;
    renderApp('/suppliers');
    await screen.findByText('Green Feeds');
    expect(screen.getByLabelText(/edit green feeds/i)).toBeTruthy();
    expect(screen.queryByLabelText(/delete green feeds/i)).toBeNull();
  });

  it('an Admin does not create suppliers and is pointed to the ownership page', async () => {
    saveSession(ADMIN);
    handlers['GET /suppliers'] = () => mine;
    renderApp('/suppliers');
    await screen.findByText('Green Feeds');
    expect(screen.queryByRole('button', { name: /add supplier/i })).toBeNull();
    expect(screen.getByText(/each supplier belongs to one farm manager/i)).toBeTruthy();
  });

  it('shows the backend message when the supplier code is taken', async () => {
    saveSession(MANAGER);
    handlers['GET /suppliers'] = () => mine;
    handlers['POST /suppliers'] = err(409, "Supplier code 'SUP-02' already exists.");
    renderApp('/suppliers');
    const u = userEvent.setup();
    await screen.findByText('Green Feeds');
    await u.click(screen.getByRole('button', { name: /add supplier/i }));
    await u.type(await screen.findByLabelText(/supplier code/i), 'sup-02');
    await u.type(screen.getByLabelText(/supplier name/i), 'Dup');
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^add supplier$/i }));
    expect(await screen.findByText(/already exists/i)).toBeTruthy();
  });
});

describe('administration: ownership transfer', () => {
  const approved = (id, username) => ({ id, username, fullName: `Manager ${id}`, email: `${username}@x.com`, phone: '1', role: 'FARM_MANAGER', enabled: true, approvalStatus: 'APPROVED', requestedFarmName: null, createdAt: '2026-12-01T10:00:00', approvedAt: null, farmCount: 1 });
  const ownedFarm = { id: 1, farmCode: 'F1', farmName: 'Green Valley', status: 'ACTIVE', ownerId: 8, ownerUsername: 'owner8', ownerName: 'Manager 8' };

  beforeEach(() => {
    saveSession(ADMIN);
    handlers['GET /admin/users'] = () => [approved(7, 'owner7'), approved(8, 'owner8')];
    handlers['GET /admin/farms'] = () => [ownedFarm];
    handlers['GET /admin/suppliers'] = () => [
      { id: 500, supplierCode: 'S1', supplierName: 'Owned Feeds', status: 'ACTIVE', ownerId: 8, ownerUsername: 'owner8', ownerName: 'Manager 8' },
      { id: 600, supplierCode: 'S2', supplierName: 'Loose Feeds', status: 'ACTIVE', ownerId: null, ownerUsername: null, ownerName: null },
    ];
  });

  it('an owned farm offers Transfer and History, never a second plain assignment', async () => {
    renderApp('/admin');
    expect(await screen.findByRole('button', { name: /transfer/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /history/i })).toBeTruthy();
    expect(screen.queryByLabelText(/farm manager for green valley/i)).toBeNull();
  });

  it('transfers the farm, sending who the Admin saw as the current owner', async () => {
    handlers['POST /admin/farms/1/transfer'] = () => ({ ...ownedFarm, ownerId: 7, ownerUsername: 'owner7' });
    renderApp('/admin');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /transfer/i }));
    const select = await screen.findByLabelText(/new owner/i);
    expect(within(select).queryByRole('option', { name: /owner8/i })).toBeNull();       // current owner is not offered
    await u.selectOptions(select, '7');
    await u.type(screen.getByLabelText(/reason/i), 'Sold');
    await u.click(screen.getByRole('button', { name: /transfer farm/i }));
    await waitFor(() => expect(calls.find((c) => c.key === 'POST /admin/farms/1/transfer')).toBeTruthy());
    expect(calls.find((c) => c.key === 'POST /admin/farms/1/transfer').body)
      .toEqual({ newOwnerId: 7, expectedCurrentOwnerId: 8, reason: 'Sold' });
  });

  it('the transfer button stays disabled until a new owner is chosen', async () => {
    renderApp('/admin');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /transfer/i }));
    expect(screen.getByRole('button', { name: /transfer farm/i }).disabled).toBe(true);
  });

  it('shows the conflict message when the farm changed hands meanwhile and keeps the dialog open', async () => {
    handlers['POST /admin/farms/1/transfer'] = err(409, 'Farm F1 is now owned by owner9, not by the manager you were shown. Reload the page and review before transferring.');
    renderApp('/admin');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /transfer/i }));
    await u.selectOptions(await screen.findByLabelText(/new owner/i), '7');
    await u.click(screen.getByRole('button', { name: /transfer farm/i }));
    expect(await screen.findByText(/is now owned by owner9/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /transfer farm/i })).toBeTruthy();
  });

  it('shows the ownership history of a farm', async () => {
    handlers['GET /admin/farms/1/ownership-history'] = () => [
      { id: 2, action: 'TRANSFER', fromUserId: 8, fromUsername: 'owner8', toUserId: 7, toUsername: 'owner7', changedByUsername: 'admin', reason: 'Sold', changedAt: '2026-12-05T09:00:00' },
      { id: 1, action: 'ASSIGN', fromUserId: null, fromUsername: null, toUserId: 8, toUsername: 'owner8', changedByUsername: 'admin', reason: null, changedAt: '2026-12-01T09:00:00' },
    ];
    renderApp('/admin');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /history/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('TRANSFER')).toBeTruthy();
    expect(within(dialog).getByText('ASSIGN')).toBeTruthy();
    expect(within(dialog).getByText('Sold')).toBeTruthy();
  });

  it('assigns an owner-less supplier, and an owned supplier cannot be re-assigned', async () => {
    handlers['PUT /admin/suppliers/600/owner'] = () => ({ id: 600, ownerId: 7 });
    renderApp('/admin');
    const u = userEvent.setup();
    const select = await screen.findByLabelText(/farm manager for supplier loose feeds/i);
    expect(screen.queryByLabelText(/farm manager for supplier owned feeds/i)).toBeNull();
    expect(screen.getByText(/one owner per supplier/i)).toBeTruthy();
    await u.selectOptions(select, '7');
    await u.click(within(select.closest('.row')).getByRole('button', { name: /assign/i }));
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /admin/suppliers/600/owner')?.body).toEqual({ userId: 7 }));
  });
});

describe('weekly mortality alerts for a Farm Manager', () => {
  function thisMonday() {
    const d = new Date();
    const back = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - back);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  const alertsFor = (generated, alerts) => () => ({ weekStart: thisMonday(), weekEnd: thisMonday(), thresholdPct: 1, newAlerts: 0, updatedAlerts: 0, total: alerts.length, alerts, generated });

  it('explains that only stored alerts are shown, and the empty state is worded for stored alerts', async () => {
    saveSession(MANAGER);
    handlers['GET /plsql/mortality-alerts'] = alertsFor(false, []);
    renderApp('/mortality');
    expect(await screen.findByText(/showing the alerts already recorded for your farms/i)).toBeTruthy();
    expect(screen.getByText(/no alerts are recorded for your farms this week/i)).toBeTruthy();
  });

  it('an Admin run has no such notice', async () => {
    saveSession(ADMIN);
    handlers['GET /plsql/mortality-alerts'] = alertsFor(true, []);
    renderApp('/mortality');
    expect(await screen.findByText(/no flocks exceeded the 1% weekly mortality threshold/i)).toBeTruthy();
    expect(screen.queryByText(/showing the alerts already recorded/i)).toBeNull();
  });
});
