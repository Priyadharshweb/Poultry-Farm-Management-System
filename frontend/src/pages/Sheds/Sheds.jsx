import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Badge from '../../components/Badge';
import Progress from '../../components/Progress';
import CrudDialogs from '../../components/CrudDialogs';
import { FilterBar, SearchFilter, SelectFilter, matches } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { shedsApi } from '../../api';
import { BIRD_TYPES, SHED_STATUS } from '../../utils/constants';
import { fmtNum } from '../../utils/format';
import { shedFields, shedEditNote } from './shedFields';

export default function Sheds() {
  const nav = useNavigate();
  const [farmId, setFarmId] = useState('');
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useApi(() => shedsApi.list({ farmId }), [farmId]);
  const lk = useLookups(['farms', 'flocks']);
  const crud = useCrud({ api: shedsApi, entity: 'Shed', reload, nameOf: (r) => `${r.shedName} (${r.farmName})` });

  const farmOpts = opts(lk.farms, 'id', (f) => `${f.farmCode} – ${f.farmName}`);
  const activeByShed = useMemo(() => Object.fromEntries(lk.flocks.filter((f) => f.status === 'ACTIVE').map((f) => [f.shedId, f])), [lk.flocks]);
  const flockKnown = !lk.errors.flocks && !lk.loading;

  const rows = useMemo(
    () => (data || []).filter((s) => matches(q, s.shedCode, s.shedName, s.farmName)
      && (!type || s.shedType === type) && (!status || s.status === status)),
    [data, q, type, status],
  );

  const columns = [
    { key: 'shedName', header: 'Shed', sortable: true, render: (s) => (<><div className="cell-main"><Link to={`/sheds/${s.id}`}>{s.shedName}</Link></div><div className="cell-sub">{s.shedCode}</div></>), csv: (s) => `${s.shedCode} ${s.shedName}` },
    { key: 'farmName', header: 'Farm', sortable: true },
    { key: 'shedType', header: 'Type', sortable: true, render: (s) => <Badge value={s.shedType} /> },
    { key: 'capacity', header: 'Capacity', align: 'right', sortable: true, render: (s) => fmtNum(s.capacity) },
    {
      key: 'flock', header: 'Current flock',
      accessor: (s) => activeByShed[s.id]?.flockCode ?? null,
      render: (s) => (!flockKnown ? '—' : activeByShed[s.id]
        ? (<><Link to={`/flocks/${activeByShed[s.id].id}`}>{activeByShed[s.id].flockCode}</Link><div className="cell-sub">{fmtNum(activeByShed[s.id].currentCount)} birds</div></>)
        : <span className="muted">Empty</span>),
    },
    {
      key: 'occ', header: 'Occupancy', accessor: (s) => (activeByShed[s.id] ? activeByShed[s.id].currentCount / s.capacity : null),
      render: (s) => (activeByShed[s.id] ? (<div style={{ minWidth: 110 }}><Progress value={activeByShed[s.id].currentCount} max={s.capacity} /><div className="cell-sub">{Math.round((activeByShed[s.id].currentCount / s.capacity) * 100)}% of capacity</div></div>) : '—'),
      csv: (s) => (activeByShed[s.id] ? `${Math.round((activeByShed[s.id].currentCount / s.capacity) * 100)}%` : ''),
      sortable: true,
    },
    { key: 'status', header: 'Status', sortable: true, render: (s) => <Badge value={s.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Shed Management"
        subtitle="Housing capacity and the flock currently in each shed."
        actions={<button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Add shed</button>}
      />
      <div className="card">
        <FilterBar>
          <SearchFilter value={q} onChange={setQ} placeholder="Shed name, code or farm…" />
          <SelectFilter label="Farm" value={farmId} onChange={setFarmId} options={farmOpts} all="All farms" />
          <SelectFilter label="Type" value={type} onChange={setType} options={BIRD_TYPES} />
          <SelectFilter label="Status" value={status} onChange={setStatus} options={SHED_STATUS} />
        </FilterBar>
        <DataTable
          columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="sheds" pageSize={25}
          emptyTitle={data?.length ? 'No sheds match your filters' : 'No sheds found'}
          onRowClick={(s) => nav(`/sheds/${s.id}`)}
          actions={(s) => (
            <>
              <button className="icon-btn" title="View" aria-label={`View ${s.shedName}`} onClick={() => nav(`/sheds/${s.id}`)}><Eye size={16} /></button>
              <button className="icon-btn" title="Edit" aria-label={`Edit ${s.shedName}`} onClick={() => crud.openEdit(s)}><Pencil size={16} /></button>
              <button className="icon-btn danger" title="Delete" aria-label={`Delete ${s.shedName}`} onClick={() => crud.askDelete(s)}><Trash2 size={16} /></button>
            </>
          )}
        />
      </div>
      <CrudDialogs crud={crud} fields={shedFields(farmOpts)} notes={(m) => (m === 'edit' ? <div className="form-note">{shedEditNote}</div> : null)} />
    </>
  );
}
