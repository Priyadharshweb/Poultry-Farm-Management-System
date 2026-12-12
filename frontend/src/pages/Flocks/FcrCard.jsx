import { Gauge } from 'lucide-react';
import Badge from '../../components/Badge';
import DetailList from '../../components/DetailList';
import { Loading, ErrorState, EmptyState } from '../../components/States';
import { useApi } from '../../hooks/useApi';
import { plsqlApi } from '../../api/plsql';
import { fmtDate, fmtKg, fmtNum } from '../../utils/format';

/**
 * Friendly wording for the "expected" non-OK statuses returned by GET /plsql/fcr/{flockId}.
 * The backend `message` is technical (it names Oracle tables), so it is not shown for these.
 */
const NO_DATA = {
  NO_WEIGHT_DATA: () => ({
    title: 'No weigh-in recorded yet',
    text: 'FCR is calculated from bird weigh-ins, and this flock has none yet. It will appear here once weigh-in data exists.',
  }),
  NO_FEED_DATA: (d) => ({
    title: 'No feed issued before the latest weigh-in',
    text: d.lastWeighDate
      ? `FCR compares feed eaten with weight gained. No feed has been issued to this flock up to its latest weigh-in on ${fmtDate(d.lastWeighDate)}.`
      : 'FCR compares feed eaten with weight gained. No feed has been issued to this flock up to its latest weigh-in.',
  }),
  NON_POSITIVE_GAIN: () => ({
    title: 'No live weight gain to measure against',
    text: 'The latest weigh-in shows no weight gain yet, so FCR cannot be calculated.',
  }),
};

/** Feed conversion ratio of one flock, calculated in Oracle (function FEED_CONVERSION_RATIO). */
export default function FcrCard({ flockId }) {
  const { data: raw, loading, error, reload } = useApi(() => plsqlApi.fcr(flockId), [flockId]);

  // useApi keeps the previous response while a new request is running; never show another flock's FCR.
  const data = raw && String(raw.flockId) === String(flockId) ? raw : null;

  let body;
  if (loading && !data) body = <Loading label="Calculating FCR…" />;
  else if (error && !data) body = <ErrorState error={error} compact onRetry={reload} />;
  else if (!data) body = null;
  else if (data.status !== 'OK' || data.fcr == null) {
    const info = NO_DATA[data.status]
      ? NO_DATA[data.status](data)
      : { title: 'FCR is not available', text: data.message || 'FCR could not be calculated for this flock.' };
    body = <EmptyState compact icon={Gauge} title={info.title} text={info.text} />;
  } else {
    const std = data.standardFcr;
    const good = std != null && Number(data.fcr) <= Number(std);
    body = (
      <div className="stack">
        <div>
          <div className="stat-label">FCR (lower is better)</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.2 }}>{fmtNum(data.fcr, 2)}</div>
          {std != null ? (
            <div className="mt" style={{ marginTop: 8 }}>
              <Badge tone={good ? 'green' : 'amber'}>{good ? 'Within' : 'Above'} breed standard {fmtNum(std, 2)}</Badge>
            </div>
          ) : (
            data.breedName && <div className="cell-sub" style={{ marginTop: 8 }}>No breed standard FCR is set for {data.breedName}.</div>
          )}
        </div>
        <DetailList columns={2} items={[
          { label: 'Total feed consumed', value: fmtKg(data.totalFeedKg, 1) },
          { label: 'Live weight gain', value: fmtKg(data.liveWeightGainKg, 1) },
          { label: 'Latest weigh-in', value: fmtDate(data.lastWeighDate) },
          { label: 'Breed', value: data.breedName },
        ]} />
        {data.birdType === 'LAYER' && (
          <div className="cell-sub">Live-weight FCR is mainly used for broilers; layers are usually judged by feed per egg.</div>
        )}
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h3>Feed conversion ratio</h3>
          <div className="sub">Feed issued ÷ live weight gain, up to the latest weigh-in. Calculated by the database.</div>
        </div>
      </div>
      <div className="card-body">{body}</div>
    </div>
  );
}
