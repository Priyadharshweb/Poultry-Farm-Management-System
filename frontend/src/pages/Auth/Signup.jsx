import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { Banner } from '../../components/States';
import { authApi } from '../../api';

const EMPTY = { fullName: '', farmName: '', email: '', phone: '', username: '', password: '', confirmPassword: '' };

// Mirrors the backend rules (the backend is the authority and re-checks everything).
function validate(v) {
  const e = {};
  if (!v.fullName.trim()) e.fullName = 'Enter your full name.';
  if (!v.farmName.trim()) e.farmName = 'Enter your farm name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'Enter a valid email address.';
  if (!/^[0-9+\- ]{7,20}$/.test(v.phone.trim())) e.phone = 'Enter a valid phone number (digits, +, - or spaces).';
  if (!/^[A-Za-z0-9._-]{3,50}$/.test(v.username.trim())) e.username = '3-50 characters: letters, digits, dot, dash or underscore.';
  if (!/^(?=.*[A-Za-z])(?=.*[0-9]).{8,72}$/.test(v.password)) e.password = '8-72 characters with at least one letter and one digit.';
  if (v.confirmPassword !== v.password) e.confirmPassword = 'Passwords do not match.';
  return e;
}

export default function Signup() {
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const set = (name) => (e) => {
    setV((x) => ({ ...x, [name]: e.target.value }));
    setErrors((x) => ({ ...x, [name]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(v);
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const res = await authApi.signup({
        fullName: v.fullName.trim(), farmName: v.farmName.trim(), email: v.email.trim(), phone: v.phone.trim(),
        username: v.username.trim(), password: v.password, confirmPassword: v.confirmPassword,
      });
      setDone(res);
    } catch (err) {
      if (err?.details) setErrors(err.details);
      setFormError(err?.message || 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthLayout title="Account created" footer={<><Link to="/login">Go to sign in</Link> · <Link to="/">Home</Link></>}>
        <Banner icon={CheckCircle2} title="Awaiting approval.">{done.message}</Banner>
        <p className="muted">An Administrator must approve your account before you can sign in. Your account starts with no farms; once approved you can add your own.</p>
      </AuthLayout>
    );
  }

  const field = (name, label, props = {}) => (
    <div className={`field ${props.span2 ? 'span-2' : ''}`}>
      <label htmlFor={`su-${name}`}>{label}<span className="req">*</span></label>
      <input id={`su-${name}`} className={`input ${errors[name] ? 'invalid' : ''}`} value={v[name]} onChange={set(name)}
        disabled={busy} aria-invalid={!!errors[name]} {...props.input} />
      {errors[name] && <span className="err">{errors[name]}</span>}
    </div>
  );

  return (
    <AuthLayout
      wide
      title="Create your account"
      subtitle="Register to manage your own farms. New accounts are reviewed by an Administrator before first use."
      footer={<>Already registered? <Link to="/login">Sign in</Link> · <Link to="/">Home</Link></>}
    >
      <form onSubmit={submit} noValidate>
        {formError && <div className="form-error" role="alert">{formError}</div>}
        <div className="form-grid">
          {field('fullName', 'Full name', { input: { autoComplete: 'name', maxLength: 100 } })}
          {field('farmName', 'Farm name', { input: { maxLength: 100 } })}
          {field('email', 'Email', { input: { type: 'email', autoComplete: 'email', maxLength: 120 } })}
          {field('phone', 'Phone number', { input: { type: 'tel', autoComplete: 'tel', maxLength: 20 } })}
          {field('username', 'Username', { input: { autoComplete: 'username', maxLength: 50 } })}
          <div />
          {field('password', 'Password', { input: { type: 'password', autoComplete: 'new-password', maxLength: 72 } })}
          {field('confirmPassword', 'Confirm password', { input: { type: 'password', autoComplete: 'new-password', maxLength: 72 } })}
        </div>
        <button className="btn btn-primary auth-submit" type="submit" disabled={busy}>
          {busy && <span className="spinner" />} Create account
        </button>
      </form>
    </AuthLayout>
  );
}
