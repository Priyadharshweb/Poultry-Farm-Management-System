import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Badge from '../../components/Badge';
import Tabs from '../../components/Tabs';
import CrudDialogs from '../../components/CrudDialogs';
import { FilterBar, SearchFilter, SelectFilter, matches } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useCrud } from '../../hooks/useCrud';
import { feedTypesApi } from '../../api';
import { useAuth } from '../../auth/AuthContext';
import { BIRD_TYPES, FEED_STAGES, ACTIVE_STATUS } from '../../utils/constants';
import { fmtINR, titleCase } from '../../utils/format';
import { feedTypeFields } from './feedFields';
import FeedIssuesPanel from './FeedIssuesPanel';
import ConsumptionHistory from './ConsumptionHistory';

function FeedTypes() {
  const { isAdmin } = useAuth();
  const { data, loading, error, reload } = useApi(() => feedTypesApi.list(), []);
  const crud = useCrud({ api: feedTypesApi, entity: 'Feed type', reload, nameOf: (r) => `${r.feedCode} – ${r.feedName}` });
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [stage, setStage] = useState('');
  const [status, setStatus] = useState('');
  const rows = useMemo(() => (data || []).filter((t) => matches(q, t.feedCode, t.feedName) && (!type || t.birdType === type) && (!stage || t.stage === stage) && (!status || t.status === status)), [data, q, type, stage, status]);
  const columns = [
    { key: 'feedCode', header: 'Feed', sortable: true, render: (t) => (<><div className="cell-main">{t.feedName}</div><div className="cell-sub">{t.feedCode}</div></>), csv: (t) => `${t.feedCode} ${t.feedName}` },
    { key: 'birdType', header: 'Bird type', sortable: true, render: (t) => <Badge value={t.birdType} /> },
    { key: 'stage', header: 'Stage', sortable: true, render: (t) => titleCase(t.stage) },
    { key: 'proteinPct', header: 'Protein', align: 'right', sortable: true, render: (t) => (t.proteinPct != null ? `${t.proteinPct}%` : '—') },
    { key: 'defaultCostPerKg', header: 'Default cost / kg', align: 'right', sortable: true, render: (t) => fmtINR(t.defaultCostPerKg) },
    { key: 'status', header: 'Status', render: (t) => <Badge value={t.status} /> },
  ];
  return (
    <div className="card">
      <div className="card-head" style={{ paddingBottom: 14 }}>
        <div><h3>Feed types</h3><div className="sub">Feed formulations that can be issued and ordered.</div></div>
        {isAdmin && <button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Add feed type</button>}
      </div>
      <FilterBar>
        <SearchFilter value={q} onChange={setQ} placeholder="Feed name or code…" />
        <SelectFilter label="Bird type" value={type} onChange={setType} options={BIRD_TYPES} />
        <SelectFilter label="Stage" value={stage} onChange={setStage} options={FEED_STAGES} />
        <SelectFilter label="Status" value={status} onChange={setStatus} options={ACTIVE_STATUS} />
      </FilterBar>
      <DataTable columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="feed-types"
        emptyTitle={data?.length ? 'No feed types match your filters' : 'No feed types yet'}
        actions={(t) => (
          <>
            {isAdmin && <button className="icon-btn" title="Edit" aria-label={`Edit ${t.feedName}`} onClick={() => crud.openEdit(t)}><Pencil size={16} /></button>}
            {isAdmin && <button className="icon-btn danger" title="Delete" aria-label={`Delete ${t.feedName}`} onClick={() => crud.askDelete(t)}><Trash2 size={16} /></button>}
          </>
        )}
      />
      <CrudDialogs crud={crud} fields={feedTypeFields} />
    </div>
  );
}

export default function FeedManagement() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'types';
  const tabs = [
    { key: 'types', label: 'Feed types' },
    { key: 'issues', label: 'Feed issue records' },
    { key: 'history', label: 'Consumption history' },
  ];
  return (
    <>
      <PageHeader title="Feed Management" subtitle="Feed catalogue, what has been issued to each flock, and how consumption is trending." />
      <Tabs tabs={tabs} active={tab} onChange={(k) => setSp({ tab: k })} />
      {tab === 'types' && <FeedTypes />}
      {tab === 'issues' && <FeedIssuesPanel />}
      {tab === 'history' && <ConsumptionHistory />}
    </>
  );
}
