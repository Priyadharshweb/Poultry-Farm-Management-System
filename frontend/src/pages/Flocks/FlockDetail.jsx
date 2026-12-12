import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Pencil, Trash2, Bird, Users, CalendarDays, Percent } from 'lucide-react';
import { ResponsiveContainer, ComposedChart, BarChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import DetailList from '../../components/DetailList';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import Tabs from '../../components/Tabs';
import Progress from '../../components/Progress';
import CrudDialogs from '../../components/CrudDialogs';
import { ChartCard, Chart, ChartTip } from '../../components/Charts';
import { Loading, ErrorState, EmptyState, Banner } from '../../components/States';
import { useMulti } from '../../hooks/useApi';
import { useLookups } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { flocksApi, feedIssuesApi, mortalityApi, vaccinationsApi, eggProductionApi } from '../../api';
import { flockFields } from './flockFields';
import FcrCard from './FcrCard';
import { weeks } from './Flocks';
import { fmtNum, fmtPct, fmtDate, fmtShortDate, fmtINR, fmtKg, sum, titleCase } from '../../utils/format';
import { CHART_COLORS } from '../../utils/constants';

export default function FlockDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [tab, setTab] = useState('overview');
  const lk = useLookups(['sheds', 'breeds']);
  const { data, errors, loading, reload } = useMulti({
    flock: () => flocksApi.get(id),
    feed: () => feedIssuesApi.list({ flockId: id }),
    mortality: () => mortalityApi.list({ flockId: id }),
    vaccinations: () => vaccinationsApi.list({ flockId: id }),
    eggs: () => eggProductionApi.list({ flockId: id }),
  }, [id]);
  const crud = useCrud({
    api: { ...flocksApi, remove: async (i) => { await flocksApi.remove(i); nav('/flocks'); } },
    entity: 'Flock', reload, nameOf: (r) => `${r.flockCode} – ${r.flockName}`,
  });

  if (loading && !data.flock) return <Loading />;
  if (errors.flock) return <ErrorState error={errors.flock} onRetry={reload} />;
  const f = data.flock;
  if (!f) return null;

  const feed = data.feed || [];
  const mort = data.mortality || [];
  const vacc = data.vaccinations || [];
  const eggs = data.eggs || [];
  const isLayer = f.birdType === 'LAYER';
  const shedFormOpts = lk.sheds.map((s) => ({ value: s.id, label: `${s.farmName} · ${s.shedName} (${s.shedType}, cap. ${fmtNum(s.capacity)})`, shedType: s.shedType, capacity: s.capacity }));
  const breedFormOpts = lk.breeds.map((b) => ({ value: b.id, label: b.breedName, birdType: b.birdType }));
  const overdue = vacc.filter((v) => v.overdue).length;

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'feed', label: 'Feed history', count: errors.feed ? undefined : feed.length },
    { key: 'mortality', label: 'Mortality history', count: errors.mortality ? undefined : mort.length },
    { key: 'vaccinations', label: 'Vaccination history', count: errors.vaccinations ? undefined : vacc.length, alert: overdue > 0 },
    { key: 'eggs', label: 'Egg production', count: isLayer && !errors.eggs ? eggs.length : undefined },
  ];

  const feedCols = [
    { key: 'issueDate', header: 'Date', sortable: true, render: (r) => fmtDate(r.issueDate) },
    { key: 'feedName', header: 'Feed type', sortable: true },
    { key: 'quantityKg', header: 'Quantity', align: 'right', sortable: true, render: (r) => fmtKg(r.quantityKg, 2) },
    { key: 'costPerKg', header: 'Cost / kg', align: 'right', render: (r) => fmtINR(r.costPerKg) },
    { key: 'totalCost', header: 'Total cost', align: 'right', sortable: true, render: (r) => fmtINR(r.totalCost) },
    { key: 'remarks', header: 'Remarks' },
  ];
  const mortCols = [
    { key: 'logDate', header: 'Date', sortable: true, render: (r) => fmtDate(r.logDate) },
    { key: 'deadBirds', header: 'Dead birds', align: 'right', sortable: true, render: (r) => fmtNum(r.deadBirds) },
    { key: 'reason', header: 'Reason', sortable: true, render: (r) => titleCase(r.reason) },
    { key: 'remarks', header: 'Remarks' },
  ];
  const vaccCols = [
    { key: 'vaccineName', header: 'Vaccine', sortable: true, render: (r) => (<><div className="cell-main">{r.vaccineName}</div><div className="cell-sub">{r.diseaseTarget}</div></>), csv: (r) => r.vaccineName },
    { key: 'method', header: 'Method', render: (r) => titleCase(r.method) },
    { key: 'dueDate', header: 'Due', sortable: true, render: (r) => fmtDate(r.dueDate) },
    { key: 'administeredDate', header: 'Given', render: (r) => fmtDate(r.administeredDate) },
    { key: 'birdsVaccinated', header: 'Birds', align: 'right', render: (r) => fmtNum(r.birdsVaccinated) },
    { key: 'status', header: 'Status', render: (r) => (r.overdue ? <Badge tone="red">Overdue</Badge> : <Badge value={r.status} />), csv: (r) => (r.overdue ? 'OVERDUE' : r.status) },
  ];
  const eggCols = [
    { key: 'productionDate', header: 'Date', sortable: true, render: (r) => fmtDate(r.productionDate) },
    { key: 'totalEggs', header: 'Total', align: 'right', sortable: true, render: (r) => fmtNum(r.totalEggs) },
    { key: 'gradeA', header: 'Grade A', align: 'right', render: (r) => fmtNum(r.gradeA) },
    { key: 'gradeB', header: 'Grade B', align: 'right', render: (r) => fmtNum(r.gradeB) },
    { key: 'gradeC', header: 'Grade C', align: 'right', render: (r) => fmtNum(r.gradeC) },
    { key: 'damagedEggs', header: 'Damaged', align: 'right', render: (r) => fmtNum(r.damagedEggs) },
    { key: 'birdsOnDate', header: 'Birds', align: 'right', render: (r) => fmtNum(r.birdsOnDate) },
    { key: 'productionPct', header: 'Production %', align: 'right', sortable: true, render: (r) => fmtPct(r.productionPct, 2) },
  ];
  const eggTrend = [...eggs].sort((a, b) => a.productionDate.localeCompare(b.productionDate))
    .map((e) => ({ date: e.productionDate, Production: Number(e.productionPct), Standard: e.breedStandardPct != null ? Number(e.breedStandardPct) : null }));
  const feedTrend = Object.values(feed.reduce((m, r) => { (m[r.issueDate] ||= { date: r.issueDate, kg: 0 }).kg += Number(r.quantityKg); return m; }, {}))
    .sort((a, b) => a.date.localeCompare(b.date));
  const mortTrend = [...mort].sort((a, b) => a.logDate.localeCompare(b.logDate)).map((m) => ({ date: m.logDate, Dead: m.deadBirds }));

  const simpleTab = (err, cols, rows, exportName, emptyTitle, emptyText) => (
    <div className="card"><div className="card-body flush">
      <DataTable columns={cols} rows={rows} error={err} loading={loading} exportName={exportName} emptyTitle={emptyTitle} emptyText={emptyText}
        defaultSort={{ key: cols[0].key, dir: 'desc' }} />
    </div></div>
  );

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Flocks', to: '/flocks' }, { label: f.flockCode }]}
        title={`${f.flockCode} · ${f.flockName}`}
        subtitle={`${f.farmName} · ${f.shedName} · ${f.breedName}`}
        actions={
          <>
            <button className="btn" onClick={() => crud.openEdit(f)}><Pencil size={16} /> Edit</button>
            <button className="btn btn-danger" onClick={() => crud.askDelete(f)}><Trash2 size={16} /> Delete</button>
          </>
        }
      />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === 'overview' && (
        <>
          <div className="grid cols-4">
            <StatCard icon={Users} label="Birds now" value={fmtNum(f.currentCount)} note={`of ${fmtNum(f.initialCount)} placed`} tone="egg" />
            <StatCard icon={CalendarDays} label="Age" value={`${f.ageDays} days`} note={weeks(f.ageDays)} />
            <StatCard icon={Percent} label="Birds removed" value={fmtPct(f.mortalityPct, 2)} note="Deaths + sales vs. initial" tone="clay" />
            <StatCard icon={Bird} label="Status" value={<Badge value={f.status} />} note={<Badge value={f.birdType} />} />
          </div>
          <div className="grid cols-2 mt">
            <div className="card">
              <div className="card-head"><h3>Flock details</h3></div>
              <div className="card-body">
                <DetailList columns={2} items={[
                  { label: 'Flock code', value: f.flockCode },
                  { label: 'Flock name', value: f.flockName },
                  { label: 'Farm', value: <Link to={`/farms/${f.farmId}`}>{f.farmName}</Link> },
                  { label: 'Shed', value: <Link to={`/sheds/${f.shedId}`}>{f.shedName}</Link> },
                  { label: 'Breed', value: f.breedName },
                  { label: 'Bird type', value: <Badge value={f.birdType} /> },
                  { label: 'Start date', value: fmtDate(f.startDate) },
                  { label: 'End date', value: fmtDate(f.endDate) },
                  { label: 'Chick weight', value: f.chickWeightKg != null ? `${fmtNum(f.chickWeightKg, 3)} kg` : null },
                  { label: 'Initial count', value: fmtNum(f.initialCount) },
                ]} />
                <div className="mt"><Progress value={f.currentCount} max={f.initialCount} warnAt={101} /><div className="cell-sub">{fmtNum(f.currentCount)} of {fmtNum(f.initialCount)} birds remain</div></div>
              </div>
            </div>
            <div className="stack">
              <div className="card">
                <div className="card-head"><h3>Totals to date</h3></div>
                <div className="card-body">
                  <div className="kv"><span>Feed issued</span><span>{errors.feed ? '—' : fmtKg(sum(feed, (r) => r.quantityKg), 1)}</span></div>
                  <div className="kv"><span>Feed cost</span><span>{errors.feed ? '—' : fmtINR(sum(feed, (r) => r.totalCost))}</span></div>
                  <div className="kv"><span>Feed per bird (current)</span><span>{errors.feed || !f.currentCount ? '—' : `${fmtNum(sum(feed, (r) => r.quantityKg) / f.currentCount, 2)} kg`}</span></div>
                  <div className="kv"><span>Birds died (logged)</span><span>{errors.mortality ? '—' : fmtNum(sum(mort, (r) => r.deadBirds))}</span></div>
                  <div className="kv"><span>Vaccinations completed</span><span>{errors.vaccinations ? '—' : `${vacc.filter((v) => v.status === 'COMPLETED').length} of ${vacc.length}`}</span></div>
                  <div className="kv"><span>Vaccinations overdue</span><span>{errors.vaccinations ? '—' : overdue}</span></div>
                  {isLayer && <div className="kv"><span>Eggs produced</span><span>{errors.eggs ? '—' : fmtNum(sum(eggs, (r) => r.totalEggs))}</span></div>}
                </div>
              </div>
              <FcrCard flockId={id} />
            </div>
          </div>
        </>
      )}

      {tab === 'feed' && (
        <div className="stack">
          <ChartCard title="Daily feed issued (kg)" subtitle="From this flock's feed issue records">
            <Chart data={feedTrend} error={errors.feed} emptyTitle="No feed issued yet" emptyText="Feed issue records for this flock will be charted here.">
              <BarChart data={feedTrend}>
                <CartesianGrid stroke="#e1eae4" vertical={false} />
                <XAxis dataKey="date" tickFormatter={fmtShortDate} tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<ChartTip unit=" kg" labelFmt={fmtDate} />} />
                <Bar dataKey="kg" name="Feed" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </Chart>
          </ChartCard>
          {simpleTab(errors.feed, feedCols, feed, `${f.flockCode}-feed`, 'No feed issued to this flock', 'Record feed on the Feed Issues page.')}
        </div>
      )}

      {tab === 'mortality' && (
        <div className="stack">
          <ChartCard title="Daily mortality" subtitle="Dead birds logged for this flock">
            <Chart data={mortTrend} error={errors.mortality} emptyTitle="No mortality recorded" emptyText="No deaths have been logged for this flock.">
              <BarChart data={mortTrend}>
                <CartesianGrid stroke="#e1eae4" vertical={false} />
                <XAxis dataKey="date" tickFormatter={fmtShortDate} tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip content={<ChartTip labelFmt={fmtDate} />} />
                <Bar dataKey="Dead" fill={CHART_COLORS[3]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </Chart>
          </ChartCard>
          {simpleTab(errors.mortality, mortCols, mort, `${f.flockCode}-mortality`, 'No mortality records', 'Record deaths on the Mortality Tracking page.')}
        </div>
      )}

      {tab === 'vaccinations' && simpleTab(errors.vaccinations, vaccCols, vacc, `${f.flockCode}-vaccinations`, 'No vaccinations scheduled', 'Schedule vaccinations on the Vaccination Management page.')}

      {tab === 'eggs' && (isLayer ? (
        <div className="stack">
          <ChartCard title="Production % vs. breed standard" subtitle={`${f.breedName} standard shown as a line`}>
            <Chart data={eggTrend} error={errors.eggs} emptyTitle="No egg production recorded" emptyText="Daily egg records for this flock will be charted here.">
              <ComposedChart data={eggTrend}>
                <CartesianGrid stroke="#e1eae4" vertical={false} />
                <XAxis dataKey="date" tickFormatter={fmtShortDate} tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                <Tooltip content={<ChartTip unit="%" labelFmt={fmtDate} />} />
                <Legend />
                <Line type="monotone" dataKey="Production" stroke={CHART_COLORS[0]} strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="Standard" stroke={CHART_COLORS[1]} strokeDasharray="5 4" dot={false} />
              </ComposedChart>
            </Chart>
          </ChartCard>
          {simpleTab(errors.eggs, eggCols, eggs, `${f.flockCode}-eggs`, 'No egg production records', 'Record daily eggs on the Egg Production page.')}
        </div>
      ) : (
        <div className="card"><EmptyState title="Egg production applies to layer flocks" text="This is a broiler flock, so the backend does not accept egg production records for it." /></div>
      ))}

      <CrudDialogs
        crud={crud} size="wide"
        fields={(mode, row) => flockFields(shedFormOpts, breedFormOpts, mode, row)}
        deleteMessage={(x) => (<p><strong>{x.flockCode}</strong> will be deleted. A flock that already has feed, mortality, egg, vaccination or sales records cannot be deleted; the backend will say so.</p>)}
      />
    </>
  );
}
