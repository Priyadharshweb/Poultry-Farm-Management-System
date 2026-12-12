import { Inbox, WifiOff, AlertTriangle, RefreshCw, Info } from 'lucide-react';

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading-box" role="status">
      <span className="spinner" /> <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', text, icon: Icon = Inbox, action, compact }) {
  return (
    <div className={`state ${compact ? 'compact' : ''}`}>
      <div className="state-icon"><Icon size={24} /></div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry, compact }) {
  const offline = error?.network;
  return (
    <div className={`state error ${compact ? 'compact' : ''}`} role="alert">
      <div className="state-icon">{offline ? <WifiOff size={24} /> : <AlertTriangle size={24} />}</div>
      <h3>{offline ? 'Backend not reachable' : 'Could not load data'}</h3>
      <p>{error?.message || 'Something went wrong.'}</p>
      {onRetry && (
        <button className="btn" onClick={onRetry}><RefreshCw size={15} /> Try again</button>
      )}
    </div>
  );
}

export function Banner({ tone = '', title, children, icon: Icon = Info }) {
  return (
    <div className={`banner ${tone}`}>
      <Icon size={18} />
      <div>{title && <strong>{title} </strong>}{children}</div>
    </div>
  );
}
