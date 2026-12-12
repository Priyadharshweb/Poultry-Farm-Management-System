import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye, BadgeIndianRupee, Bird, Receipt, Hourglass } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import Tabs from '../../components/Tabs';
import Modal from '../../components/Modal';
import DetailList from '../../components/DetailList';
import CrudDialogs from '../../components/CrudDialogs';
import { FilterBar, SearchFilter, SelectFilter, DateFilter, matches } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { birdSalesApi } from '../../api';
import { PAYMENT_STATUS } from '../../utils/constants';
import { fmtDate, fmtNum, fmtINR, groupBy, sum, todayISO } from '../../utils/format';

const saleFields = (flocks, mode, row) => {
  const flockById = Object.fromEntries(flocks.map((f) => [String(f.id), f]));
  const available = (v) => {
    const f = flockById[String(v.flockId)];
    if (!f) return null;
    return mode === 'edit' ? f.currentCount + (row?.quantity || 0) : f.currentCount;
  };
  return [
    {
      name: 'flockId', label: 'Flock', type: 'select', numeric: true, required: true, disabled: mode === 'edit', span: 2,
      options: flocks.filter((f) => mode === 'edit' || f.status === 'ACTIVE').map((f) => ({ value: f.id, label: `${f.flockCode} · ${f.farmName} / ${f.shedName} (${fmtNum(f.currentCount)} birds)` })),
      hint: mode === 'edit' ? 'The flock of a sale cannot be changed. Delete and re-create it instead.' : 'Only ACTIVE flocks can be sold from.',
    },
    { name: 'customerName', label: 'Customer name', required: true, maxLength: 120 },
    { name: 'customerPhone', label: 'Customer phone', type: 'tel' },
    { name: 'customerAddress', label: 'Customer address', maxLength: 250, span: 2 },
    { name: 'invoiceNo', label: 'Invoice number', maxLength: 30, hint: mode === 'edit' ? 'Leave unchanged to keep the current number.' : 'Optional. Generated as BS-yyyy-nnnnn when left empty.' },
    { name: 'saleDate', label: 'Sale date', type: 'date', required: true, maxToday: true, default: todayISO() },
    {
      name: 'quantity', label: 'Birds sold', type: 'number', integer: true, min: 1, max: 10000000, required: true,
      hint: (v) => (available(v) != null ? `${fmtNum(available(v))} birds available` : ''),
      validate: (val, v) => (available(v) != null && Number(val) > available(v) ? `Only ${fmtNum(available(v))} birds are available` : ''),
    },
    { name: 'avgWeightKg', label: 'Average weight (kg)', type: 'number', min: 0.001, max: 999.999, decimals: 3 },
    {
      name: 'unitPrice', label: 'Price per bird (₹)', type: 'number', min: 0, max: 99999999.99, decimals: 2, required: true,
      hint: (v) => (v.quantity && v.unitPrice !== '' ? `Total: ${fmtINR(Number(v.quantity) * Number(v.unitPrice))}` : ''),
    },
    { name: 'paymentStatus', label: 'Payment status', type: 'select', options: PAYMENT_STATUS, default: 'PENDING' },
  ];
};

export default function BirdSales() {
  const [sp] = useSearchParams();
  const [flockId, setFlockId] = useState(sp.get('flockId') || '');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [pay, setPay] = useState('');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('sales');
  const [view, setView] = useState(null);
  const { data, loading, error, reload } = useApi(() => birdSalesApi.list({ flockId, from, to }), [flockId, from, to]);
  const lk = useLookups(['flocks']);
  const crud = useCrud({ api: birdSalesApi, entity: 'Bird sale', reload, nameOf: (r) => `${r.invoiceNo} · ${r.customerName}` });

  const rows = useMemo(() => (data || []).filter((s) => matches(q, s.invoiceNo, s.customerName, s.customerPhone, s.flockCode) && (!pay || s.paymentStatus === pay)), [data, q, pay]);
  const byFlock = useMemo(() => [...groupBy(rows, (r) => r.flockId)].map(([id, rs]) => ({
    id, flockCode: rs[0].flockCode, shedName: rs[0].shedName, sales: rs.length, birds: sum(rs, (r) => r.quantity), amount: sum(rs, (r) => r.totalAmount),
    avg: sum(rs, (r) => r.totalAmount) / Math.max(1, sum(rs, (r) => r.quantity)), pending: sum(rs.filter((r) => r.paymentStatus !== 'PAID'), (r) => r.totalAmount),
  })), [rows]);
  const amount = sum(rows, (r) => r.totalAmount);
  const birds = sum(rows, (r) => r.quantity);
  const outstanding = sum(rows.filter((r) => r.paymentStatus !== 'PAID'), (r) => r.totalAmount);

  const columns = [
    { key: 'saleDate', header: 'Date', sortable: true, render: (s) => fmtDate(s.saleDate) },
    { key: 'invoiceNo', header: 'Invoice', sortable: true, render: (s) => <span className="cell-main">{s.invoiceNo}</span> },
    { key: 'customerName', header: 'Customer', sortable: true, render: (s) => (<><div>{s.customerName}</div><div className="cell-sub">{s.customerPhone}</div></>), csv: (s) => s.customerName },
    { key: 'flockCode', header: 'Flock', sortable: true, render: (s) => (<><div><Link to={`/flocks/${s.flockId}`}>{s.flockCode}</Link></div><div className="cell-sub">{s.shedName}</div></>), csv: (s) => s.flockCode },
    { key: 'quantity', header: 'Birds', align: 'right', sortable: true, render: (s) => fmtNum(s.quantity) },
    { key: 'unitPrice', header: 'Price / bird', align: 'right', render: (s) => fmtINR(s.unitPrice) },
    { key: 'totalAmount', header: 'Total', align: 'right', sortable: true, render: (s) => <strong>{fmtINR(s.totalAmount)}</strong> },
    { key: 'paymentStatus', header: 'Payment', sortable: true, render: (s) => <Badge value={s.paymentStatus} /> },
  ];
  const flockCols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => (<><div className="cell-main"><Link to={`/flocks/${r.id}`}>{r.flockCode}</Link></div><div className="cell-sub">{r.shedName}</div></>), csv: (r) => r.flockCode },
    { key: 'sales', header: 'Sales', align: 'right', sortable: true },
    { key: 'birds', header: 'Birds sold', align: 'right', sortable: true, render: (r) => fmtNum(r.birds) },
    { key: 'amount', header: 'Amount', align: 'right', sortable: true, render: (r) => fmtINR(r.amount) },
    { key: 'avg', header: 'Avg price / bird', align: 'right', render: (r) => fmtINR(r.avg) },
    { key: 'pending', header: 'Outstanding', align: 'right', sortable: true, render: (r) => fmtINR(r.pending) },
  ];

  return (
    <>
      <PageHeader
        title="Bird Sales"
        subtitle="Birds sold from each flock. Recording a sale reduces the flock's live bird count automatically."
        actions={<button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Record sale</button>}
      />
      <div className="grid cols-4">
        <StatCard icon={BadgeIndianRupee} label="Sales value" value={fmtINR(amount, 0)} tone="egg" loading={loading && !data} />
        <StatCard icon={Bird} label="Birds sold" value={fmtNum(birds)} loading={loading && !data} />
        <StatCard icon={Receipt} label="Invoices" value={fmtNum(rows.length)} note={birds ? `${fmtINR(amount / birds, 2)} avg per bird` : undefined} tone="sky" loading={loading && !data} />
        <StatCard icon={Hourglass} label="Not fully paid" value={fmtINR(outstanding, 0)} note="Pending + partial invoices (invoice totals)" tone="clay" loading={loading && !data} />
      </div>
      <div className="mt">
        <Tabs tabs={[{ key: 'sales', label: 'Sales history', count: rows.length }, { key: 'flocks', label: 'Flock-wise summary', count: byFlock.length }]} active={tab} onChange={setTab} />
        <div className="card">
          <FilterBar>
            <SearchFilter value={q} onChange={setQ} placeholder="Invoice, customer, phone, flock…" />
            <SelectFilter label="Flock" value={flockId} onChange={setFlockId} options={opts(lk.flocks, 'id', (f) => `${f.flockCode} · ${f.shedName}`)} all="All flocks" />
            <SelectFilter label="Payment" value={pay} onChange={setPay} options={PAYMENT_STATUS} />
            <DateFilter label="From" value={from} onChange={setFrom} max={to || todayISO()} />
            <DateFilter label="To" value={to} onChange={setTo} min={from} max={todayISO()} />
          </FilterBar>
          {tab === 'sales' ? (
            <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="bird-sales" pageSize={25}
              defaultSort={{ key: 'saleDate', dir: 'desc' }} onRowClick={setView}
              emptyTitle={data?.length ? 'No sales match your filters' : 'No bird sales recorded'} emptyText="Record a sale to see it here."
              actions={(s) => (
                <>
                  <button className="icon-btn" title="View" aria-label="View sale" onClick={() => setView(s)}><Eye size={16} /></button>
                  <button className="icon-btn" title="Edit" aria-label="Edit sale" onClick={() => crud.openEdit(s)}><Pencil size={16} /></button>
                  <button className="icon-btn danger" title="Delete" aria-label="Delete sale" onClick={() => crud.askDelete(s)}><Trash2 size={16} /></button>
                </>
              )}
            />
          ) : (
            <DataTable columns={flockCols} rows={byFlock} loading={loading} error={error} onRetry={reload} exportName="bird-sales-by-flock" defaultSort={{ key: 'amount', dir: 'desc' }} emptyTitle="No sales to summarise" />
          )}
        </div>
      </div>
      {view && (
        <Modal title={`Invoice ${view.invoiceNo}`} onClose={() => setView(null)} footer={<button className="btn" onClick={() => setView(null)}>Close</button>}>
          <DetailList columns={2} items={[
            { label: 'Sale date', value: fmtDate(view.saleDate) },
            { label: 'Payment status', value: <Badge value={view.paymentStatus} /> },
            { label: 'Customer', value: view.customerName },
            { label: 'Phone', value: view.customerPhone },
            { label: 'Address', value: view.customerAddress },
            { label: 'Flock', value: <Link to={`/flocks/${view.flockId}`}>{view.flockCode} · {view.shedName}</Link> },
            { label: 'Birds sold', value: fmtNum(view.quantity) },
            { label: 'Average weight', value: view.avgWeightKg != null ? `${fmtNum(view.avgWeightKg, 3)} kg` : null },
            { label: 'Price per bird', value: fmtINR(view.unitPrice) },
            { label: 'Total amount', value: <strong>{fmtINR(view.totalAmount)}</strong> },
          ]} />
        </Modal>
      )}
      <CrudDialogs
        crud={crud} size="wide" fields={(mode, row) => saleFields(lk.flocks, mode, row)}
        deleteMessage={(s) => (<p>Delete invoice <strong>{s.invoiceNo}</strong> ({fmtNum(s.quantity)} birds)? The birds will be added back to flock {s.flockCode}.</p>)}
      />
    </>
  );
}
