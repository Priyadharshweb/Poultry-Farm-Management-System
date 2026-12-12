import { useMemo, useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import DataTable from '../../components/DataTable';
import StatCard from '../../components/StatCard';
import { ChartCard, Chart, ChartTip } from '../../components/Charts';
import { FilterBar, SelectFilter, DateFilter } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { feedIssuesApi } from '../../api';
import { Wheat, Coins, CalendarRange } from 'lucide-react';
import { addDays, dateRange, fmtDate, fmtShortDate, fmtKg, fmtINR, fmtNum, groupBy, sum, todayISO } from '../../utils/format';
import { CHART_COLORS } from '../../utils/constants';

export default function ConsumptionHistory() {
  const [flockId, setFlockId] = useState('');
  const [from, setFrom] = useState(addDays(todayISO(), -29));
  const [to, setTo] = useState(todayISO());
  const { data, loading, error, reload } = useApi(() => feedIssuesApi.list({ flockId, from, to }), [flockId, from, to]);
  const lk = useLookups(['flocks']);
  const rows = data || [];

  const daily = useMemo(() => {
    if (!from || !to || from > to) return [];
    const by = groupBy(rows, (r) => r.issueDate);
    return dateRange(from, to).map((d) => ({ date: d, kg: sum(by.get(d) || [], (r) => r.quantityKg), cost: sum(by.get(d) || [], (r) => r.totalCost) }));
  }, [rows, from, to]);
  const byType = useMemo(() => [...groupBy(rows, (r) => r.feedName)].map(([name, rs]) => ({ name, kg: sum(rs, (r) => r.quantityKg) })).sort((a, b) => b.kg - a.kg), [rows]);
  const byFlock = useMemo(() => [...groupBy(rows, (r) => r.flockCode)].map(([flockCode, rs]) => ({
    id: flockCode, flockCode, shedName: rs[0].shedName, days: new Set(rs.map((r) => r.issueDate)).size,
    kg: sum(rs, (r) => r.quantityKg), cost: sum(rs, (r) => r.totalCost),
  })), [rows]);
  const totalKg = sum(rows, (r) => r.quantityKg);
  const days = from && to && from <= to ? dateRange(from, to).length : 0;

  const cols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => (<><div className="cell-main">{r.flockCode}</div><div className="cell-sub">{r.shedName}</div></>), csv: (r) => r.flockCode },
    { key: 'days', header: 'Days fed', align: 'right', sortable: true },
    { key: 'kg', header: 'Feed (kg)', align: 'right', sortable: true, render: (r) => fmtNum(r.kg, 1) },
    { key: 'cost', header: 'Cost', align: 'right', sortable: true, render: (r) => fmtINR(r.cost) },
  ];

  return (
    <div className="stack">
      <div className="card">
        <FilterBar>
          <SelectFilter label="Flock" value={flockId} onChange={setFlockId} options={opts(lk.flocks, 'id', (f) => `${f.flockCode} · ${f.shedName}`)} all="All flocks" />
          <DateFilter label="From" value={from} onChange={setFrom} max={to || todayISO()} />
          <DateFilter label="To" value={to} onChange={setTo} min={from} max={todayISO()} />
        </FilterBar>
      </div>
      <div className="grid cols-3">
        <StatCard icon={Wheat} label="Feed issued" value={fmtKg(totalKg, 1)} loading={loading && !data} />
        <StatCard icon={Coins} label="Feed cost" value={fmtINR(sum(rows, (r) => r.totalCost))} tone="egg" loading={loading && !data} />
        <StatCard icon={CalendarRange} label="Average per day" value={days ? fmtKg(totalKg / days, 1) : '—'} note={`${days} days selected`} tone="sky" loading={loading && !data} />
      </div>
      <div className="grid cols-21">
        <ChartCard title="Daily feed consumption" subtitle="Kilograms issued per day">
          <Chart data={rows.length ? daily : []} loading={loading && !data} error={error} emptyTitle="No feed issued in this period" emptyText="Adjust the dates or record feed issues.">
            <LineChart data={daily}>
              <CartesianGrid stroke="#e1eae4" vertical={false} />
              <XAxis dataKey="date" tickFormatter={fmtShortDate} tick={{ fontSize: 12 }} minTickGap={24} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip content={<ChartTip unit=" kg" labelFmt={fmtDate} />} />
              <Line type="monotone" dataKey="kg" name="Feed" stroke={CHART_COLORS[0]} strokeWidth={2.5} dot={daily.length < 20} />
            </LineChart>
          </Chart>
        </ChartCard>
        <ChartCard title="By feed type" subtitle="Total kg in period">
          <Chart data={byType} loading={loading && !data} error={error} emptyTitle="Nothing to show">
            <BarChart data={byType} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid stroke="#e1eae4" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
              <Tooltip content={<ChartTip unit=" kg" />} />
              <Bar dataKey="kg" name="Feed" fill={CHART_COLORS[1]} radius={[0, 4, 4, 0]} />
            </BarChart>
          </Chart>
        </ChartCard>
      </div>
      <div className="card">
        <div className="card-head"><h3>Flock-wise consumption</h3></div>
        <div className="card-body flush mt">
          <DataTable columns={cols} rows={byFlock} loading={loading && !data} error={error} onRetry={reload} exportName="feed-consumption-by-flock" defaultSort={{ key: 'kg', dir: 'desc' }}
            emptyTitle="No consumption in this period" />
        </div>
      </div>
    </div>
  );
}
