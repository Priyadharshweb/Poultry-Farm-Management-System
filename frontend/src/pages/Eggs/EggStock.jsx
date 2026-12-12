import { useMemo, useState } from 'react';
import { Boxes, Egg, Coins } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatCard from '../../components/StatCard';
import { ChartCard, Chart, ChartTip } from '../../components/Charts';
import { Banner } from '../../components/States';
import { FilterBar, SelectFilter } from '../../components/Filters';
import { useApi, useMulti } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { eggStockApi, eggGradesApi } from '../../api';
import { CHART_COLORS } from '../../utils/constants';
import { fmtNum, fmtINR, groupBy, sum } from '../../utils/format';

export default function EggStock() {
  const [farmId, setFarmId] = useState('');
  const lk = useLookups(['farms']);
  const { data, loading, error, reload } = useApi(() => eggStockApi.list({ farmId }), [farmId]);
  const grades = useApi(() => eggGradesApi.list(), []);
  const rows = data || [];
  const price = useMemo(() => Object.fromEntries((grades.data || []).map((g) => [g.gradeCode, Number(g.pricePerEgg)])), [grades.data]);
  const priceKnown = !grades.error && !grades.loading;

  const gradeCodes = useMemo(() => [...new Set(rows.map((r) => r.gradeCode))].sort(), [rows]);
  const byGrade = useMemo(() => gradeCodes.map((g) => ({ code: g, qty: sum(rows.filter((r) => r.gradeCode === g), (r) => r.quantity) })), [rows, gradeCodes]);
  const byFarm = useMemo(() => [...groupBy(rows, (r) => r.farmId)].map(([id, rs]) => {
    const row = { id, farmName: rs[0].farmName, total: sum(rs, (r) => r.quantity), value: priceKnown ? sum(rs, (r) => r.quantity * (price[r.gradeCode] || 0)) : null };
    rs.forEach((r) => (row[r.gradeCode] = r.quantity));
    return row;
  }), [rows, price, priceKnown]);
  const total = sum(rows, (r) => r.quantity);
  const value = priceKnown ? sum(rows, (r) => r.quantity * (price[r.gradeCode] || 0)) : null;

  const columns = [
    { key: 'farmName', header: 'Farm', sortable: true, render: (r) => <span className="cell-main">{r.farmName}</span> },
    ...gradeCodes.map((g) => ({ key: g, header: `Grade ${g}`, align: 'right', sortable: true, accessor: (r) => r[g] ?? 0, render: (r) => fmtNum(r[g] ?? 0) })),
    { key: 'total', header: 'Total eggs', align: 'right', sortable: true, render: (r) => <strong>{fmtNum(r.total)}</strong> },
    { key: 'value', header: 'Est. value', align: 'right', sortable: true, render: (r) => fmtINR(r.value) },
  ];

  return (
    <>
      <PageHeader title="Egg Stock" subtitle="Sellable eggs on hand, by farm and grade. Stock rises automatically when egg production is recorded." />
      <Banner icon={Boxes} title="Read-only view.">
        The backend exposes current stock only. Stock history and egg sales are not available from the API yet, so this page shows the live balance.
      </Banner>
      <div className="card" style={{ marginBottom: 18 }}>
        <FilterBar>
          <SelectFilter label="Farm" value={farmId} onChange={setFarmId} options={opts(lk.farms, 'id', (f) => f.farmName)} all="All farms" />
        </FilterBar>
      </div>
      <div className="grid cols-4">
        <StatCard icon={Egg} label="Total eggs in stock" value={fmtNum(total)} tone="egg" loading={loading && !data} />
        {byGrade.slice(0, 2).map((g, i) => (
          <StatCard key={g.code} icon={Boxes} label={`Grade ${g.code}`} value={fmtNum(g.qty)} note={priceKnown && price[g.code] != null ? `${fmtINR(price[g.code])} per egg` : undefined} loading={loading && !data} tone={i ? 'sky' : ''} />
        ))}
        <StatCard icon={Coins} label="Estimated value" value={value === null ? '—' : fmtINR(value, 0)} note="At current grade prices" loading={(loading && !data) || grades.loading} />
      </div>
      <div className="grid cols-21 mt">
        <ChartCard title="Stock by farm" subtitle="Eggs on hand per grade">
          <Chart data={byFarm} loading={loading && !data} error={error} emptyTitle="No egg stock yet" emptyText="Stock rows appear once egg production has been recorded.">
            <BarChart data={byFarm}>
              <CartesianGrid stroke="#e1eae4" vertical={false} />
              <XAxis dataKey="farmName" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip content={<ChartTip />} />
              <Legend />
              {gradeCodes.map((g, i) => <Bar key={g} dataKey={g} name={`Grade ${g}`} stackId="s" fill={CHART_COLORS[i]} />)}
            </BarChart>
          </Chart>
        </ChartCard>
        <div className="card">
          <div className="card-head"><h3>Grade prices</h3></div>
          <div className="card-body">
            {grades.error ? <p className="muted">{grades.error.message}</p> : (grades.data || []).map((g) => (
              <div className="kv" key={g.id}>
                <span>{g.gradeCode} {g.description ? `· ${g.description}` : ''}</span>
                <span>{g.sellable ? fmtINR(g.pricePerEgg) : 'Not sellable'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Stock summary</h3></div>
        <div className="card-body flush mt">
          <DataTable columns={columns} rows={byFarm} loading={loading && !data} error={error} onRetry={reload} exportName="egg-stock"
            emptyTitle="No egg stock found" emptyText="There are no stock rows for the selected farm." />
        </div>
      </div>
    </>
  );
}
