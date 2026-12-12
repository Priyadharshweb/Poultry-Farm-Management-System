import { Feather } from 'lucide-react';

/** Shared frame for the login and sign-up pages. */
export default function AuthLayout({ title, subtitle, children, footer, wide }) {
  return (
    <div className="auth-page">
      <div className={`auth-card ${wide ? 'wide' : ''}`}>
        <div className="auth-brand">
          <div className="brand-mark"><Feather size={22} /></div>
          <div>
            <div className="auth-brand-name">Poultry Farm Management</div>
            <div className="auth-brand-sub">Flock, feed &amp; egg tracking</div>
          </div>
        </div>
        <h1>{title}</h1>
        {subtitle && <p className="auth-sub">{subtitle}</p>}
        {children}
        {footer && <div className="auth-foot">{footer}</div>}
      </div>
    </div>
  );
}
