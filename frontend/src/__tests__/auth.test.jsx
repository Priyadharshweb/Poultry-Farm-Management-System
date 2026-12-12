import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AxiosError } from 'axios';
import client, { setAuthToken } from '../api/client';
import App from '../App';
import { ToastProvider } from '../hooks/useToast';
import { AuthProvider } from '../auth/AuthContext';

let calls;      // every request the app made: { key, auth, body }
let handlers;   // 'METHOD /path' -> (config) => data | { status, data }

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
async function signIn(user, pass = 'Priya@9210') {
  const u = userEvent.setup();
  await u.type(await screen.findByLabelText(/username/i), user);
  await u.type(screen.getByLabelText(/password/i), pass);
  await u.click(screen.getByRole('button', { name: /sign in/i }));
}

describe('route protection', () => {
  it('sends an anonymous visitor from an internal page to the login page, without calling the API', async () => {
    renderApp('/farms');
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeTruthy();
    expect(calls.some((c) => c.key === 'GET /farms')).toBe(false);
  });

  it('sends an anonymous visitor from the dashboard to the login page too', async () => {
    renderApp('/dashboard');
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeTruthy();
  });

  it('a signed-in user opening /login goes straight to the dashboard', async () => {
    saveSession(MANAGER);
    renderApp('/login');
    expect(await screen.findByText(/welcome! start by adding your first farm/i)).toBeTruthy();
  });
});

describe('login', () => {
  it('shows the backend message for a wrong password and stays on the login page', async () => {
    handlers['POST /auth/login'] = err(401, 'Invalid username or password.');
    renderApp('/login');
    await signIn('manager1', 'wrong');
    expect(await screen.findByText('Invalid username or password.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeTruthy();
    expect(sessionStorage.getItem('poultry.session')).toBeNull();
  });

  it('tells a pending account that it is awaiting approval', async () => {
    handlers['POST /auth/login'] = err(403, 'Your account is awaiting Admin approval. You can sign in once it is approved.');
    renderApp('/login');
    await signIn('newfarmer');
    expect(await screen.findByText(/awaiting admin approval/i)).toBeTruthy();
    expect(sessionStorage.getItem('poultry.session')).toBeNull();
  });

  it('manager1 signs in, sends the token on every call, and a new manager sees the welcome message', async () => {
    handlers['POST /auth/login'] = () => ({ token: 'jwt-123', tokenType: 'Bearer', expiresInSeconds: 3600, user: MANAGER });
    renderApp('/login');
    await signIn('manager1');
    expect(await screen.findByText(/welcome! start by adding your first farm/i)).toBeTruthy();
    expect(JSON.parse(sessionStorage.getItem('poultry.session')).token).toBe('jwt-123');
    const farmCall = calls.find((c) => c.key === 'GET /farms');
    expect(farmCall.auth).toBe('Bearer jwt-123');
    expect(calls.find((c) => c.key === 'POST /auth/login').auth).toBeFalsy();   // login itself carries no token
  });

  it('logout clears the session and returns to the login page', async () => {
    saveSession(MANAGER);
    renderApp('/dashboard');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /log out/i }));
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeTruthy();
    expect(sessionStorage.getItem('poultry.session')).toBeNull();
    calls.length = 0;
    renderApp('/farms');
    await screen.findAllByRole('heading', { name: /sign in/i });
    expect(calls.some((c) => c.key === 'GET /farms')).toBe(false);
  });

  it('an expired or revoked token ends the session with a notice', async () => {
    saveSession(MANAGER);
    handlers['GET /auth/me'] = err(401, 'Please sign in to continue.');
    renderApp('/dashboard');
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeTruthy();
    expect(await screen.findByText(/session has ended/i)).toBeTruthy();
    expect(sessionStorage.getItem('poultry.session')).toBeNull();
  });
});

describe('sign-up', () => {
  async function fill(u, o = {}) {
    const v = { fullName: 'New Farmer', farmName: 'Green Acres', email: 'new@farm.com', phone: '9876543210', username: 'newfarmer', password: 'Passw0rdX', confirm: 'Passw0rdX', ...o };
    await u.type(await screen.findByLabelText(/full name/i), v.fullName);
    await u.type(screen.getByLabelText(/farm name/i), v.farmName);
    await u.type(screen.getByLabelText(/email/i), v.email);
    await u.type(screen.getByLabelText(/phone/i), v.phone);
    await u.type(screen.getByLabelText(/^username/i), v.username);
    await u.type(screen.getByLabelText(/^password/i), v.password);
    await u.type(screen.getByLabelText(/confirm password/i), v.confirm);
    await u.click(screen.getByRole('button', { name: /create account/i }));
  }

  it('creates a pending account, sends no role, and shows the approval message', async () => {
    handlers['POST /auth/signup'] = () => ({ status: 'PENDING', message: 'Thank you! Your account was created and is awaiting Admin approval.' });
    renderApp('/signup');
    await fill(userEvent.setup());
    expect(await screen.findByText(/awaiting admin approval/i)).toBeTruthy();
    const body = calls.find((c) => c.key === 'POST /auth/signup').body;
    expect(body.role).toBeUndefined();
    expect(Object.keys(body).sort()).toEqual(['confirmPassword', 'email', 'farmName', 'fullName', 'password', 'phone', 'username']);
  });

  it('blocks mismatched passwords before calling the backend', async () => {
    renderApp('/signup');
    await fill(userEvent.setup(), { confirm: 'Different1' });
    expect(await screen.findByText(/passwords do not match/i)).toBeTruthy();
    expect(calls.some((c) => c.key === 'POST /auth/signup')).toBe(false);
  });

  it('shows a duplicate-username error from the backend', async () => {
    handlers['POST /auth/signup'] = err(409, 'That username is already taken.');
    renderApp('/signup');
    await fill(userEvent.setup());
    expect(await screen.findByText('That username is already taken.')).toBeTruthy();
  });
});

describe('roles in the UI', () => {
  const farms = [{ id: 1, farmCode: 'F1', farmName: 'Green Valley', status: 'ACTIVE', district: 'X', state: 'Y', contactPerson: 'P', contactPhone: '1' }];

  it('a Farm Manager has no Administration menu and cannot open /admin', async () => {
    saveSession(MANAGER);
    renderApp('/admin');
    expect(await screen.findByText(/administrators only/i)).toBeTruthy();
    expect(screen.queryByRole('link', { name: /users & farm owners/i })).toBeNull();
    expect(calls.some((c) => c.key.includes('/admin/'))).toBe(false);
  });

  it('a Farm Manager can add farms; an Admin cannot (and sees the Administration menu)', async () => {
    saveSession(MANAGER);
    handlers['GET /farms'] = () => farms;
    const first = renderApp('/farms');
    expect(await screen.findByRole('button', { name: /add farm/i })).toBeTruthy();
    first.unmount();

    saveSession(ADMIN);
    renderApp('/farms');
    await screen.findByText('Green Valley');
    expect(screen.queryByRole('button', { name: /add farm/i })).toBeNull();
    expect(screen.getByRole('link', { name: /users & farm owners/i })).toBeTruthy();
  });

  it('breeds are read-only for a Farm Manager and editable for an Admin', async () => {
    const breeds = [{ id: 1, breedCode: 'B1', breedName: 'Leghorn', birdType: 'LAYER', status: 'ACTIVE' }];
    handlers['GET /breeds'] = () => breeds;
    saveSession(MANAGER);
    const first = renderApp('/breeds');
    await screen.findByText('Leghorn');
    expect(screen.queryByRole('button', { name: /add breed/i })).toBeNull();
    expect(screen.queryByLabelText(/edit leghorn/i)).toBeNull();
    first.unmount();
    saveSession(ADMIN);
    renderApp('/breeds');
    await screen.findByText('Leghorn');
    expect(screen.getByRole('button', { name: /add breed/i })).toBeTruthy();
  });
});

describe('administration page', () => {
  const pendingUser = { id: 7, username: 'newfarmer', fullName: 'New Farmer', email: 'n@f.com', phone: '999', role: 'FARM_MANAGER', enabled: false, approvalStatus: 'PENDING', requestedFarmName: 'Green Acres', createdAt: '2026-12-01T10:00:00', approvedAt: null, farmCount: 0 };
  const approvedUser = { ...pendingUser, id: 8, username: 'owner2', fullName: 'Second Owner', enabled: true, approvalStatus: 'APPROVED' };
  const unownedFarm = { id: 1, farmCode: 'F1', farmName: 'Green Valley', status: 'ACTIVE', ownerId: null, ownerUsername: null, ownerName: null };

  beforeEach(() => {
    saveSession(ADMIN);
    handlers['GET /admin/users'] = () => [pendingUser, approvedUser];
    handlers['GET /admin/farms'] = () => [unownedFarm];
  });

  it('approves a pending sign-up', async () => {
    handlers['POST /admin/users/7/approve'] = () => ({ ...pendingUser, enabled: true, approvalStatus: 'APPROVED' });
    renderApp('/admin');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /approve/i }));
    await waitFor(() => expect(calls.some((c) => c.key === 'POST /admin/users/7/approve')).toBe(true));
  });

  it('assigns an unowned farm to a chosen manager', async () => {
    handlers['PUT /admin/farms/1/owner'] = () => ({ ...unownedFarm, ownerId: 8, ownerUsername: 'owner2', ownerName: 'Second Owner' });
    renderApp('/admin');
    const u = userEvent.setup();
    const select = await screen.findByLabelText(/farm manager for green valley/i);
    await u.selectOptions(select, '8');
    await u.click(screen.getByRole('button', { name: /^assign/i }));
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /admin/farms/1/owner')?.body).toEqual({ userId: 8 }));
  });

  it('shows the conflict message when the farm already has an owner', async () => {
    handlers['PUT /admin/farms/1/owner'] = err(409, 'Farm F1 is already owned by owner2. A farm can have only one owner, so it cannot be assigned again.');
    renderApp('/admin');
    const u = userEvent.setup();
    await u.selectOptions(await screen.findByLabelText(/farm manager for green valley/i), '8');
    await u.click(screen.getByRole('button', { name: /^assign/i }));
    expect(await screen.findByText(/already owned by owner2/i)).toBeTruthy();
  });

  it('an owned farm cannot be assigned again: it offers Transfer, not Assign', async () => {
    handlers['GET /admin/farms'] = () => [{ ...unownedFarm, ownerId: 8, ownerUsername: 'owner2', ownerName: 'Second Owner' }];
    renderApp('/admin');
    expect(await screen.findByRole('button', { name: /transfer/i })).toBeTruthy();
    expect(screen.queryByLabelText(/farm manager for green valley/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /^assign/i })).toBeNull();
  });
});
