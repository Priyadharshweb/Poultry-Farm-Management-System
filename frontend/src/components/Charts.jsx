import { ResponsiveContainer } from 'recharts';
import { BarChart3 } from 'lucide-react';

export function ChartCard({ title, subtitle, children, right, className = '' }) {
  return (
    <div className={`card ${className}`}>
      <div className="card-head">
        <div>
          <h3>{title}</h3>
          {subtitle && <div className="sub">{subtitle}</div>}
        </div>
        {right}
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}

/** Wrapper that shows an empty/error message instead of a chart when there is nothing to plot. */
export function Chart({ data, loading, error, emptyTitle = 'No data to chart', emptyText, tall, children }) {
  const cls = `chart-box ${tall ? 'tall' : ''}`;
  if (loading) return <div className={cls}><div className="chart-empty"><span className="spinner" /></div></div>;
  if (error) {
    return (
      <div className={cls}>
        <div className="chart-empty"><div><strong>Data unavailable</strong>{error.message}</div></div>
      </div>
    );
  }
  if (!data || data.length === 0) {
    return (
      <div className={cls}>
        <div className="chart-empty">
          <div>
            <BarChart3 size={22} style={{ color: 'var(--faint)' }} />
            <strong>{emptyTitle}</strong>
            {emptyText}
          </div>
        </div>
      </div>
    );
  }
  return <div className={cls}><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}

export function ChartTip({ active, payload, label, unit = '', labelFmt }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <b>{labelFmt ? labelFmt(label) : label}</b>
      {payload.map((p) => (
        <div key={p.dataKey || p.name}>
          <span style={{ color: p.color || p.fill }}>●</span> {p.name}: {Number(p.value).toLocaleString('en-IN')}{unit}
        </div>
      ))}
    </div>
  );
}
