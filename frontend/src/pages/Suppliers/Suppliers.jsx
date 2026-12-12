import { useMemo, useState } from 'react';
import { Eye, Mail, Phone, Pencil, Plus, Info } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import DetailList from '../../components/DetailList';
import { Banner } from '../../components/States';
import { FilterBar, SearchFilter, SelectFilter, matches } from '../../components/Filters';
import CrudDialogs from '../../components/CrudDialogs';
import { useApi } from '../../hooks/useApi';
import { useCrud } from '../../hooks/useCrud';
import { useAuth } from '../../auth/AuthContext';
import { supplierFields } from './supplierFields';
import { useLookups } from '../../hooks/useLookups';
import { suppliersApi, purchaseOrdersApi } from '../../api';
import { ACTIVE_STATUS } from '../../utils/constants';
import { fmtNum, fmtINR, sum } from '../../utils/format';
import { Link } from 'react-router-dom';

export default function Suppliers() {
  const { isAdmin } = useAuth();
  const { data, loading, error, reload } = useApi(() => suppliersApi.list(), []);
  const crud = useCrud({ api: suppliersApi, entity: 'Supplier', reload, nameOf: (r) => `${r.supplierCode} – ${r.supplierName}` });
  const pos = useApi(() => purchaseOrdersApi.list(), []);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [view, setView] = useState(null);

  const rows = useMemo(() => (data || []).filter((s) => matches(q, s.supplierCode, s.supplierName, s.contactPerson, s.phone, s.email, s.address) && (!status || s.status === status)), [data, q, status]);
  const poOf = (id) => (pos.data || []).filter((p) => p.supplierId === id);
  const known = !!pos.data;

  const columns = [
    { key: 'supplierName', header: 'Supplier', sortable: true, render: (s) => (<><div className="cell-main">{s.supplierName}</div><div className="cell-sub">{s.supplierCode}</div></>), csv: (s) => `${s.supplierCode} ${s.supplierName}` },
    { key: 'contactPerson', header: 'Contact person', sortable: true },
    { key: 'phone', header: 'Phone', render: (s) => (s.phone ? <a href={`tel:${s.phone}`}>{s.phone}</a> : '—') },
    { key: 'email', header: 'Email', render: (s) => (s.email ? <a href={`mailto:${s.email}`}>{s.email}</a> : '—') },
    { key: 'orders', header: 'Orders', align: 'right', accessor: (s) => (known ? poOf(s.id).length : null), render: (s) => (known ? fmtNum(poOf(s.id).length) : '—'), sortable: true },
    { key: 'status', header: 'Status', render: (s) => <Badge value={s.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Suppliers"
        subtitle="Your feed suppliers and how to reach them. Only you can see and use them."
        actions={isAdmin ? null : <button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Add supplier</button>}
      />
      {isAdmin && (
        <Banner icon={Info} title="Viewing all suppliers.">
          Each supplier belongs to one Farm Manager. Assign a supplier that has no owner from Users &amp; Farm Owners.
        </Banner>
      )}
      <div className="card">
        <FilterBar>
          <SearchFilter value={q} onChange={setQ} placeholder="Name, code, contact, phone, email…" />
          <SelectFilter label="Status" value={status} onChange={setStatus} options={ACTIVE_STATUS} />
        </FilterBar>
        <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="suppliers" onRowClick={setView}
          emptyTitle={data?.length ? 'No suppliers match your search' : 'No suppliers yet'}
          emptyText={data?.length ? 'Try clearing the search or filters.' : (isAdmin ? undefined : 'Add your first supplier to start placing purchase orders.')}
          actions={(s) => (
            <>
              <button className="icon-btn" title="View" aria-label={`View ${s.supplierName}`} onClick={() => setView(s)}><Eye size={16} /></button>
              <button className="icon-btn" title="Edit" aria-label={`Edit ${s.supplierName}`} onClick={() => crud.openEdit(s)}><Pencil size={16} /></button>
            </>
          )}
        />
      </div>
      {view && (
        <Modal title={view.supplierName} size="wide" onClose={() => setView(null)} footer={<button className="btn" onClick={() => setView(null)}>Close</button>}>
          <DetailList items={[
            { label: 'Supplier code', value: view.supplierCode },
            { label: 'Status', value: <Badge value={view.status} /> },
            { label: 'GST number', value: view.gstNumber },
            { label: 'Contact person', value: view.contactPerson },
            { label: 'Phone', value: view.phone ? <a href={`tel:${view.phone}`}><Phone size={13} /> {view.phone}</a> : null },
            { label: 'Email', value: view.email ? <a href={`mailto:${view.email}`}><Mail size={13} /> {view.email}</a> : null },
            { label: 'Address', value: view.address },
          ]} />
          <div className="mt">
            <h3 style={{ fontSize: 15, marginBottom: 6 }}>Purchase orders</h3>
            {pos.error ? <p className="muted">{pos.error.message}</p> : (
              <>
                <div className="kv"><span>Orders placed</span><span>{poOf(view.id).length}</span></div>
                <div className="kv"><span>Value (excluding cancelled)</span><span>{fmtINR(sum(poOf(view.id).filter((p) => p.status !== 'CANCELLED'), (p) => p.totalAmount))}</span></div>
                <p style={{ marginTop: 10 }}><Link to="/purchase-orders">Open purchase orders</Link></p>
              </>
            )}
          </div>
        </Modal>
      )}
      <CrudDialogs crud={crud} fields={supplierFields} />
    </>
  );
}
