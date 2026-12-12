import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Eye } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import DetailList from '../../components/DetailList';
import CrudDialogs from '../../components/CrudDialogs';
import { FilterBar, SearchFilter, SelectFilter, matches } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { breedsApi } from '../../api';
import { useAuth } from '../../auth/AuthContext';
import { BIRD_TYPES, ACTIVE_STATUS } from '../../utils/constants';
import { fmtPct, fmtNum } from '../../utils/format';

const breedFields = [
  { name: 'breedName', label: 'Breed name', required: true, maxLength: 80 },
  { name: 'birdType', label: 'Bird type', type: 'select', options: BIRD_TYPES, required: true },
  { name: 'stdEggProductionPct', label: 'Standard egg production (%)', type: 'number', min: 0, max: 100, decimals: 2, visible: (v) => v.birdType === 'LAYER', hint: 'Layer breeds only.' },
  { name: 'stdFcr', label: 'Standard FCR', type: 'number', min: 0, decimals: 2, visible: (v) => v.birdType === 'BROILER', hint: 'Feed conversion ratio, broiler breeds only.' },
  { name: 'stdWeeklyMortalityPct', label: 'Standard weekly mortality (%)', type: 'number', min: 0, max: 100, decimals: 2 },
  { name: 'status', label: 'Status', type: 'select', options: ACTIVE_STATUS, default: 'ACTIVE', required: true },
  { name: 'description', label: 'Description', type: 'textarea', maxLength: 300, span: 2 },
];

export default function Breeds() {
  const { isAdmin } = useAuth();
  const { data, loading, error, reload } = useApi(() => breedsApi.list(), []);
  const lk = useLookups(['flocks']);
  const crud = useCrud({ api: breedsApi, entity: 'Breed', reload, nameOf: (r) => r.breedName });
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [view, setView] = useState(null);

  const flocksOf = (id) => lk.flocks.filter((f) => f.breedId === id);
  const known = !lk.errors.flocks && !lk.loading;
  const rows = useMemo(
    () => (data || []).filter((b) => matches(q, b.breedName, b.description) && (!type || b.birdType === type) && (!status || b.status === status)),
    [data, q, type, status],
  );

  const columns = [
    { key: 'breedName', header: 'Breed', sortable: true, render: (b) => (<><div className="cell-main">{b.breedName}</div><div className="cell-sub">{b.description}</div></>), csv: (b) => b.breedName },
    { key: 'birdType', header: 'Type', sortable: true, render: (b) => <Badge value={b.birdType} /> },
    { key: 'stdEggProductionPct', header: 'Std. egg production', align: 'right', sortable: true, render: (b) => fmtPct(b.stdEggProductionPct) },
    { key: 'stdFcr', header: 'Std. FCR', align: 'right', sortable: true, render: (b) => (b.stdFcr ?? '—') },
    { key: 'stdWeeklyMortalityPct', header: 'Std. weekly mortality', align: 'right', render: (b) => fmtPct(b.stdWeeklyMortalityPct, 2) },
    { key: 'flocks', header: 'Flocks', align: 'right', accessor: (b) => (known ? flocksOf(b.id).length : null), render: (b) => (known ? fmtNum(flocksOf(b.id).length) : '—') },
    { key: 'status', header: 'Status', render: (b) => <Badge value={b.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Breed Management"
        subtitle={isAdmin ? 'Commercial breeds and their performance standards.' : 'Commercial breeds and their performance standards (shared reference data, maintained by the Administrator).'}
        actions={isAdmin ? <button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Add breed</button> : null}
      />
      <div className="card">
        <FilterBar>
          <SearchFilter value={q} onChange={setQ} placeholder="Breed name or description…" />
          <SelectFilter label="Bird type" value={type} onChange={setType} options={BIRD_TYPES} />
          <SelectFilter label="Status" value={status} onChange={setStatus} options={ACTIVE_STATUS} />
        </FilterBar>
        <DataTable
          columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="breeds"
          emptyTitle={data?.length ? 'No breeds match your filters' : 'No breeds yet'}
          onRowClick={setView}
          actions={(b) => (
            <>
              <button className="icon-btn" title="View" aria-label={`View ${b.breedName}`} onClick={() => setView(b)}><Eye size={16} /></button>
              {isAdmin && <button className="icon-btn" title="Edit" aria-label={`Edit ${b.breedName}`} onClick={() => crud.openEdit(b)}><Pencil size={16} /></button>}
              {isAdmin && <button className="icon-btn danger" title="Delete" aria-label={`Delete ${b.breedName}`} onClick={() => crud.askDelete(b)}><Trash2 size={16} /></button>}
            </>
          )}
        />
      </div>
      {view && (
        <Modal title={view.breedName} onClose={() => setView(null)} footer={<button className="btn" onClick={() => setView(null)}>Close</button>}>
          <DetailList columns={2} items={[
            { label: 'Bird type', value: <Badge value={view.birdType} /> },
            { label: 'Status', value: <Badge value={view.status} /> },
            { label: 'Standard egg production', value: view.stdEggProductionPct != null ? fmtPct(view.stdEggProductionPct) : null },
            { label: 'Standard FCR', value: view.stdFcr },
            { label: 'Standard weekly mortality', value: view.stdWeeklyMortalityPct != null ? fmtPct(view.stdWeeklyMortalityPct, 2) : null },
            { label: 'Flocks of this breed', value: known ? `${flocksOf(view.id).length} (${flocksOf(view.id).filter((f) => f.status === 'ACTIVE').length} active)` : null },
            { label: 'Description', value: view.description },
          ]} />
        </Modal>
      )}
      <CrudDialogs crud={crud} fields={breedFields} />
    </>
  );
}
