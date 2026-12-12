import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Egg, Percent, Award, ShieldAlert } from 'lucide-react';
import { ComposedChart, Bar, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart } from 'recharts';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatCard from '../../components/StatCard';
import Tabs from '../../components/Tabs';
import CrudDialogs from '../../components/CrudDialogs';
import { ChartCard, Chart, ChartTip } from '../../components/Charts';
import { FilterBar, SelectFilter, DateFilter } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { eggProductionApi } from '../../api';
import { CHART_COLORS } from '../../utils/constants';
import { addDays, dateRange, fmtDate, fmtShortDate, fmtNum, fmtPct, groupBy, sum, todayISO } from '../../utils/format';

const eggFields = (flocks, mode, row) => {
  const flockById = Object.fromEntries(flocks.map((f) => [String(f.id), f]));
  const birds = (v) => (mode === 'edit' ? row?.birdsOnDate : flockById[String(v.flockId)]?.currentCount);
  const total = (v) => ['gradeA', 'gradeB', 'gradeC', 'damagedEggs'].reduce((a, k) => a + (Number(v[k]) || 0), 0);
  const grade = (name, label) => ({ name, label, type: 'number', integer: true, min: 0, max: 100000000, default: 0 });
  return [
    {
      name: 'flockId', label: 'Layer flock', type: 'select', numeric: true, required: true, disabled: mode === 'edit', span: 2,
      options: flocks.filter((f) => f.birdType === 'LAYER' && (mode === 'edit' || f.status === 'ACTIVE')).map((f) => ({ value: f.id, label: `${f.flockCode} · ${f.farmName} / ${f.shedName}` })),
      hint: mode === 'edit' ? 'The flock of a record cannot be changed.' : 'Only ACTIVE layer flocks are listed.',
    },
    { name: 'productionDate', label: 'Production date', type: 'date', required: true, maxToday: true, default: todayISO(), hint: 'One record per flock per day.', span: 2 },
    grade('gradeA', 'Grade A eggs'),
    grade('gradeB', 'Grade B eggs'),
    grade('gradeC', 'Grade C eggs'),
    {
      ...grade('damagedEggs', 'Damaged eggs'),
      hint: (v) => `Total eggs: ${fmtNum(total(v))}${birds(v) ? ` · live birds: ${fmtNum(birds(v))}` : ''}`,
      validate: (_, v) => (birds(v) && total(v) > birds(v) ? `Total eggs (${fmtNum(total(v))}) cannot exceed live birds (${fmtNum(birds(v))})` : ''),
    },
  ];
};

export default function EggProduction() {
  const [sp] = useSearchParams();
  const [farmId, setFarmId] = useState('');
  const [shedId, setShedId] = useState('');
  const [flockId, setFlockId] = useState(sp.get('flockId') || '');
  const [from, setFrom] = useState(addDays(todayISO(), -29));
  const [to, setTo] = useState(todayISO());
  const [tab, setTab] = useState('history');
  const { data, loading, error, reload } = useApi(() => eggProductionApi.list({ flockId, from, to }), [flockId, from, to]);
  const lk = useLookups(['farms', 'sheds', 'flocks']);
  const crud = useCrud({ api: eggProductionApi, entity: 'Egg production record', reload, nameOf: (r) => `${r.flockCode} · ${fmtDate(r.productionDate)}` });

  const layerFlocks = lk.flocks.filter((f) => f.birdType === 'LAYER');
  const flockById = useMemo(() => Object.fromEntries(lk.flocks.map((f) => [f.id, f])), [lk.flocks]);
  const rows = useMemo(() => (data || []).filter((r) => {
    const f = flockById[r.flockId];
    if (farmId && (!f || String(f.farmId) !== String(farmId))) return false;
    if (shedId && (!f || String(f.shedId) !== String(shedId))) return false;
    return true;
  }), [data, farmId, shedId, flockById]);

  const daily = useMemo(() => {
    const by = groupBy(rows, (r) => r.productionDate);
    const days = from && to && from <= to && dateRange(from, to).length <= 366 ? dateRange(from, to) : [...by.keys()].sort();
    return days.map((d) => {
      const rs = by.get(d) || [];
      const eggs = sum(rs, (r) => r.totalEggs);
      const birds = sum(rs, (r) => r.birdsOnDate);
      return { date: d, Eggs: eggs, 'Production %': birds ? Number(((eggs * 100) / birds).toFixed(2)) : null };
    });
  }, [rows, from, to]);

  const totals = useMemo(() => ({
    eggs: sum(rows, (r) => r.totalEggs), a: sum(rows, (r) => r.gradeA), b: sum(rows, (r) => r.gradeB),
    c: sum(rows, (r) => r.gradeC), d: sum(rows, (r) => r.damagedEggs), birds: sum(rows, (r) => r.birdsOnDate),
  }), [rows]);
  const grades = [
    { name: 'Grade A', value: totals.a }, { name: 'Grade B', value: totals.b },
    { name: 'Grade C', value: totals.c }, { name: 'Damaged', value: totals.d },
  ].filter((g) => g.value > 0);

  const byFlock = useMemo(() => [...groupBy(rows, (r) => r.flockId)].map(([id, rs]) => {
    const eggs = sum(rs, (r) => r.totalEggs);
    const birds = sum(rs, (r) => r.birdsOnDate);
    return {
      id, flockCode: rs[0].flockCode, shedName: rs[0].shedName, farmName: rs[0].farmName, days: rs.length, eggs,
      pct: birds ? (eggs * 100) / birds : null, std: rs[0].breedStandardPct != null ? Number(rs[0].breedStandardPct) : null,
      gradeAPct: eggs ? (sum(rs, (r) => r.gradeA) * 100) / eggs : null,
    };
  }), [rows]);

  const columns = [
    { key: 'productionDate', header: 'Date', sortable: true, render: (r) => fmtDate(r.productionDate) },
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => (<><div className="cell-main"><Link to={`/flocks/${r.flockId}`}>{r.flockCode}</Link></div><div className="cell-sub">{r.farmName} · {r.shedName}</div></>), csv: (r) => `${r.flockCode} (${r.farmName} / ${r.shedName})` },
    { key: 'gradeA', header: 'Grade A', align: 'right', render: (r) => fmtNum(r.gradeA) },
    { key: 'gradeB', header: 'Grade B', align: 'right', render: (r) => fmtNum(r.gradeB) },
    { key: 'gradeC', header: 'Grade C', align: 'right', render: (r) => fmtNum(r.gradeC) },
    { key: 'damagedEggs', header: 'Damaged', align: 'right', render: (r) => fmtNum(r.damagedEggs) },
    { key: 'totalEggs', header: 'Total', align: 'right', sortable: true, render: (r) => <strong>{fmtNum(r.totalEggs)}</strong> },
    { key: 'birdsOnDate', header: 'Birds', align: 'right', render: (r) => fmtNum(r.birdsOnDate) },
    { key: 'productionPct', header: 'Production %', align: 'right', sortable: true, accessor: (r) => Number(r.productionPct), render: (r) => (<><div>{fmtPct(r.productionPct, 2)}</div><div className="cell-sub">std {fmtPct(r.breedStandardPct, 0)}</div></>), csv: (r) => r.productionPct },
  ];
  const flockCols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => (<><div className="cell-main"><Link to={`/flocks/${r.id}`}>{r.flockCode}</Link></div><div className="cell-sub">{r.farmName} · {r.shedName}</div></>), csv: (r) => r.flockCode },
    { key: 'days', header: 'Days recorded', align: 'right', sortable: true },
    { key: 'eggs', header: 'Total eggs', align: 'right', sortable: true, render: (r) => fmtNum(r.eggs) },
    { key: 'pct', header: 'Avg production %', align: 'right', sortable: true, render: (r) => fmtPct(r.pct, 2) },
    { key: 'std', header: 'Breed standard', align: 'right', render: (r) => fmtPct(r.std, 0) },
    { key: 'gradeAPct', header: 'Grade A share', align: 'right', sortable: true, render: (r) => fmtPct(r.gradeAPct, 1) },
  ];

  const farmOpts = opts(lk.farms, 'id', (f) => f.farmName);
  const shedOpts = opts(lk.sheds.filter((s) => s.shedType === 'LAYER' && (!farmId || String(s.farmId) === String(farmId))), 'id', (s) => `${s.shedName} (${s.farmName})`);
  const flockOpts = opts(layerFlocks.filter((f) => (!farmId || String(f.farmId) === String(farmId)) && (!shedId || String(f.shedId) === String(shedId))), 'id', (f) => `${f.flockCode} · ${f.shedName}`);
  const reset = () => { setFarmId(''); setShedId(''); setFlockId(''); };

  return (
    <>
      <PageHeader
        title="Egg Production"
        subtitle="Daily egg counts by grade for layer flocks. Saving a record also updates the farm's egg stock."
        actions={<button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Record production</button>}
      />
      <div className="card" style={{ marginBottom: 18 }}>
        <FilterBar>
          <SelectFilter label="Farm" value={farmId} onChange={(v) => { setFarmId(v); setShedId(''); setFlockId(''); }} options={farmOpts} all="All farms" />
          <SelectFilter label="Shed" value={shedId} onChange={(v) => { setShedId(v); setFlockId(''); }} options={shedOpts} all="All layer sheds" />
          <SelectFilter label="Flock" value={flockId} onChange={setFlockId} options={flockOpts} all="All layer flocks" />
          <DateFilter label="From" value={from} onChange={setFrom} max={to || todayISO()} />
          <DateFilter label="To" value={to} onChange={setTo} min={from} max={todayISO()} />
          {(farmId || shedId || flockId) && <button className="btn btn-sm" onClick={reset}>Clear</button>}
        </FilterBar>
      </div>
      <div className="grid cols-4">
        <StatCard icon={Egg} label="Total eggs" value={fmtNum(totals.eggs)} note={`${rows.length} daily records`} tone="egg" loading={loading && !data} />
        <StatCard icon={Percent} label="Average production" value={totals.birds ? fmtPct((totals.eggs * 100) / totals.birds, 2) : '—'} note="Eggs ÷ bird-days" loading={loading && !data} />
        <StatCard icon={Award} label="Grade A share" value={totals.eggs ? fmtPct((totals.a * 100) / totals.eggs, 1) : '—'} loading={loading && !data} />
        <StatCard icon={ShieldAlert} label="Damaged" value={totals.eggs ? fmtPct((totals.d * 100) / totals.eggs, 2) : '—'} note={`${fmtNum(totals.d)} eggs`} tone="clay" loading={loading && !data} />
      </div>
      <div className="grid cols-21 mt">
        <ChartCard title="Production history" subtitle="Eggs per day (bars) and production % (line)">
          <Chart data={rows.length ? daily : []} loading={loading && !data} error={error} emptyTitle="No egg production in this period" emptyText="Record daily production or widen the date range." tall>
            <ComposedChart data={daily}>
              <CartesianGrid stroke="#e1eae4" vertical={false} />
              <XAxis dataKey="date" tickFormatter={fmtShortDate} tick={{ fontSize: 12 }} minTickGap={24} />
              <YAxis yAxisId="l" tick={{ fontSize: 12 }} />
              <YAxis yAxisId="r" orientation="right" domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
              <Tooltip content={<ChartTip labelFmt={fmtDate} />} />
              <Legend />
              <Bar yAxisId="l" dataKey="Eggs" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} />
              <Line yAxisId="r" type="monotone" dataKey="Production %" stroke={CHART_COLORS[0]} strokeWidth={2.5} dot={false} connectNulls />
            </ComposedChart>
          </Chart>
        </ChartCard>
        <ChartCard title="Grade distribution">
          <Chart data={grades} loading={loading && !data} error={error} emptyTitle="No grades to show" tall>
            <PieChart>
              <Pie data={grades} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
                {grades.map((g, i) => <Cell key={g.name} fill={[CHART_COLORS[0], CHART_COLORS[4], CHART_COLORS[1], CHART_COLORS[3]][['Grade A', 'Grade B', 'Grade C', 'Damaged'].indexOf(g.name)]} />)}
              </Pie>
              <Tooltip content={<ChartTip />} />
              <Legend />
            </PieChart>
          </Chart>
        </ChartCard>
      </div>
      <div className="mt">
        <Tabs tabs={[{ key: 'history', label: 'Daily records', count: rows.length }, { key: 'flocks', label: 'Flock-wise summary', count: byFlock.length }]} active={tab} onChange={setTab} />
        <div className="card">
          {tab === 'history' ? (
            <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="egg-production" pageSize={25}
              defaultSort={{ key: 'productionDate', dir: 'desc' }} emptyTitle="No egg production records found" emptyText="Adjust the filters or record today's production."
              actions={(r) => (
                <>
                  <button className="icon-btn" title="Edit" aria-label="Edit record" onClick={() => crud.openEdit(r)}><Pencil size={16} /></button>
                  <button className="icon-btn danger" title="Delete" aria-label="Delete record" onClick={() => crud.askDelete(r)}><Trash2 size={16} /></button>
                </>
              )}
            />
          ) : (
            <DataTable columns={flockCols} rows={byFlock} loading={loading} error={error} onRetry={reload} exportName="egg-production-by-flock" defaultSort={{ key: 'eggs', dir: 'desc' }} emptyTitle="No production in this period" />
          )}
        </div>
      </div>
      <CrudDialogs
        crud={crud} size="wide" fields={(mode, row) => eggFields(lk.flocks, mode, row)}
        notes={<div className="form-note">The total is calculated as Grade A + B + C + Damaged. Damaged eggs are not added to stock.</div>}
        deleteMessage={(r) => (<p>Delete the {fmtNum(r.totalEggs)}-egg record for <strong>{r.flockCode}</strong> on {fmtDate(r.productionDate)}? Its graded eggs are removed from stock; the backend refuses if that would make stock negative.</p>)}
      />
    </>
  );
}
