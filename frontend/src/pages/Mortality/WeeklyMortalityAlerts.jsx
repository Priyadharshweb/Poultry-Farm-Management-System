import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import Badge from '../../components/Badge';
import DataTable from '../../components/DataTable';
import { FilterBar, DateFilter } from '../../components/Filters';
import { Loading, ErrorState, EmptyState } from '../../components/States';
import { useApi } from '../../hooks/useApi';
import { plsqlApi } from '../../api/plsql';
import { addDays, fmtDate, fmtNum, fmtPct, fmtShortDate, parseISO, todayISO } from '../../utils/format';

/** Alert workflow statuses stored by the Oracle procedure (MORTALITY_ALERTS.STATUS). */
const STATUS_TONE = { OPEN: 'red', ACKNOWLEDGED: 'amber', RESOLVED: 'green' };

/** Monday of the Mon–Sun week that contains `iso` (the backend evaluates whole weeks starting on Monday). */
function mondayOf(iso) {
  const d = parseISO(iso);
  return addDays(iso, -((d.getDay() + 6) % 7));
}

/**
 * Weekly mortality alerts for one week, from GET /plsql/mortality-alerts?weekStart=yyyy-MM-dd
 * (Oracle procedure GENERATE_WEEKLY_MORTALITY_ALERTS). Independent of the page's daily-record filters.
 */
export default function WeeklyMortalityAlerts() {
  const thisMonday = mondayOf(todayISO());
  const [weekStart, setWeekStart] = useState(thisMonday);
  const { data: raw, loading, error, reload } = useApi(() => plsqlApi.mortalityAlerts(weekStart), [weekStart]);

  // useApi keeps the previous week's response while the next request runs; never show it under another week.
  const data = raw && raw.weekStart === weekStart ? raw : null;
  const alerts = data?.alerts || [];
  const threshold = data ? Number(data.thresholdPct) : null;

  const pick = (iso) => iso && setWeekStart(mondayOf(iso));
  const canNext = addDays(weekStart, 7) <= todayISO();

  const columns = [
    { key: 'flockCode', header: 'Flock', render: (a) => (<><div className="cell-main"><Link to={`/flocks/${a.flockId}`}>{a.flockCode}</Link></div><div className="cell-sub">{a.flockName}</div></>) },
    { key: 'shedName', header: 'Shed', render: (a) => (<><div className="cell-main">{a.shedName}</div><div className="cell-sub">{a.shedCode} · {a.farmName}</div></>) },
    { key: 'startingCount', header: 'Starting birds', align: 'right', render: (a) => fmtNum(a.startingCount) },
    { key: 'deadBirds', header: 'Dead birds', align: 'right', render: (a) => fmtNum(a.deadBirds) },
    { key: 'mortalityPct', header: 'Mortality %', align: 'right', render: (a) => <Badge tone="red">{fmtPct(a.mortalityPct, 2)}</Badge> },
    {
      key: 'status', header: 'Alert details',
      render: (a) => (
        <>
          <Badge tone={STATUS_TONE[a.status]} value={a.status} />
          <div className="cell-sub">Over {fmtNum(a.thresholdPct, 0)}% threshold · {fmtShortDate(a.periodStart)} – {fmtShortDate(a.periodEnd)}</div>
        </>
      ),
    },
  ];

  let body;
  if (loading && !data) body = <Loading label="Checking weekly mortality…" />;
  else if (error && !data) body = <ErrorState error={error} compact onRetry={reload} />;
  else if (data) {
    body = (
      <>
        <div className="grid cols-4" style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)' }}>
          <div><div className="stat-label">Week start</div><strong>{fmtDate(data.weekStart)}</strong></div>
          <div><div className="stat-label">Week end</div><strong>{fmtDate(data.weekEnd)}</strong></div>
          <div><div className="stat-label">Threshold</div><strong>{fmtPct(threshold, 0)}</strong></div>
          <div><div className="stat-label">Total alerts</div><strong>{fmtNum(data.total)}</strong></div>
        </div>
        {data.generated === false && (
          <p className="muted" style={{ padding: '10px 20px 0', margin: 0 }}>
            Showing the alerts already recorded for your farms. An Administrator generates the weekly alerts.
          </p>
        )}
        {alerts.length === 0 ? (
          <EmptyState compact icon={ShieldCheck} title={data.generated === false
            ? `No alerts are recorded for your farms this week (threshold ${threshold}%).`
            : `No flocks exceeded the ${threshold}% weekly mortality threshold.`} />
        ) : (
          <DataTable columns={columns} rows={alerts} pageSize={10} />
        )}
      </>
    );
  }

  return (
    <div className="card" style={{ marginTop: 18 }}>
      <div className="card-head" style={{ paddingBottom: 14 }}>
        <div>
          <h3>Weekly Mortality Alerts</h3>
          <div className="sub">Flocks that lost more than the threshold share of the birds they started the week with. Calculated by the database, Monday to Sunday.</div>
        </div>
      </div>
      <FilterBar>
        <button className="btn btn-sm" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label="Previous week"><ChevronLeft size={15} /> Previous week</button>
        <DateFilter label="Week containing" value={weekStart} onChange={pick} max={todayISO()} />
        <button className="btn btn-sm" onClick={() => setWeekStart(addDays(weekStart, 7))} disabled={!canNext} aria-label="Next week">Next week <ChevronRight size={15} /></button>
        <button className="btn btn-sm" onClick={() => setWeekStart(thisMonday)} disabled={weekStart === thisMonday}>This week</button>
      </FilterBar>
      <div className="card-body flush">{body}</div>
    </div>
  );
}
