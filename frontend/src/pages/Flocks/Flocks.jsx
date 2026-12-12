import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Badge from '../../components/Badge';
import CrudDialogs from '../../components/CrudDialogs';
import { FilterBar, SearchFilter, SelectFilter, matches } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { flocksApi } from '../../api';
import { BIRD_TYPES, FLOCK_STATUS } from '../../utils/constants';
import { fmtNum, fmtPct } from '../../utils/format';
import { flockFields } from './flockFields';

export const weeks = (days) => `${Math.floor(days / 7)}w ${days % 7}d`;

export default function Flocks() {
  const nav = useNavigate();
  const [farmId, setFarmId] = useState('');
  const [shedId, setShedId] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useApi(() => flocksApi.list({ farmId, shedId, status }), [farmId, shedId, status]);
  const lk = useLookups(['farms', 'sheds', 'breeds']);
  const crud = useCrud({ api: flocksApi, entity: 'Flock', reload, nameOf: (r) => `${r.flockCode} – ${r.flockName}` });

  const farmOpts = opts(lk.farms, 'id', (f) => f.farmName);
  const shedFilterOpts = opts(lk.sheds.filter((s) => !farmId || String(s.farmId) === String(farmId)), 'id', (s) => `${s.shedName} (${s.farmName})`);
  const shedFormOpts = lk.sheds.filter((s) => s.status !== 'INACTIVE').map((s) => ({ value: s.id, label: `${s.farmName} · ${s.shedName} (${s.shedType}, cap. ${fmtNum(s.capacity)})`, shedType: s.shedType, capacity: s.capacity }));
  const breedFormOpts = lk.breeds.filter((b) => b.status === 'ACTIVE').map((b) => ({ value: b.id, label: b.breedName, birdType: b.birdType }));

  const rows = useMemo(
    () => (data || []).filter((f) => matches(q, f.flockCode, f.flockName, f.breedName, f.shedName, f.farmName) && (!type || f.birdType === type)),
    [data, q, type],
  );

  const columns = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (f) => (<><div className="cell-main"><Link to={`/flocks/${f.id}`}>{f.flockCode}</Link></div><div className="cell-sub">{f.flockName}</div></>), csv: (f) => `${f.flockCode} ${f.flockName}` },
    { key: 'farmName', header: 'Farm / Shed', sortable: true, render: (f) => (<><div>{f.farmName}</div><div className="cell-sub">{f.shedName}</div></>), csv: (f) => `${f.farmName} / ${f.shedName}` },
    { key: 'breedName', header: 'Breed', sortable: true, render: (f) => (<><div>{f.breedName}</div><div className="cell-sub"><Badge value={f.birdType} /></div></>), csv: (f) => `${f.breedName} (${f.birdType})` },
    { key: 'currentCount', header: 'Birds (now / initial)', align: 'right', sortable: true, render: (f) => (<><div className="cell-main">{fmtNum(f.currentCount)}</div><div className="cell-sub">of {fmtNum(f.initialCount)}</div></>), csv: (f) => `${f.currentCount}/${f.initialCount}` },
    { key: 'ageDays', header: 'Age', align: 'right', sortable: true, render: (f) => (<><div>{f.ageDays} d</div><div className="cell-sub">{weeks(f.ageDays)}</div></>), csv: (f) => f.ageDays },
    { key: 'mortalityPct', header: 'Birds removed', align: 'right', sortable: true, render: (f) => fmtPct(f.mortalityPct, 2) },
    { key: 'status', header: 'Status', sortable: true, render: (f) => <Badge value={f.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Flock Management"
        subtitle="Every batch of birds, where it is housed and how many are left. “Birds removed” is the share of the initial count that is no longer in the flock (deaths plus sales)."
        actions={<button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Add flock</button>}
      />
      <div className="card">
        <FilterBar>
          <SearchFilter value={q} onChange={setQ} placeholder="Flock code, name, breed, shed…" />
          <SelectFilter label="Farm" value={farmId} onChange={(v) => { setFarmId(v); setShedId(''); }} options={farmOpts} all="All farms" />
          <SelectFilter label="Shed" value={shedId} onChange={setShedId} options={shedFilterOpts} all="All sheds" />
          <SelectFilter label="Type" value={type} onChange={setType} options={BIRD_TYPES} />
          <SelectFilter label="Status" value={status} onChange={setStatus} options={FLOCK_STATUS} />
        </FilterBar>
        <DataTable
          columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="flocks" pageSize={25}
          emptyTitle={data?.length ? 'No flocks match your filters' : 'No flocks found'}
          onRowClick={(f) => nav(`/flocks/${f.id}`)}
          actions={(f) => (
            <>
              <button className="icon-btn" title="View" aria-label={`View ${f.flockCode}`} onClick={() => nav(`/flocks/${f.id}`)}><Eye size={16} /></button>
              <button className="icon-btn" title="Edit" aria-label={`Edit ${f.flockCode}`} onClick={() => crud.openEdit(f)}><Pencil size={16} /></button>
              <button className="icon-btn danger" title="Delete" aria-label={`Delete ${f.flockCode}`} onClick={() => crud.askDelete(f)}><Trash2 size={16} /></button>
            </>
          )}
        />
      </div>
      <CrudDialogs
        crud={crud} size="wide"
        fields={(mode, row) => flockFields(shedFormOpts, breedFormOpts, mode, row)}
        deleteMessage={(f) => (<p><strong>{f.flockCode}</strong> will be deleted. A flock that already has feed, mortality, egg, vaccination or sales records cannot be deleted; the backend will say so.</p>)}
      />
    </>
  );
}
