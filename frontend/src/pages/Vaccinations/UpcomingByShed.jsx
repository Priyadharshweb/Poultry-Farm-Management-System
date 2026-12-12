import { Link } from 'react-router-dom';
import Badge from '../../components/Badge';
import { EmptyState, ErrorState, Loading } from '../../components/States';
import { fmtDate, fmtNum, titleCase } from '../../utils/format';

/**
 * Upcoming vaccinations grouped by shed, from GET /plsql/vaccinations/upcoming?days=N
 * (Oracle procedure UPCOMING_VACCINATIONS).
 *
 *   data    full API response for the selected look-ahead window (null until loaded)
 *   groups  data.sheds after the page's search / flock filters (sheds left with no rows are already dropped)
 *   renderDue(v)  badge for the days remaining      actions(v)  trailing row actions (may return null)
 */
export default function UpcomingByShed({ data, groups, days, loading, error, onRetry, renderDue, actions }) {
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState error={error} onRetry={onRetry} />;
  if (!data) return null;
  if (data.total === 0) {
    return <EmptyState title={`Nothing due in the next ${days} days`} text="Scheduled vaccinations due soon will be listed here." />;
  }
  if (!groups.length) {
    return <EmptyState title="No vaccinations match your filters" text={`${data.total} vaccination${data.total === 1 ? ' is' : 's are'} due in this period. Clear the search or flock filter to see ${data.total === 1 ? 'it' : 'them'}.`} />;
  }

  const shown = groups.reduce((n, g) => n + g.vaccinations.length, 0);
  return (
    <>
      <div className="cell-sub" style={{ padding: '12px 20px', borderBottom: '1px solid var(--line)' }}>
        Due {fmtDate(data.from)} – {fmtDate(data.to)} · {shown === data.total ? `${fmtNum(shown)} vaccination${shown === 1 ? '' : 's'}` : `${fmtNum(shown)} of ${fmtNum(data.total)} vaccinations`} in {fmtNum(groups.length)} shed{groups.length === 1 ? '' : 's'}
      </div>
      {groups.map((g, i) => (
        <section key={g.shedId} style={i ? { borderTop: '1px solid var(--line)' } : undefined}>
          <div className="card-head" style={{ paddingBottom: 12 }}>
            <div>
              <h3>{g.shedName} <span className="muted" style={{ fontWeight: 500 }}>· {g.shedCode}</span></h3>
              <div className="sub">{g.farmName}</div>
            </div>
            <span className="sub">{g.vaccinations.length} due</span>
          </div>
          <div className="table-wrap">
            <table className="table stackable">
              <thead>
                <tr>
                  <th>Flock</th>
                  <th className="num">Birds</th>
                  <th>Vaccine</th>
                  <th>Disease target</th>
                  <th>Method</th>
                  <th>Due date</th>
                  <th>Days remaining</th>
                  <th>Status</th>
                  <th className="actions"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {g.vaccinations.map((v) => (
                  <tr key={v.id}>
                    <td data-label="Flock"><div className="cell-content"><div className="cell-main"><Link to={`/flocks/${v.flockId}`}>{v.flockCode}</Link></div><div className="cell-sub">{v.flockName}</div></div></td>
                    <td data-label="Birds" className="num"><div className="cell-content">{fmtNum(v.flockBirds)}</div></td>
                    <td data-label="Vaccine"><div className="cell-content cell-main">{v.vaccineName}</div></td>
                    <td data-label="Disease target"><div className="cell-content">{v.diseaseTarget || '—'}</div></td>
                    <td data-label="Method"><div className="cell-content">{titleCase(v.method)}</div></td>
                    <td data-label="Due date"><div className="cell-content">{fmtDate(v.dueDate)}</div></td>
                    <td data-label="Days remaining"><div className="cell-content">{renderDue(v)}</div></td>
                    <td data-label="Status"><div className="cell-content"><Badge value={v.status} /></div></td>
                    <td className="actions">{actions?.(v)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}
