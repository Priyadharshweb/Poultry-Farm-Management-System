import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, ClipboardX } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Tabs from '../../components/Tabs';
import StatCard from '../../components/StatCard';
import { ChartCard, Chart, ChartTip } from '../../components/Charts';
import { Banner } from '../../components/States';
import { FilterBar, SelectFilter, DateFilter } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { eggProductionApi, feedIssuesApi, mortalityApi, vaccinationsApi, birdSalesApi } from '../../api';
import { CHART_COLORS } from '../../utils/constants';
import { addDays, fmtNum, fmtPct, fmtINR, fmtKg, groupBy, sum, titleCase, todayISO } from '../../utils/format';

const flockLink = (id, code, sub) => (<><div className="cell-main"><Link to={`/flocks/${id}`}>{code}</Link></div>{sub && <div className="cell-sub">{sub}</div>}</>);

/** Runs a report query and applies the farm filter by mapping flockId -> farmId. */
function useReport(fetcher, { from, to, farmId, flocks }) {
  const q = useApi(fetcher, [from, to]);
  const flockFarm = useMemo(() => Object.fromEntries(flocks.map((f) => [f.id, f.farmId])), [flocks]);
  const rows = useMemo(() => (q.data || []).filter((r) => !farmId || String(flockFarm[r.flockId]) === String(farmId)), [q.data, farmId, flockFarm]);
  return { ...q, rows };
}

function Note({ children }) { return <div className="report-note">{children}</div>; }

function EggReport(ctx) {
  const { rows, loading, error, reload } = useReport(() => eggProductionApi.list({ from: ctx.from, to: ctx.to }), ctx);
  const data = useMemo(() => [...groupBy(rows, (r) => r.flockId)].map(([id, rs]) => {
    const eggs = sum(rs, (r) => r.totalEggs); const birds = sum(rs, (r) => r.birdsOnDate);
    const pct = birds ? (eggs * 100) / birds : null; const std = rs[0].breedStandardPct != null ? Number(rs[0].breedStandardPct) : null;
    return { id, flockCode: rs[0].flockCode, farmName: rs[0].farmName, shedName: rs[0].shedName, days: rs.length, eggs, a: sum(rs, (r) => r.gradeA), b: sum(rs, (r) => r.gradeB), c: sum(rs, (r) => r.gradeC), d: sum(rs, (r) => r.damagedEggs), pct, std, diff: pct != null && std != null ? pct - std : null };
  }), [rows]);
  const cols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => flockLink(r.id, r.flockCode, `${r.farmName} · ${r.shedName}`), csv: (r) => r.flockCode },
    { key: 'days', header: 'Days', align: 'right', sortable: true },
    { key: 'eggs', header: 'Total eggs', align: 'right', sortable: true, render: (r) => fmtNum(r.eggs) },
    { key: 'a', header: 'Grade A', align: 'right', render: (r) => fmtNum(r.a) },
    { key: 'b', header: 'Grade B', align: 'right', render: (r) => fmtNum(r.b) },
    { key: 'c', header: 'Grade C', align: 'right', render: (r) => fmtNum(r.c) },
    { key: 'd', header: 'Damaged', align: 'right', render: (r) => fmtNum(r.d) },
    { key: 'pct', header: 'Avg production %', align: 'right', sortable: true, render: (r) => fmtPct(r.pct, 2) },
    { key: 'std', header: 'Breed std %', align: 'right', render: (r) => fmtPct(r.std, 0) },
    { key: 'diff', header: 'Vs. standard', align: 'right', sortable: true, render: (r) => (r.diff == null ? '—' : <span style={{ color: r.diff >= 0 ? 'var(--forest-700)' : 'var(--clay)', fontWeight: 600 }}>{r.diff >= 0 ? '+' : ''}{fmtNum(r.diff, 1)} pts</span>), csv: (r) => r.diff?.toFixed(2) },
  ];
  const chart = data.map((r) => ({ name: r.flockCode, 'Actual %': Number((r.pct || 0).toFixed(2)), 'Standard %': r.std }));
  return (
    <div className="stack">
      <ChartCard title="Average production vs. breed standard">
        <Chart data={chart} loading={loading && !rows.length} error={error} emptyTitle="No egg production in this period">
          <BarChart data={chart}><CartesianGrid stroke="#e1eae4" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 12 }} /><Tooltip content={<ChartTip unit="%" />} /><Legend />
            <Bar dataKey="Actual %" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} /><Bar dataKey="Standard %" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} /></BarChart>
        </Chart>
      </ChartCard>
      <div className="card"><DataTable columns={cols} rows={data} loading={loading && !rows.length} error={error} onRetry={reload} exportName="report-egg-production" pageSize={25} defaultSort={{ key: 'eggs', dir: 'desc' }} emptyTitle="No egg production in this period"
        totalRow={data.length ? { days: sum(data, (r) => r.days), eggs: fmtNum(sum(data, (r) => r.eggs)), a: fmtNum(sum(data, (r) => r.a)), b: fmtNum(sum(data, (r) => r.b)), c: fmtNum(sum(data, (r) => r.c)), d: fmtNum(sum(data, (r) => r.d)) } : null} />
        <Note>Production % = eggs ÷ live birds on each recorded day. Egg sales revenue is not included: the backend has no egg sales API.</Note></div>
    </div>
  );
}

function FeedCostReport(ctx) {
  const { rows, loading, error, reload } = useReport(() => feedIssuesApi.list({ from: ctx.from, to: ctx.to }), ctx);
  const byId = Object.fromEntries(ctx.flocks.map((f) => [f.id, f]));
  const data = useMemo(() => [...groupBy(rows, (r) => r.flockId)].map(([id, rs]) => {
    const kg = sum(rs, (r) => r.quantityKg); const cost = sum(rs, (r) => r.totalCost); const f = byId[id];
    return { id, flockCode: rs[0].flockCode, shedName: rs[0].shedName, kg, cost, perKg: kg ? cost / kg : null, birds: f?.currentCount ?? null, perBird: f?.currentCount ? cost / f.currentCount : null };
  }), [rows, ctx.flocks]); // eslint-disable-line
  const cols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => flockLink(r.id, r.flockCode, r.shedName), csv: (r) => r.flockCode },
    { key: 'kg', header: 'Feed issued', align: 'right', sortable: true, render: (r) => fmtKg(r.kg, 1), csv: (r) => r.kg },
    { key: 'cost', header: 'Feed cost', align: 'right', sortable: true, render: (r) => fmtINR(r.cost), csv: (r) => r.cost },
    { key: 'perKg', header: 'Avg cost / kg', align: 'right', render: (r) => fmtINR(r.perKg) },
    { key: 'birds', header: 'Birds now', align: 'right', render: (r) => fmtNum(r.birds) },
    { key: 'perBird', header: 'Cost / bird (current)', align: 'right', sortable: true, render: (r) => fmtINR(r.perBird) },
  ];
  const chart = data.map((r) => ({ name: r.flockCode, Cost: Math.round(r.cost) }));
  return (
    <div className="stack">
      <ChartCard title="Feed cost per flock">
        <Chart data={chart} loading={loading && !rows.length} error={error} emptyTitle="No feed issued in this period">
          <BarChart data={chart}><CartesianGrid stroke="#e1eae4" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip content={<ChartTip unit=" ₹" />} /><Bar dataKey="Cost" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} /></BarChart>
        </Chart>
      </ChartCard>
      <div className="card"><DataTable columns={cols} rows={data} loading={loading && !rows.length} error={error} onRetry={reload} exportName="report-feed-cost" pageSize={25} defaultSort={{ key: 'cost', dir: 'desc' }} emptyTitle="No feed issued in this period"
        totalRow={data.length ? { kg: fmtKg(sum(data, (r) => r.kg), 1), cost: fmtINR(sum(data, (r) => r.cost)) } : null} />
        <Note>Cost is quantity × cost per kg on each feed issue record. Cost per bird divides by the flock's current live birds. Purchase invoices and feed stock are not part of this figure.</Note></div>
    </div>
  );
}

function MortalityReport(ctx) {
  const { rows, loading, error, reload } = useReport(() => mortalityApi.list({ from: ctx.from, to: ctx.to }), ctx);
  const byId = Object.fromEntries(ctx.flocks.map((f) => [f.id, f]));
  const data = useMemo(() => [...groupBy(rows, (r) => r.flockId)].map(([id, rs]) => {
    const f = byId[id]; const dead = sum(rs, (r) => r.deadBirds);
    return { id, flockCode: rs[0].flockCode, shedName: rs[0].shedName, records: rs.length, dead, initial: f?.initialCount ?? null, pct: f ? (dead * 100) / f.initialCount : null };
  }), [rows, ctx.flocks]); // eslint-disable-line
  const reasons = useMemo(() => [...groupBy(rows, (r) => r.reason || 'UNKNOWN')].map(([k, rs]) => ({ id: k, reason: titleCase(k), dead: sum(rs, (r) => r.deadBirds), records: rs.length })), [rows]);
  const total = sum(rows, (r) => r.deadBirds);
  const cols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => flockLink(r.id, r.flockCode, r.shedName), csv: (r) => r.flockCode },
    { key: 'records', header: 'Records', align: 'right', sortable: true },
    { key: 'dead', header: 'Dead birds', align: 'right', sortable: true, render: (r) => fmtNum(r.dead) },
    { key: 'initial', header: 'Initial birds', align: 'right', render: (r) => fmtNum(r.initial) },
    { key: 'pct', header: 'Mortality % of initial', align: 'right', sortable: true, render: (r) => fmtPct(r.pct, 2) },
  ];
  const rcols = [
    { key: 'reason', header: 'Reason', sortable: true }, { key: 'records', header: 'Records', align: 'right', sortable: true },
    { key: 'dead', header: 'Dead birds', align: 'right', sortable: true, render: (r) => fmtNum(r.dead) },
    { key: 'share', header: 'Share', align: 'right', accessor: (r) => r.dead, render: (r) => fmtPct(total ? (r.dead * 100) / total : 0, 1), csv: (r) => (total ? ((r.dead * 100) / total).toFixed(1) : '') },
  ];
  const chart = data.map((r) => ({ name: r.flockCode, Dead: r.dead }));
  return (
    <div className="stack">
      <ChartCard title="Dead birds per flock"><Chart data={chart} loading={loading && !rows.length} error={error} emptyTitle="No mortality in this period">
        <BarChart data={chart}><CartesianGrid stroke="#e1eae4" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip content={<ChartTip />} /><Bar dataKey="Dead" fill={CHART_COLORS[3]} radius={[4, 4, 0, 0]} /></BarChart></Chart></ChartCard>
      <div className="grid cols-21">
        <div className="card"><div className="card-head"><h3>By flock</h3></div><div className="card-body flush mt"><DataTable columns={cols} rows={data} loading={loading && !rows.length} error={error} onRetry={reload} exportName="report-mortality-by-flock" defaultSort={{ key: 'dead', dir: 'desc' }} emptyTitle="No mortality in this period" totalRow={data.length ? { records: sum(data, (r) => r.records), dead: fmtNum(total) } : null} /></div></div>
        <div className="card"><div className="card-head"><h3>By reason</h3></div><div className="card-body flush mt"><DataTable columns={rcols} rows={reasons} loading={loading && !rows.length} error={error} exportName="report-mortality-by-reason" defaultSort={{ key: 'dead', dir: 'desc' }} emptyTitle="No data" /></div></div>
      </div>
    </div>
  );
}

function FlockPerformance(ctx) {
  const eggs = useReport(() => eggProductionApi.list({ from: ctx.from, to: ctx.to }), ctx);
  const feed = useReport(() => feedIssuesApi.list({ from: ctx.from, to: ctx.to }), ctx);
  const mort = useReport(() => mortalityApi.list({ from: ctx.from, to: ctx.to }), ctx);
  const loading = eggs.loading || feed.loading || mort.loading;
  const error = eggs.error || feed.error || mort.error;
  const data = useMemo(() => {
    const e = groupBy(eggs.rows, (r) => r.flockId); const f = groupBy(feed.rows, (r) => r.flockId); const m = groupBy(mort.rows, (r) => r.flockId);
    return ctx.flocks.filter((x) => x.status === 'ACTIVE' && (!ctx.farmId || String(x.farmId) === String(ctx.farmId))).map((x) => {
      const er = e.get(x.id) || []; const birds = sum(er, (r) => r.birdsOnDate); const kg = sum(f.get(x.id) || [], (r) => r.quantityKg);
      return { id: x.id, flockCode: x.flockCode, farmName: x.farmName, shedName: x.shedName, birdType: x.birdType, breedName: x.breedName, ageDays: x.ageDays, current: x.currentCount, removed: x.mortalityPct,
        dead: sum(m.get(x.id) || [], (r) => r.deadBirds), kg, kgPerBird: x.currentCount ? kg / x.currentCount : null,
        eggs: x.birdType === 'LAYER' ? sum(er, (r) => r.totalEggs) : null, laying: x.birdType === 'LAYER' && birds ? (sum(er, (r) => r.totalEggs) * 100) / birds : null, std: er[0]?.breedStandardPct ?? null };
    });
  }, [eggs.rows, feed.rows, mort.rows, ctx.flocks, ctx.farmId]); // eslint-disable-line
  const cols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => flockLink(r.id, r.flockCode, `${r.farmName} · ${r.shedName}`), csv: (r) => r.flockCode },
    { key: 'breedName', header: 'Breed', render: (r) => (<>{r.breedName}<div className="cell-sub">{titleCase(r.birdType)}</div></>), csv: (r) => r.breedName },
    { key: 'ageDays', header: 'Age (days)', align: 'right', sortable: true },
    { key: 'current', header: 'Birds', align: 'right', sortable: true, render: (r) => fmtNum(r.current) },
    { key: 'removed', header: 'Removed % (all time)', align: 'right', sortable: true, render: (r) => fmtPct(r.removed, 2) },
    { key: 'dead', header: 'Deaths in period', align: 'right', sortable: true, render: (r) => fmtNum(r.dead) },
    { key: 'kg', header: 'Feed (kg)', align: 'right', sortable: true, render: (r) => fmtNum(r.kg, 1) },
    { key: 'kgPerBird', header: 'Feed / bird (kg)', align: 'right', render: (r) => fmtNum(r.kgPerBird, 2) },
    { key: 'eggs', header: 'Eggs', align: 'right', render: (r) => (r.birdType === 'LAYER' ? fmtNum(r.eggs) : 'n/a') },
    { key: 'laying', header: 'Laying %', align: 'right', sortable: true, render: (r) => (r.birdType === 'LAYER' ? (r.laying == null ? '—' : <>{fmtPct(r.laying, 1)}<div className="cell-sub">std {fmtPct(r.std, 0)}</div></>) : 'n/a'), csv: (r) => r.laying?.toFixed(2) },
  ];
  return (
    <div className="card">
      <DataTable columns={cols} rows={data} loading={loading && !ctx.flocks.length} error={error} onRetry={() => { eggs.reload(); feed.reload(); mort.reload(); }} exportName="report-flock-performance" pageSize={25} defaultSort={{ key: 'flockCode', dir: 'asc' }} emptyTitle="No active flocks" />
      <Note><strong>Needs backend support:</strong> feed conversion ratio (FCR), body weight and weight gain. Those depend on the flock_weights table, which has no API yet, so they are not shown rather than estimated.</Note>
    </div>
  );
}

function VaccinationReport(ctx) {
  const q = useApi(() => vaccinationsApi.list(), []);
  const flockFarm = Object.fromEntries(ctx.flocks.map((f) => [f.id, f.farmId]));
  const rows = useMemo(() => (q.data || []).filter((v) => v.dueDate >= ctx.from && v.dueDate <= ctx.to && (!ctx.farmId || String(flockFarm[v.flockId]) === String(ctx.farmId))), [q.data, ctx.from, ctx.to, ctx.farmId, ctx.flocks]); // eslint-disable-line
  const cnt = (fn) => rows.filter(fn).length;
  const completed = cnt((v) => v.status === 'COMPLETED'); const overdue = cnt((v) => v.overdue); const missed = cnt((v) => v.status === 'MISSED'); const sched = cnt((v) => v.status === 'SCHEDULED' && !v.overdue);
  const due = completed + overdue + missed;
  const data = useMemo(() => [...groupBy(rows, (v) => v.flockId)].map(([id, rs]) => ({
    id, flockCode: rs[0].flockCode, shedName: rs[0].shedName, total: rs.length, completed: rs.filter((v) => v.status === 'COMPLETED').length,
    upcoming: rs.filter((v) => v.status === 'SCHEDULED' && !v.overdue).length, overdue: rs.filter((v) => v.overdue).length, missed: rs.filter((v) => v.status === 'MISSED').length,
  })), [rows]);
  const cols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => flockLink(r.id, r.flockCode, r.shedName), csv: (r) => r.flockCode },
    { key: 'total', header: 'Total', align: 'right', sortable: true }, { key: 'completed', header: 'Completed', align: 'right', sortable: true },
    { key: 'upcoming', header: 'Upcoming', align: 'right' }, { key: 'overdue', header: 'Overdue', align: 'right', sortable: true }, { key: 'missed', header: 'Missed', align: 'right' },
    { key: 'rate', header: 'Completion rate', align: 'right', accessor: (r) => { const d = r.completed + r.overdue + r.missed; return d ? r.completed / d : null; }, sortable: true,
      render: (r) => { const d = r.completed + r.overdue + r.missed; return d ? fmtPct((r.completed * 100) / d, 0) : '—'; }, csv: (r) => { const d = r.completed + r.overdue + r.missed; return d ? ((r.completed * 100) / d).toFixed(0) : ''; } },
  ];
  return (
    <div className="stack">
      <div className="grid cols-4">
        <StatCard icon={Info} label="Completed" value={fmtNum(completed)} loading={q.loading && !q.data} />
        <StatCard icon={Info} label="Upcoming" value={fmtNum(sched)} tone="sky" loading={q.loading && !q.data} />
        <StatCard icon={Info} label="Overdue / missed" value={fmtNum(overdue + missed)} tone="clay" loading={q.loading && !q.data} />
        <StatCard icon={Info} label="Completion rate" value={due ? fmtPct((completed * 100) / due, 0) : '—'} note="Completed ÷ (completed + overdue + missed)" tone="egg" loading={q.loading && !q.data} />
      </div>
      <div className="card"><DataTable columns={cols} rows={data} loading={q.loading && !q.data} error={q.error} onRetry={q.reload} exportName="report-vaccinations" pageSize={25} defaultSort={{ key: 'overdue', dir: 'desc' }} emptyTitle="No vaccinations due in this period" emptyText="The report covers vaccinations whose due date falls in the selected range." />
        <Note>Covers vaccinations with a due date inside the selected range.</Note></div>
    </div>
  );
}

function BirdSalesReport(ctx) {
  const { rows, loading, error, reload } = useReport(() => birdSalesApi.list({ from: ctx.from, to: ctx.to }), ctx);
  const data = useMemo(() => [...groupBy(rows, (r) => r.flockId)].map(([id, rs]) => ({
    id, flockCode: rs[0].flockCode, shedName: rs[0].shedName, sales: rs.length, birds: sum(rs, (r) => r.quantity), amount: sum(rs, (r) => r.totalAmount),
    paid: sum(rs.filter((r) => r.paymentStatus === 'PAID'), (r) => r.totalAmount), open: sum(rs.filter((r) => r.paymentStatus !== 'PAID'), (r) => r.totalAmount),
  })), [rows]);
  const total = sum(rows, (r) => r.totalAmount); const birds = sum(rows, (r) => r.quantity);
  const cols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => flockLink(r.id, r.flockCode, r.shedName), csv: (r) => r.flockCode },
    { key: 'sales', header: 'Invoices', align: 'right', sortable: true }, { key: 'birds', header: 'Birds sold', align: 'right', sortable: true, render: (r) => fmtNum(r.birds) },
    { key: 'amount', header: 'Sales value', align: 'right', sortable: true, render: (r) => fmtINR(r.amount) }, { key: 'avg', header: 'Avg / bird', align: 'right', accessor: (r) => r.amount / r.birds, render: (r) => fmtINR(r.amount / r.birds) },
    { key: 'paid', header: 'Paid invoices', align: 'right', render: (r) => fmtINR(r.paid) }, { key: 'open', header: 'Not fully paid', align: 'right', sortable: true, render: (r) => fmtINR(r.open) },
  ];
  const chart = data.map((r) => ({ name: r.flockCode, Paid: Math.round(r.paid), 'Not fully paid': Math.round(r.open) }));
  return (
    <div className="stack">
      <div className="grid cols-3">
        <StatCard icon={Info} label="Sales value" value={fmtINR(total, 0)} tone="egg" loading={loading && !rows.length} />
        <StatCard icon={Info} label="Birds sold" value={fmtNum(birds)} loading={loading && !rows.length} />
        <StatCard icon={Info} label="Average price / bird" value={birds ? fmtINR(total / birds, 2) : '—'} tone="sky" loading={loading && !rows.length} />
      </div>
      <ChartCard title="Sales value per flock"><Chart data={chart} loading={loading && !rows.length} error={error} emptyTitle="No sales in this period">
        <BarChart data={chart}><CartesianGrid stroke="#e1eae4" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip content={<ChartTip unit=" ₹" />} /><Legend />
          <Bar dataKey="Paid" stackId="s" fill={CHART_COLORS[0]} /><Bar dataKey="Not fully paid" stackId="s" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} /></BarChart></Chart></ChartCard>
      <div className="card"><DataTable columns={cols} rows={data} loading={loading && !rows.length} error={error} onRetry={reload} exportName="report-bird-sales" pageSize={25} defaultSort={{ key: 'amount', dir: 'desc' }} emptyTitle="No bird sales in this period"
        totalRow={data.length ? { sales: sum(data, (r) => r.sales), birds: fmtNum(birds), amount: fmtINR(total), paid: fmtINR(sum(data, (r) => r.paid)), open: fmtINR(sum(data, (r) => r.open)) } : null} />
        <Note>Payment status is per invoice: invoices marked Partial are counted in full under “Not fully paid” because the backend does not store the amount received.</Note></div>
    </div>
  );
}

const REPORTS = [
  { key: 'eggs', label: 'Egg production', C: EggReport, text: 'Eggs, grades and production % against the breed standard.' },
  { key: 'feed', label: 'Feed cost per flock', C: FeedCostReport, text: 'Feed issued and its cost, per flock.' },
  { key: 'mortality', label: 'Mortality', C: MortalityReport, text: 'Deaths by flock and by reason.' },
  { key: 'performance', label: 'Flock performance', C: FlockPerformance, text: 'Feed, mortality and laying results for active flocks.' },
  { key: 'vaccination', label: 'Vaccination', C: VaccinationReport, text: 'Completed, upcoming, overdue and missed vaccinations.' },
  { key: 'sales', label: 'Bird sales', C: BirdSalesReport, text: 'Birds sold, revenue and outstanding payments.' },
];

export default function Reports() {
  const [tab, setTab] = useState('eggs');
  const [from, setFrom] = useState(addDays(todayISO(), -29));
  const [to, setTo] = useState(todayISO());
  const [farmId, setFarmId] = useState('');
  const lk = useLookups(['farms', 'flocks']);
  const cur = REPORTS.find((r) => r.key === tab);
  const ctx = { from, to, farmId, flocks: lk.flocks };
  const C = cur.C;
  return (
    <>
      <PageHeader title="Reports" subtitle="Calculated in the browser from the backend's record lists. Every table can be exported to CSV." />
      <Tabs tabs={REPORTS.map((r) => ({ key: r.key, label: r.label }))} active={tab} onChange={setTab} />
      <div className="card" style={{ marginBottom: 18 }}>
        <FilterBar>
          <DateFilter label={tab === 'vaccination' ? 'Due from' : 'From'} value={from} onChange={setFrom} max={tab === 'vaccination' ? undefined : (to || todayISO())} />
          <DateFilter label="To" value={to} onChange={setTo} min={from} max={tab === 'vaccination' ? undefined : todayISO()} />
          <SelectFilter label="Farm" value={farmId} onChange={setFarmId} options={opts(lk.farms, 'id', (f) => f.farmName)} all="All farms" />
          <div className="filter grow"><label>About this report</label><div className="muted" style={{ padding: '6px 0' }}>{cur.text}</div></div>
        </FilterBar>
      </div>
      {lk.errors.flocks && <Banner tone="warn" title="Flock list unavailable.">Farm filtering and per-bird figures may be incomplete: {lk.errors.flocks.message}</Banner>}
      <C key={tab} {...ctx} />
      <div className="card mt">
        <div className="card-head"><h3><ClipboardX size={16} style={{ verticalAlign: -3, marginRight: 6 }} />Reports that need more backend support</h3></div>
        <div className="card-body">
          <ul className="list">
            <li><span><strong>Feed conversion ratio and weight gain</strong><div className="cell-sub">Needs an API over the flock_weights table.</div></span></li>
            <li><span><strong>Egg sales and revenue</strong><div className="cell-sub">Needs an API over the egg_sales table.</div></span></li>
            <li><span><strong>Feed stock balance and reconciliation</strong><div className="cell-sub">Needs an API over feed_stock; feed issues do not deduct stock yet.</div></span></li>
            <li><span><strong>Procure-to-pay (receipts, invoices, payments)</strong><div className="cell-sub">Needs APIs over feed_goods_receipts, feed_invoices and feed_payments.</div></span></li>
            <li><span><strong>Mortality alerts and audit trail</strong><div className="cell-sub">Needs APIs over mortality_alerts and audit_log.</div></span></li>
            <li><span><strong>Server-side aggregation</strong><div className="cell-sub">Reports download the full record list for the period; very large histories would need summary endpoints.</div></span></li>
          </ul>
        </div>
      </div>
    </>
  );
}
