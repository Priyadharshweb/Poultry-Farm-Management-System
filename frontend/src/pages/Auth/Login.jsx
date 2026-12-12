import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Info } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { Banner } from '../../components/States';
import { useAuth } from '../../auth/AuthContext';

export default function Login() {
  const { login, notice } = useAuth();
  const nav = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(username, password);
      nav('/dashboard', { replace: true });
    } catch (err) {
      setError(err?.message || 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Welcome back. Sign in to manage your farms."
      footer={<>New here? <Link to="/signup">Create an account</Link> · <Link to="/">Home</Link></>}
    >
      {notice && <Banner tone="warn" icon={Info}>{notice}</Banner>}
      <form onSubmit={submit} noValidate>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="username">Username</label>
          <input id="username" className="input" autoComplete="username" autoFocus value={username}
            onChange={(e) => setUsername(e.target.value)} disabled={busy} maxLength={50} />
        </div>
        <div className="field mt-s">
          <label htmlFor="password">Password</label>
          <input id="password" className="input" type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} disabled={busy} maxLength={72} />
        </div>
        <button className="btn btn-primary auth-submit" type="submit" disabled={busy}>
          {busy && <span className="spinner" />} Sign in
        </button>
      </form>
    </AuthLayout>
  );
}
