import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Badge from '../../components/Badge';
import CrudDialogs from '../../components/CrudDialogs';
import { FilterBar, SearchFilter, SelectFilter, matches } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { farmsApi } from '../../api';
import { useAuth } from '../../auth/AuthContext';
import { ACTIVE_STATUS } from '../../utils/constants';
import { fmtNum, sum } from '../../utils/format';
import { farmFields } from './farmFields';

export default function Farms() {
  const { isAdmin } = useAuth();
  const nav = useNavigate();
  const { data, loading, error, reload } = useApi(() => farmsApi.list(), []);
  const lk = useLookups(['sheds', 'flocks']);
  const crud = useCrud({ api: farmsApi, entity: 'Farm', reload, nameOf: (r) => `${r.farmCode} – ${r.farmName}` });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [state, setState] = useState('');

  const states = useMemo(() => [...new Set((data || []).map((f) => f.state).filter(Boolean))].sort().map((s) => ({ value: s, label: s })), [data]);
  const rows = useMemo(
    () => (data || []).filter((f) =>
      matches(q, f.farmCode, f.farmName, f.location, f.district, f.contactPerson, f.contactPhone)
      && (!status || f.status === status) && (!state || f.state === state)),
    [data, q, status, state],
  );

  const shedCount = (id) => lk.sheds.filter((s) => s.farmId === id).length;
  const birds = (id) => sum(lk.flocks.filter((f) => f.farmId === id && f.status === 'ACTIVE'), (f) => f.currentCount);
  const statsOk = !lk.errors.sheds && !lk.errors.flocks && !lk.loading;

  const columns = [
    { key: 'farmCode', header: 'Farm', sortable: true, render: (f) => (<><div className="cell-main"><Link to={`/farms/${f.id}`}>{f.farmName}</Link></div><div className="cell-sub">{f.farmCode}</div></>), csv: (f) => `${f.farmCode} ${f.farmName}` },
    { key: 'location', header: 'Location', sortable: true, render: (f) => (<><div>{f.district || '—'}{f.state ? `, ${f.state}` : ''}</div><div className="cell-sub">{f.location}</div></>), csv: (f) => [f.location, f.district, f.state].filter(Boolean).join(', ') },
    { key: 'contactPerson', header: 'Contact', render: (f) => (<><div>{f.contactPerson || '—'}</div><div className="cell-sub">{f.contactPhone}</div></>), csv: (f) => `${f.contactPerson || ''} ${f.contactPhone || ''}` },
    { key: 'sheds', header: 'Sheds', align: 'right', accessor: (f) => (statsOk ? shedCount(f.id) : null), render: (f) => (statsOk ? fmtNum(shedCount(f.id)) : '—'), sortable: true },
    { key: 'birds', header: 'Active birds', align: 'right', accessor: (f) => (statsOk ? birds(f.id) : null), render: (f) => (statsOk ? fmtNum(birds(f.id)) : '—'), sortable: true },
    { key: 'status', header: 'Status', sortable: true, render: (f) => <Badge value={f.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Farm Management"
        subtitle="Farm units, their location and contacts."
        actions={isAdmin ? null : <button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Add farm</button>}
      />
      <div className="card">
        <FilterBar>
          <SearchFilter value={q} onChange={setQ} placeholder="Name, code, district, contact…" />
          <SelectFilter label="Status" value={status} onChange={setStatus} options={ACTIVE_STATUS} />
          <SelectFilter label="State" value={state} onChange={setState} options={states} />
        </FilterBar>
        <DataTable
          columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="farms"
          emptyTitle={data?.length ? 'No farms match your filters' : 'No farms yet'}
          emptyText={data?.length ? 'Try clearing the search or filters.' : 'Add your first farm to get started.'}
          onRowClick={(f) => nav(`/farms/${f.id}`)}
          actions={(f) => (
            <>
              <button className="icon-btn" title="View" aria-label={`View ${f.farmName}`} onClick={() => nav(`/farms/${f.id}`)}><Eye size={16} /></button>
              <button className="icon-btn" title="Edit" aria-label={`Edit ${f.farmName}`} onClick={() => crud.openEdit(f)}><Pencil size={16} /></button>
              <button className="icon-btn danger" title="Delete" aria-label={`Delete ${f.farmName}`} onClick={() => crud.askDelete(f)}><Trash2 size={16} /></button>
            </>
          )}
        />
      </div>
      <CrudDialogs crud={crud} fields={farmFields} />
    </>
  );
}
