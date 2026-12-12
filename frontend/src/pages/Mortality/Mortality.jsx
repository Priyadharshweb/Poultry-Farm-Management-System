import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, HeartCrack, ListOrdered, Skull, Percent } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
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
import { mortalityApi } from '../../api';
import WeeklyMortalityAlerts from './WeeklyMortalityAlerts';
import { MORTALITY_REASONS, CHART_COLORS } from '../../utils/constants';
import { addDays, dateRange, fmtDate, fmtShortDate, fmtNum, fmtPct, groupBy, sum, titleCase, todayISO } from '../../utils/format';

const mortalityFields = (flocks, mode) => [
  {
    name: 'flockId', label: 'Flock', type: 'select', numeric: true, required: true, disabled: mode === 'edit', span: 2,
    options: flocks.filter((f) => mode === 'edit' || f.status === 'ACTIVE').map((f) => ({ value: f.id, label: `${f.flockCode} · ${f.farmName} / ${f.shedName}` })),
    hint: mode === 'edit' ? 'The flock of a record cannot be changed.' : 'Only ACTIVE flocks can be recorded against.',
  },
  { name: 'logDate', label: 'Date', type: 'date', required: true, maxToday: true, default: todayISO(), hint: 'One record per flock per day.' },
  {
    name: 'deadBirds', label: 'Dead birds', type: 'number', integer: true, min: 1, max: 10000000, required: true,
    hint: (v) => { const f = flocks.find((x) => String(x.id) === String(v.flockId)); return f ? `${fmtNum(f.currentCount)} live birds in this flock` : ''; },
  },
  { name: 'reason', label: 'Reason', type: 'select', options: MORTALITY_REASONS, default: 'UNKNOWN' },
  { name: 'remarks', label: 'Remarks', maxLength: 250, span: 2 },
];

export default function Mortality() {
  const [sp] = useSearchParams();
  const [flockId, setFlockId] = useState(sp.get('flockId') || '');
  const [from, setFrom] = useState(addDays(todayISO(), -29));
  const [to, setTo] = useState(todayISO());
  const [tab, setTab] = useState('records');
  const { data, loading, error, reload } = useApi(() => mortalityApi.list({ flockId, from, to }), [flockId, from, to]);
  const lk = useLookups(['flocks']);
  const crud = useCrud({ api: mortalityApi, entity: 'Mortality record', reload, nameOf: (r) => `${r.flockCode} · ${fmtDate(r.logDate)} · ${r.deadBirds} birds` });
  const rows = data || [];
  const flockById = useMemo(() => Object.fromEntries(lk.flocks.map((f) => [f.id, f])), [lk.flocks]);

  const daily = useMemo(() => {
    const by = groupBy(rows, (r) => r.logDate);
    const days = from && to && from <= to && dateRange(from, to).length <= 366 ? dateRange(from, to) : [...by.keys()].sort();
    return days.map((d) => ({ date: d, Dead: sum(by.get(d) || [], (r) => r.deadBirds) }));
  }, [rows, from, to]);
  const reasons = useMemo(() => [...groupBy(rows, (r) => r.reason || 'UNKNOWN')].map(([k, rs]) => ({ name: titleCase(k), value: sum(rs, (r) => r.deadBirds) })).sort((a, b) => b.value - a.value), [rows]);
  const byFlock = useMemo(() => [...groupBy(rows, (r) => r.flockId)].map(([id, rs]) => {
    const f = flockById[id];
    const dead = sum(rs, (r) => r.deadBirds);
    const top = [...groupBy(rs, (r) => r.reason || 'UNKNOWN')].map(([k, x]) => [k, sum(x, (r) => r.deadBirds)]).sort((a, b) => b[1] - a[1])[0];
    return {
      id, flockCode: rs[0].flockCode, shedName: rs[0].shedName, records: rs.length, dead,
      initial: f?.initialCount ?? null, pct: f ? (dead * 100) / f.initialCount : null,
      topReason: top ? titleCase(top[0]) : '—', last: rs.map((r) => r.logDate).sort().pop(),
    };
  }), [rows, flockById]);

  const total = sum(rows, (r) => r.deadBirds);
  const worst = [...byFlock].sort((a, b) => b.dead - a.dead)[0];

  const columns = [
    { key: 'logDate', header: 'Date', sortable: true, render: (r) => fmtDate(r.logDate) },
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => (<><div className="cell-main"><Link to={`/flocks/${r.flockId}`}>{r.flockCode}</Link></div><div className="cell-sub">{r.shedName}</div></>), csv: (r) => `${r.flockCode} (${r.shedName})` },
    { key: 'deadBirds', header: 'Dead birds', align: 'right', sortable: true, render: (r) => fmtNum(r.deadBirds) },
    { key: 'reason', header: 'Reason', sortable: true, render: (r) => titleCase(r.reason) },
    { key: 'remarks', header: 'Remarks' },
  ];
  const summaryCols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => (<><div className="cell-main"><Link to={`/flocks/${r.id}`}>{r.flockCode}</Link></div><div className="cell-sub">{r.shedName}</div></>), csv: (r) => r.flockCode },
    { key: 'records', header: 'Records', align: 'right', sortable: true },
    { key: 'dead', header: 'Dead birds', align: 'right', sortable: true, render: (r) => fmtNum(r.dead) },
    { key: 'initial', header: 'Initial birds', align: 'right', render: (r) => fmtNum(r.initial) },
    { key: 'pct', header: 'Mortality % of initial', align: 'right', sortable: true, render: (r) => fmtPct(r.pct, 2) },
    { key: 'topReason', header: 'Top reason' },
    { key: 'last', header: 'Last record', sortable: true, render: (r) => fmtDate(r.last) },
  ];
  const flockOpts = opts(lk.flocks, 'id', (f) => `${f.flockCode} · ${f.shedName}`);

  return (
    <>
      <PageHeader
        title="Mortality Tracking"
        subtitle="Daily deaths per flock. Recording a death reduces the flock's live bird count automatically."
        actions={<button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Record mortality</button>}
      />
      <div className="card" style={{ marginBottom: 18 }}>
        <FilterBar>
          <SelectFilter label="Flock" value={flockId} onChange={setFlockId} options={flockOpts} all="All flocks" />
          <DateFilter label="From" value={from} onChange={setFrom} max={to || todayISO()} />
          <DateFilter label="To" value={to} onChange={setTo} min={from} max={todayISO()} />
          <button className="btn btn-sm" onClick={() => { setFlockId(''); setFrom(''); setTo(''); }}>Show all dates</button>
        </FilterBar>
      </div>
      <div className="grid cols-4">
        <StatCard icon={Skull} label="Dead birds" value={fmtNum(total)} tone="clay" loading={loading && !data} />
        <StatCard icon={ListOrdered} label="Records" value={fmtNum(rows.length)} loading={loading && !data} />
        <StatCard icon={HeartCrack} label="Most affected flock" value={worst ? worst.flockCode : '—'} note={worst ? `${fmtNum(worst.dead)} birds` : 'No records in range'} tone="egg" loading={loading && !data} />
        <StatCard icon={Percent} label="Average per day" value={daily.length ? fmtNum(total / daily.length, 1) : '—'} note={`${daily.length} days in view`} tone="sky" loading={loading && !data} />
      </div>
      <div className="grid cols-21 mt">
        <ChartCard title="Mortality trend" subtitle="Dead birds per day">
          <Chart data={rows.length ? daily : []} loading={loading && !data} error={error} emptyTitle="No mortality in this period" emptyText="Nothing has been recorded for the selected filters.">
            <BarChart data={daily}>
              <CartesianGrid stroke="#e1eae4" vertical={false} />
              <XAxis dataKey="date" tickFormatter={fmtShortDate} tick={{ fontSize: 12 }} minTickGap={24} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip content={<ChartTip labelFmt={fmtDate} />} />
              <Bar dataKey="Dead" fill={CHART_COLORS[3]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </Chart>
        </ChartCard>
        <ChartCard title="By reason">
          <Chart data={reasons} loading={loading && !data} error={error} emptyTitle="No data">
            <PieChart>
              <Pie data={reasons} dataKey="value" nameKey="name" innerRadius={52} outerRadius={88} paddingAngle={2}>
                {reasons.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip content={<ChartTip />} />
              <Legend />
            </PieChart>
          </Chart>
        </ChartCard>
      </div>
      <WeeklyMortalityAlerts />
      <div className="mt">
        <Tabs tabs={[{ key: 'records', label: 'Records', count: rows.length }, { key: 'summary', label: 'Flock-wise summary', count: byFlock.length }]} active={tab} onChange={setTab} />
        <div className="card">
          {tab === 'records' ? (
            <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="mortality" pageSize={25}
              defaultSort={{ key: 'logDate', dir: 'desc' }} emptyTitle="No mortality records found" emptyText="Adjust the filters or record a new entry."
              actions={(r) => (
                <>
                  <button className="icon-btn" title="Edit" aria-label="Edit record" onClick={() => crud.openEdit(r)}><Pencil size={16} /></button>
                  <button className="icon-btn danger" title="Delete" aria-label="Delete record" onClick={() => crud.askDelete(r)}><Trash2 size={16} /></button>
                </>
              )}
            />
          ) : (
            <DataTable columns={summaryCols} rows={byFlock} loading={loading} error={error} onRetry={reload} exportName="mortality-by-flock" defaultSort={{ key: 'dead', dir: 'desc' }}
              emptyTitle="No mortality in this period" />
          )}
        </div>
      </div>
      <CrudDialogs
        crud={crud} fields={(mode) => mortalityFields(lk.flocks, mode)}
        deleteMessage={(r) => (<p>Delete the record of <strong>{r.deadBirds}</strong> dead birds for <strong>{r.flockCode}</strong> on {fmtDate(r.logDate)}? The birds will be added back to the flock's live count.</p>)}
      />
    </>
  );
}
