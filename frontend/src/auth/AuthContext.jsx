import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, setAuthToken, setUnauthorizedHandler } from '../api';

const KEY = 'poultry.session';
const Ctx = createContext(null);

/* sessionStorage: the login ends when the browser tab is closed. */
function readStored() {
  try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; }
}
function store(value) {
  try { value ? sessionStorage.setItem(KEY, JSON.stringify(value)) : sessionStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(() => {
    const saved = readStored();
    if (saved?.token) {
      setAuthToken(saved.token);
      return { status: 'checking', user: saved.user || null, notice: '' };
    }
    return { status: 'anon', user: null, notice: '' };
  });

  const clear = useCallback((notice = '') => {
    setAuthToken(null);
    store(null);
    setState({ status: 'anon', user: null, notice });
  }, []);

  // Any 401 from the API (expired / revoked token) ends the session and sends the user to the login page.
  useEffect(() => {
    setUnauthorizedHandler(() => clear('Your session has ended. Please sign in again.'));
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  // Restore a saved session: confirm with the backend that the token is still valid.
  useEffect(() => {
    if (state.status !== 'checking') return undefined;
    let alive = true;
    authApi.me()
      .then((user) => {
        if (!alive) return;
        const saved = readStored();
        store({ token: saved?.token, user });
        setState({ status: 'authed', user, notice: '' });
      })
      .catch((e) => {
        if (!alive) return;
        if (e?.status === 401) return;                    // the interceptor already cleared the session
        setState((s) => ({ ...s, status: 'authed' }));    // backend unreachable: keep the saved user, requests will report it
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (username, password) => {
    const res = await authApi.login({ username: username.trim(), password });
    setAuthToken(res.token);
    store({ token: res.token, user: res.user });
    setState({ status: 'authed', user: res.user, notice: '' });
    return res.user;
  }, []);

  const logout = useCallback(() => clear(''), [clear]);

  const value = useMemo(() => ({
    status: state.status,
    user: state.user,
    notice: state.notice,
    isAdmin: state.user?.role === 'ADMIN',
    isManager: state.user?.role === 'FARM_MANAGER',
    login,
    logout,
  }), [state, login, logout]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
