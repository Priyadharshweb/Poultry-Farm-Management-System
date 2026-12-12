import { useMemo } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { Link } from 'react-router-dom';
import { Warehouse, Building2, Bird, Users, Egg, Skull, Wheat, Syringe, RefreshCw } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import DataTable from '../../components/DataTable';
import { ChartCard, Chart, ChartTip } from '../../components/Charts';
import { EmptyState, ErrorState, Banner, Loading } from '../../components/States';
import { useMulti } from '../../hooks/useApi';
import { farmsApi, shedsApi, flocksApi, eggProductionApi, mortalityApi, feedIssuesApi, vaccinationsApi } from '../../api';
import { CHART_COLORS } from '../../utils/constants';
import { addDays, dateRange, fmtDate, fmtShortDate, fmtNum, fmtPct, fmtKg, groupBy, sum, titleCase, todayISO } from '../../utils/format';

const DAYS = 14;

function Panel({ title, to, linkLabel, error, loading, empty, children, onRetry }) {
  return (
    <div className="card">
      <div className="card-head">
        <h3>{title}</h3>
        {to && <Link to={to} className="sub">{linkLabel || 'View all'}</Link>}
      </div>
      <div className="card-body">
        {loading ? <Loading /> : error ? <ErrorState error={error} compact onRetry={onRetry} /> : empty ? <EmptyState compact title={empty.title} text={empty.text} /> : children}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { isAdmin } = useAuth();
  const today = todayISO();
  const start = addDays(today, -(DAYS - 1));
  const { data: d, errors: e, loading, reload } = useMulti({
    farms: () => farmsApi.list(),
    sheds: () => shedsApi.list(),
    flocks: () => flocksApi.list(),
    eggs: () => eggProductionApi.list({ from: start, to: today }),
    mortality: () => mortalityApi.list({ from: start, to: today }),
    feed: () => feedIssuesApi.list({ from: start, to: today }),
    upcoming: () => vaccinationsApi.upcoming(7),
    overdue: () => vaccinationsApi.overdue(),
  }, []);

  const farms = d.farms || [];
  const sheds = d.sheds || [];
  const flocks = d.flocks || [];
  const eggs = d.eggs || [];
  const mort = d.mortality || [];
  const feed = d.feed || [];
  const active = useMemo(() => flocks.filter((f) => f.status === 'ACTIVE'), [flocks]);
  const allDown = !loading && Object.values(e).every(Boolean) && Object.keys(e).length > 0;
  const first = loading && !Object.keys(d).length;

  const days = useMemo(() => dateRange(start, today), [start, today]);
  const series = (rows, dateKey, valFn) => {
    const by = groupBy(rows, (r) => r[dateKey]);
    return days.map((x) => ({ date: x, v: sum(by.get(x) || [], valFn) }));
  };
  const eggWeek = useMemo(() => series(eggs, 'productionDate', (r) => r.totalEggs).slice(-7).map((x) => ({ date: x.date, Eggs: x.v })), [eggs]); // eslint-disable-line
  const feedTrend = useMemo(() => series(feed, 'issueDate', (r) => r.quantityKg).map((x) => ({ date: x.date, 'Feed (kg)': Number(x.v.toFixed(1)) })), [feed]); // eslint-disable-line
  const mortTrend = useMemo(() => series(mort, 'logDate', (r) => r.deadBirds).map((x) => ({ date: x.date, Dead: x.v })), [mort]); // eslint-disable-line
  const farmPop = useMemo(() => farms.map((f) => ({
    name: f.farmName,
    Birds: sum(active.filter((x) => x.farmId === f.id), (x) => x.currentCount),
    Capacity: sum(sheds.filter((s) => s.farmId === f.id), (s) => s.capacity),
  })), [farms, active, sheds]);

  const todayEggs = eggs.filter((r) => r.productionDate === today);
  const todayMort = mort.filter((r) => r.logDate === today);
  const todayFeed = feed.filter((r) => r.issueDate === today);
  const upcoming = d.upcoming || [];
  const overdue = d.overdue || [];

  // Flock performance: last-7-day laying % for layers, from real egg records
  const perf = useMemo(() => {
    const wk = addDays(today, -6);
    const byFlock = groupBy(eggs.filter((r) => r.productionDate >= wk), (r) => r.flockId);
    return active.map((f) => {
      const rs = byFlock.get(f.id) || [];
      const birds = sum(rs, (r) => r.birdsOnDate);
      return { ...f, laying: birds ? (sum(rs, (r) => r.totalEggs) * 100) / birds : null, std: rs[0]?.breedStandardPct ?? null };
    }).sort((a, b) => b.currentCount - a.currentCount);
  }, [active, eggs, today]);

  const perfCols = [
    { key: 'flockCode', header: 'Flock', render: (f) => (<><div className="cell-main"><Link to={`/flocks/${f.id}`}>{f.flockCode}</Link></div><div className="cell-sub">{f.farmName} · {f.shedName}</div></>) },
    { key: 'birdType', header: 'Type', render: (f) => <Badge value={f.birdType} /> },
    { key: 'ageDays', header: 'Age', align: 'right', render: (f) => `${f.ageDays} d` },
    { key: 'currentCount', header: 'Birds', align: 'right', render: (f) => fmtNum(f.currentCount) },
    { key: 'mortalityPct', header: 'Removed', align: 'right', render: (f) => fmtPct(f.mortalityPct, 2) },
    { key: 'laying', header: 'Laying % (7d)', align: 'right', render: (f) => (f.birdType !== 'LAYER' ? <span className="muted">n/a</span> : f.laying == null ? <span className="muted">No data</span> : <>{fmtPct(f.laying, 1)}<div className="cell-sub">std {fmtPct(f.std, 0)}</div></>) },
  ];

  const err = (k) => e[k] || null;
  const ld = (k) => first || (loading && d[k] === undefined);

  // A Farm Manager who owns no farm yet (a new account) gets a welcome instead of a wall of zeros.
  if (!isAdmin && !loading && !e.farms && d.farms && d.farms.length === 0) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Your farms at a glance." />
        <div className="card">
          <EmptyState
            icon={Warehouse}
            title="Welcome! Start by adding your first farm."
            text="Add a farm, then its sheds and flocks. Everything you add is private to your account."
            action={<Link className="btn btn-primary" to="/farms">Add your first farm</Link>}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`Operations at a glance for ${fmtDate(today)}. Figures come straight from the backend; nothing is estimated.`}
        actions={<button className="btn" onClick={reload} disabled={loading}><RefreshCw size={15} /> Refresh</button>}
      />
      {allDown && <ErrorState error={Object.values(e)[0]} onRetry={reload} />}
      {!allDown && (
        <>
          <div className="grid cols-4">
            <StatCard icon={Warehouse} label="Total farms" value={err('farms') ? '—' : fmtNum(farms.length)} note={err('farms') ? 'Unavailable' : `${farms.filter((f) => f.status === 'ACTIVE').length} active`} loading={ld('farms')} />
            <StatCard icon={Building2} label="Total sheds" value={err('sheds') ? '—' : fmtNum(sheds.length)} note={err('sheds') ? 'Unavailable' : `${fmtNum(sum(sheds, (s) => s.capacity))} bird capacity`} loading={ld('sheds')} />
            <StatCard icon={Bird} label="Active flocks" value={err('flocks') ? '—' : fmtNum(active.length)} note={err('flocks') ? 'Unavailable' : `${flocks.length} flocks in total`} loading={ld('flocks')} />
            <StatCard icon={Users} label="Total birds" value={err('flocks') ? '—' : fmtNum(sum(active, (f) => f.currentCount))} note="In active flocks" tone="egg" loading={ld('flocks')} />
            <StatCard icon={Egg} label="Today's egg production" value={err('eggs') ? '—' : fmtNum(sum(todayEggs, (r) => r.totalEggs))} note={err('eggs') ? 'Unavailable' : todayEggs.length ? `${todayEggs.length} flock records` : 'No records entered today'} tone="egg" loading={ld('eggs')} />
            <StatCard icon={Skull} label="Today's mortality" value={err('mortality') ? '—' : fmtNum(sum(todayMort, (r) => r.deadBirds))} note={err('mortality') ? 'Unavailable' : todayMort.length ? `${todayMort.length} flock records` : 'No records entered today'} tone="clay" loading={ld('mortality')} />
            <StatCard icon={Wheat} label="Feed consumption today" value={err('feed') ? '—' : fmtKg(sum(todayFeed, (r) => r.quantityKg), 0)} note={err('feed') ? 'Unavailable' : todayFeed.length ? `${todayFeed.length} issues` : 'No feed issued today'} tone="sky" loading={ld('feed')} />
            <StatCard icon={Syringe} label="Upcoming vaccinations" value={err('upcoming') ? '—' : fmtNum(upcoming.length)} note={err('overdue') ? 'Next 7 days' : overdue.length ? `${overdue.length} overdue · next 7 days` : 'Next 7 days · none overdue'} tone={overdue.length ? 'clay' : ''} loading={ld('upcoming')} />
          </div>

          <div className="grid cols-2 mt">
            <ChartCard title="Weekly egg production" subtitle="Total eggs per day, last 7 days">
              <Chart data={eggs.length ? eggWeek : []} loading={ld('eggs')} error={err('eggs')} emptyTitle="No egg production recorded" emptyText="Record daily production on the Egg Production page.">
                <BarChart data={eggWeek}>
                  <CartesianGrid stroke="#e1eae4" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={fmtShortDate} tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<ChartTip labelFmt={fmtDate} />} />
                  <Bar dataKey="Eggs" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </Chart>
            </ChartCard>
            <ChartCard title="Farm-wise bird population" subtitle="Live birds in active flocks vs. shed capacity">
              <Chart data={farmPop} loading={ld('flocks')} error={err('flocks') || err('farms')} emptyTitle="No farms yet">
                <BarChart data={farmPop}>
                  <CartesianGrid stroke="#e1eae4" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<ChartTip />} />
                  <Legend />
                  <Bar dataKey="Birds" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Capacity" fill={CHART_COLORS[7]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </Chart>
            </ChartCard>
            <ChartCard title="Feed consumption trend" subtitle={`Kilograms issued per day, last ${DAYS} days`}>
              <Chart data={feed.length ? feedTrend : []} loading={ld('feed')} error={err('feed')} emptyTitle="No feed issued recently" emptyText="Feed issue records will be charted here.">
                <LineChart data={feedTrend}>
                  <CartesianGrid stroke="#e1eae4" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={fmtShortDate} tick={{ fontSize: 12 }} minTickGap={20} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<ChartTip labelFmt={fmtDate} />} />
                  <Line type="monotone" dataKey="Feed (kg)" stroke={CHART_COLORS[0]} strokeWidth={2.5} dot={false} />
                </LineChart>
              </Chart>
            </ChartCard>
            <ChartCard title="Mortality trend" subtitle={`Dead birds per day, last ${DAYS} days`}>
              <Chart data={mort.length ? mortTrend : []} loading={ld('mortality')} error={err('mortality')} emptyTitle="No mortality recorded recently" emptyText="Good news, or nothing has been logged yet.">
                <BarChart data={mortTrend}>
                  <CartesianGrid stroke="#e1eae4" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={fmtShortDate} tick={{ fontSize: 12 }} minTickGap={20} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip content={<ChartTip labelFmt={fmtDate} />} />
                  <Bar dataKey="Dead" fill={CHART_COLORS[3]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </Chart>
            </ChartCard>
          </div>

          <div className="grid cols-3 mt">
            <Panel title="Recent egg production" to="/eggs" loading={ld('eggs')} error={err('eggs')} onRetry={reload}
              empty={!eggs.length && { title: 'No egg records', text: `Nothing recorded in the last ${DAYS} days.` }}>
              <ul className="list">
                {[...eggs].sort((a, b) => b.productionDate.localeCompare(a.productionDate) || a.flockCode.localeCompare(b.flockCode)).slice(0, 6).map((r) => (
                  <li key={r.id}><div><div className="cell-main">{r.flockCode}</div><div className="cell-sub">{fmtDate(r.productionDate)} · {r.shedName}</div></div>
                    <div className="meta"><strong style={{ color: 'var(--ink)' }}>{fmtNum(r.totalEggs)}</strong><div>{fmtPct(r.productionPct, 1)}</div></div></li>
                ))}
              </ul>
            </Panel>
            <Panel title="Upcoming vaccinations" to="/vaccinations" loading={ld('upcoming')} error={err('upcoming')} onRetry={reload}
              empty={!upcoming.length && { title: 'Nothing due this week', text: overdue.length ? `${overdue.length} vaccination(s) are overdue.` : 'No vaccinations are scheduled in the next 7 days.' }}>
              <ul className="list">
                {upcoming.slice(0, 6).map((v) => (
                  <li key={v.id}><div><div className="cell-main">{v.vaccineName}</div><div className="cell-sub">{v.flockCode} · {v.shedName}</div></div>
                    <div className="meta">{fmtDate(v.dueDate)}<div>{v.daysToDue === 0 ? 'Today' : `In ${v.daysToDue} d`}</div></div></li>
                ))}
              </ul>
            </Panel>
            <Panel title="Recent mortality" to="/mortality" loading={ld('mortality')} error={err('mortality')} onRetry={reload}
              empty={!mort.length && { title: 'No mortality recorded', text: `Nothing logged in the last ${DAYS} days.` }}>
              <ul className="list">
                {[...mort].sort((a, b) => b.logDate.localeCompare(a.logDate)).slice(0, 6).map((r) => (
                  <li key={r.id}><div><div className="cell-main">{r.flockCode}</div><div className="cell-sub">{fmtDate(r.logDate)} · {titleCase(r.reason)}</div></div>
                    <div className="meta"><strong style={{ color: 'var(--clay)' }}>{fmtNum(r.deadBirds)}</strong><div>birds</div></div></li>
                ))}
              </ul>
            </Panel>
          </div>

          <div className="card mt">
            <div className="card-head">
              <div><h3>Flock performance overview</h3><div className="sub">Active flocks, largest first. Laying % uses egg records from the last 7 days.</div></div>
              <Link to="/flocks" className="sub">All flocks</Link>
            </div>
            <div className="card-body flush mt">
              <DataTable columns={perfCols} rows={perf} loading={ld('flocks')} error={err('flocks')} onRetry={reload} pageSize={10} emptyTitle="No active flocks" emptyText="Add a flock to start tracking performance." />
            </div>
          </div>
        </>
      )}
    </>
  );
}
