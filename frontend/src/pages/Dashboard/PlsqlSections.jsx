import { Link } from 'react-router-dom';
import Badge from '../../components/Badge';
import DataTable from '../../components/DataTable';
import { fmtDate, fmtNum, fmtPct, titleCase } from '../../utils/format';

const MAX_SHEDS = 4;
const ALERT_TONE = { OPEN: 'red', ACKNOWLEDGED: 'amber', RESOLVED: 'green' };

/** Upcoming vaccinations grouped by shed (data from the PL/SQL cursor procedure UPCOMING_VACCINATIONS). */
export function VaccinationsByShed({ groups }) {
  const shown = groups.slice(0, MAX_SHEDS);
  return (
    <div className="stack" style={{ gap: 14 }}>
      {shown.map((g) => (
        <div key={g.shedId}>
          <div className="cell-main">
            {g.shedName} <span className="cell-sub">· {g.farmName}</span>
          </div>
          <ul className="list">
            {g.vaccinations.map((v) => (
              <li key={v.id}>
                <div>
                  <div className="cell-main">{v.vaccineName}</div>
                  <div className="cell-sub">
                    {v.flockCode}{v.method ? ` · ${titleCase(v.method)}` : ''} · {v.daysToDue === 0 ? 'today' : `in ${v.daysToDue} d`}
                  </div>
                </div>
                <div className="meta">{fmtDate(v.dueDate)}<div><Badge value={v.status} /></div></div>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {groups.length > MAX_SHEDS && (
        <div className="cell-sub">
          + {groups.length - MAX_SHEDS} more shed(s) with vaccinations due. <Link to="/vaccinations">See all</Link>
        </div>
      )}
    </div>
  );
}

/** Flocks whose mortality this week exceeds the threshold (procedure GENERATE_WEEKLY_MORTALITY_ALERTS). */
export function MortalityAlertsCard({ data, loading, error, onRetry }) {
  const alerts = data?.alerts || [];
  const cols = [
    { key: 'flockCode', header: 'Flock', render: (a) => (<><div className="cell-main"><Link to={`/flocks/${a.flockId}`}>{a.flockCode}</Link></div><div className="cell-sub">{a.farmName} · {a.shedName}</div></>) },
    { key: 'deadBirds', header: 'Dead this week', align: 'right', render: (a) => fmtNum(a.deadBirds) },
    { key: 'startingCount', header: 'Birds at week start', align: 'right', render: (a) => fmtNum(a.startingCount) },
    { key: 'mortalityPct', header: 'Mortality', align: 'right', render: (a) => <Badge tone="red">{fmtPct(a.mortalityPct, 2)}</Badge> },
    { key: 'status', header: 'Alert status', render: (a) => <Badge tone={ALERT_TONE[a.status]} value={a.status} /> },
  ];
  const range = data ? `${fmtDate(data.weekStart)} – ${fmtDate(data.weekEnd)}` : 'this week';
  return (
    <div className="card mt">
      <div className="card-head">
        <div>
          <h3>Weekly mortality alerts</h3>
          <div className="sub">
            Flocks whose deaths in the week of {range} exceed {data ? fmtNum(data.thresholdPct, 0) : '1'}% of the birds they started the week with.
          </div>
        </div>
        <Link to="/mortality" className="sub">Mortality log</Link>
      </div>
      <div className="card-body flush mt">
        <DataTable columns={cols} rows={alerts} loading={loading} error={error} onRetry={onRetry} pageSize={5}
          emptyTitle="No flocks above the mortality threshold"
          emptyText="No flock has lost more than 1% of its birds this week (or no mortality has been recorded yet)." />
      </div>
    </div>
  );
}
