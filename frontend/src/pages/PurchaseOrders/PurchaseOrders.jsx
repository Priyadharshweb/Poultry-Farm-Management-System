import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Eye, CheckCircle2, Ban, ClipboardList, Hourglass, PackageCheck, Coins } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import Modal, { ConfirmDialog } from '../../components/Modal';
import DetailList from '../../components/DetailList';
import Progress from '../../components/Progress';
import CrudDialogs from '../../components/CrudDialogs';
import { Banner } from '../../components/States';
import { FilterBar, SearchFilter, SelectFilter, DateFilter, matches } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { useToast } from '../../hooks/useToast';
import { purchaseOrdersApi } from '../../api';
import { PO_ALL_STATUS, PO_EDITABLE, PO_DELETABLE } from '../../utils/constants';
import { fmtDate, fmtKg, fmtINR, fmtNum, sum, todayISO } from '../../utils/format';

const poFields = (suppliers, farms, feedTypes, mode) => [
  { name: 'poNumber', label: 'PO number', maxLength: 30, hint: mode === 'edit' ? 'Leave unchanged to keep the current number.' : 'Optional. Generated as PO-yyyy-nnnnn when left empty.' },
  {
    name: 'status', label: 'Status', type: 'select', default: 'CREATED',
    options: mode === 'edit'
      ? [{ value: 'CREATED', label: 'Created' }, { value: 'APPROVED', label: 'Approved' }, { value: 'CANCELLED', label: 'Cancelled' }]
      : [{ value: 'CREATED', label: 'Created' }, { value: 'APPROVED', label: 'Approved' }],
    hint: 'Receipt, invoice and payment statuses are set by later workflow steps, not here.',
  },
  { name: 'supplierId', label: 'Supplier', type: 'select', numeric: true, required: true, options: opts(suppliers.filter((s) => s.status === 'ACTIVE'), 'id', (s) => `${s.supplierName} (${s.supplierCode})`) },
  { name: 'farmId', label: 'Deliver to farm', type: 'select', numeric: true, required: true, options: opts(farms, 'id', (f) => f.farmName) },
  {
    name: 'feedTypeId', label: 'Feed type', type: 'select', numeric: true, required: true, span: 2,
    options: opts(feedTypes.filter((t) => t.status === 'ACTIVE'), 'id', (t) => `${t.feedName} · ${t.birdType.toLowerCase()} ${t.stage.toLowerCase().replace('_', '-')}`),
  },
  { name: 'quantityKg', label: 'Quantity (kg)', type: 'number', min: 0.01, max: 9999999999.99, decimals: 2, required: true },
  {
    name: 'unitPrice', label: 'Unit price (₹ per kg)', type: 'number', min: 0, max: 99999999.99, decimals: 2, required: true,
    hint: (v) => {
      const t = feedTypes.find((x) => String(x.id) === String(v.feedTypeId));
      const total = v.quantityKg && v.unitPrice !== '' ? `Order total: ${fmtINR(Number(v.quantityKg) * Number(v.unitPrice))}` : '';
      return [t ? `Catalogue price ${fmtINR(t.defaultCostPerKg)}/kg` : '', total].filter(Boolean).join(' · ');
    },
  },
  { name: 'poDate', label: 'PO date', type: 'date', required: true, default: todayISO() },
  {
    name: 'expectedDate', label: 'Expected delivery', type: 'date',
    validate: (val, v) => (v.poDate && val < v.poDate ? 'Expected date cannot be before the PO date' : ''),
  },
];

const toRequest = (p, status) => ({
  poNumber: p.poNumber, supplierId: p.supplierId, farmId: p.farmId, feedTypeId: p.feedTypeId,
  quantityKg: p.quantityKg, unitPrice: p.unitPrice, poDate: p.poDate, expectedDate: p.expectedDate, status,
});

export default function PurchaseOrders() {
  const toast = useToast();
  const [supplierId, setSupplierId] = useState('');
  const [farmId, setFarmId] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [q, setQ] = useState('');
  const [view, setView] = useState(null);
  const [action, setAction] = useState(null); // { po, kind: 'approve'|'cancel' }
  const { data, loading, error, reload } = useApi(() => purchaseOrdersApi.list({ supplierId, farmId, status, from, to }), [supplierId, farmId, status, from, to]);
  const lk = useLookups(['suppliers', 'farms', 'feedTypes']);
  const crud = useCrud({ api: purchaseOrdersApi, entity: 'Purchase order', reload, nameOf: (r) => `${r.poNumber} (${r.supplierName})` });

  const rows = useMemo(() => (data || []).filter((p) => matches(q, p.poNumber, p.supplierName, p.farmName, p.feedName)), [data, q]);
  const open = rows.filter((p) => ['CREATED', 'APPROVED', 'PARTIALLY_RECEIVED'].includes(p.status));
  const runAction = async () => {
    const { po, kind } = action;
    try {
      await purchaseOrdersApi.update(po.id, toRequest(po, kind === 'approve' ? 'APPROVED' : 'CANCELLED'));
      toast.success(`${po.poNumber} ${kind === 'approve' ? 'approved' : 'cancelled'}`);
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const columns = [
    { key: 'poNumber', header: 'PO number', sortable: true, render: (p) => (<><div className="cell-main">{p.poNumber}</div><div className="cell-sub">{fmtDate(p.poDate)}</div></>), csv: (p) => p.poNumber },
    { key: 'supplierName', header: 'Supplier', sortable: true },
    { key: 'farmName', header: 'Deliver to', sortable: true },
    { key: 'feedName', header: 'Feed', sortable: true },
    { key: 'quantityKg', header: 'Quantity', align: 'right', sortable: true, render: (p) => fmtKg(p.quantityKg, 0) },
    { key: 'totalAmount', header: 'Amount', align: 'right', sortable: true, render: (p) => <strong>{fmtINR(p.totalAmount)}</strong> },
    { key: 'expectedDate', header: 'Expected', sortable: true, render: (p) => fmtDate(p.expectedDate) },
    { key: 'status', header: 'Status', sortable: true, render: (p) => <Badge value={p.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Feed Purchase Orders"
        subtitle="Orders placed with feed suppliers."
        actions={<button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Create purchase order</button>}
      />
      <div className="grid cols-4">
        <StatCard icon={ClipboardList} label="Orders" value={fmtNum(rows.length)} loading={loading && !data} />
        <StatCard icon={Hourglass} label="Open orders" value={fmtNum(open.length)} note="Created, approved or part-received" tone="egg" loading={loading && !data} />
        <StatCard icon={Coins} label="Order value" value={fmtINR(sum(rows.filter((p) => p.status !== 'CANCELLED'), (p) => p.totalAmount), 0)} note="Excluding cancelled" tone="sky" loading={loading && !data} />
        <StatCard icon={PackageCheck} label="Feed ordered" value={fmtKg(sum(rows.filter((p) => p.status !== 'CANCELLED'), (p) => p.quantityKg), 0)} loading={loading && !data} />
      </div>
      <div className="card mt">
        <FilterBar>
          <SearchFilter value={q} onChange={setQ} placeholder="PO number, supplier, farm, feed…" />
          <SelectFilter label="Supplier" value={supplierId} onChange={setSupplierId} options={opts(lk.suppliers, 'id', (s) => s.supplierName)} all="All suppliers" />
          <SelectFilter label="Farm" value={farmId} onChange={setFarmId} options={opts(lk.farms, 'id', (f) => f.farmName)} all="All farms" />
          <SelectFilter label="Status" value={status} onChange={setStatus} options={PO_ALL_STATUS} />
          <DateFilter label="PO date from" value={from} onChange={setFrom} max={to || undefined} />
          <DateFilter label="To" value={to} onChange={setTo} min={from} />
        </FilterBar>
        <DataTable
          columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="purchase-orders" pageSize={25}
          defaultSort={{ key: 'poNumber', dir: 'desc' }} onRowClick={setView}
          emptyTitle={data?.length ? 'No purchase orders match your search' : 'No purchase orders found'} emptyText="Create a purchase order, or change the filters."
          actions={(p) => (
            <>
              <button className="icon-btn" title="View" aria-label="View order" onClick={() => setView(p)}><Eye size={16} /></button>
              {p.status === 'CREATED' && <button className="icon-btn" title="Approve" aria-label="Approve order" onClick={() => setAction({ po: p, kind: 'approve' })}><CheckCircle2 size={16} /></button>}
              {PO_EDITABLE.includes(p.status) && <button className="icon-btn" title="Edit" aria-label="Edit order" onClick={() => crud.openEdit(p)}><Pencil size={16} /></button>}
              {PO_EDITABLE.includes(p.status) && <button className="icon-btn danger" title="Cancel order" aria-label="Cancel order" onClick={() => setAction({ po: p, kind: 'cancel' })}><Ban size={16} /></button>}
              {PO_DELETABLE.includes(p.status) && <button className="icon-btn danger" title="Delete" aria-label="Delete order" onClick={() => crud.askDelete(p)}><Trash2 size={16} /></button>}
            </>
          )}
        />
      </div>
      {view && (
        <Modal title={`Purchase order ${view.poNumber}`} size="wide" onClose={() => setView(null)} footer={<button className="btn" onClick={() => setView(null)}>Close</button>}>
          <DetailList items={[
            { label: 'Status', value: <Badge value={view.status} /> },
            { label: 'PO date', value: fmtDate(view.poDate) },
            { label: 'Expected delivery', value: fmtDate(view.expectedDate) },
            { label: 'Supplier', value: view.supplierName },
            { label: 'Deliver to', value: view.farmName },
            { label: 'Feed type', value: view.feedName },
            { label: 'Quantity ordered', value: fmtKg(view.quantityKg, 2) },
            { label: 'Unit price', value: `${fmtINR(view.unitPrice)} / kg` },
            { label: 'Order total', value: <strong>{fmtINR(view.totalAmount)}</strong> },
          ]} />
          <div className="mt">
            <div className="kv"><span>Received so far</span><span>{fmtKg(view.receivedQtyKg, 2)} of {fmtKg(view.quantityKg, 2)}</span></div>
            <Progress value={Number(view.receivedQtyKg)} max={Number(view.quantityKg)} warnAt={101} />
          </div>
          <div className="form-note mt">Goods receipt, invoice and payment steps are not available in the backend yet, so received quantity stays at its current value.</div>
        </Modal>
      )}
      {action && (
        <ConfirmDialog
          title={action.kind === 'approve' ? 'Approve purchase order?' : 'Cancel purchase order?'}
          danger={action.kind === 'cancel'}
          confirmLabel={action.kind === 'approve' ? 'Approve order' : 'Cancel order'}
          message={<p>{action.kind === 'approve' ? 'Approve' : 'Cancel'} <strong>{action.po.poNumber}</strong> for {action.po.supplierName} ({fmtINR(action.po.totalAmount)})?</p>}
          onConfirm={runAction}
          onClose={() => setAction(null)}
        />
      )}
      <CrudDialogs
        crud={crud} size="wide"
        fields={(mode) => poFields(lk.suppliers, lk.farms, lk.feedTypes, mode)}
        notes={(mode) => <div className="form-note">{mode === 'edit' ? 'Only orders in status Created or Approved can be changed.' : 'New orders start as Created or Approved.'}</div>}
        deleteMessage={(p) => (<p>Delete purchase order <strong>{p.poNumber}</strong>? Only orders that are Created or Cancelled can be deleted.</p>)}
      />
    </>
  );
}
