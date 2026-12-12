export default function Progress({ value, max = 100, warnAt = 85, dangerAt = 100 }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const tone = pct >= dangerAt ? 'danger' : pct >= warnAt ? 'warn' : '';
  return (
    <div className={`progress ${tone}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}
