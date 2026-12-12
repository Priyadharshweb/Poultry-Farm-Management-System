import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import DataTable from '../../components/DataTable';
import CrudDialogs from '../../components/CrudDialogs';
import { FilterBar, SelectFilter, DateFilter } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { feedIssuesApi } from '../../api';
import { fmtDate, fmtKg, fmtINR, sum, todayISO } from '../../utils/format';
import { feedIssueFields } from './feedFields';

/** Feed issue records with filters and add / edit / delete. Used by Feed Management and Feed Issues. */
export default function FeedIssuesPanel() {
  const [sp] = useSearchParams();
  const [flockId, setFlockId] = useState(sp.get('flockId') || '');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { data, loading, error, reload } = useApi(() => feedIssuesApi.list({ flockId, from, to }), [flockId, from, to]);
  const lk = useLookups(['flocks', 'feedTypes']);
  const crud = useCrud({ api: feedIssuesApi, entity: 'Feed issue', reload, nameOf: (r) => `${r.flockCode} · ${r.feedName} · ${fmtDate(r.issueDate)}` });
  const flockOpts = opts(lk.flocks, 'id', (f) => `${f.flockCode} · ${f.shedName}`);

  const rows = data || [];
  const columns = [
    { key: 'issueDate', header: 'Date', sortable: true, render: (r) => fmtDate(r.issueDate) },
    { key: 'flockCode', header: 'Flock', sortable: true, render: (r) => (<><div className="cell-main">{r.flockCode}</div><div className="cell-sub">{r.shedName}</div></>), csv: (r) => `${r.flockCode} (${r.shedName})` },
    { key: 'feedName', header: 'Feed type', sortable: true },
    { key: 'quantityKg', header: 'Quantity', align: 'right', sortable: true, render: (r) => fmtKg(r.quantityKg, 2), csv: (r) => r.quantityKg },
    { key: 'costPerKg', header: 'Cost / kg', align: 'right', render: (r) => fmtINR(r.costPerKg), csv: (r) => r.costPerKg },
    { key: 'totalCost', header: 'Total cost', align: 'right', sortable: true, render: (r) => fmtINR(r.totalCost), csv: (r) => r.totalCost },
    { key: 'remarks', header: 'Remarks' },
  ];

  return (
    <div className="card">
      <div className="card-head" style={{ paddingBottom: 14 }}>
        <div>
          <h3>Feed issue records</h3>
          <div className="sub">
            {!loading && !error ? `${rows.length} records · ${fmtKg(sum(rows, (r) => r.quantityKg), 1)} · ${fmtINR(sum(rows, (r) => r.totalCost))}` : ' '}
          </div>
        </div>
        <button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Issue feed</button>
      </div>
      <FilterBar>
        <SelectFilter label="Flock" value={flockId} onChange={setFlockId} options={flockOpts} all="All flocks" />
        <DateFilter label="From" value={from} onChange={setFrom} max={to || todayISO()} />
        <DateFilter label="To" value={to} onChange={setTo} min={from} max={todayISO()} />
        {(flockId || from || to) && <button className="btn btn-sm" onClick={() => { setFlockId(''); setFrom(''); setTo(''); }}>Clear filters</button>}
      </FilterBar>
      <DataTable
        columns={columns} rows={rows} loading={loading} error={error} onRetry={reload} exportName="feed-issues" pageSize={25}
        defaultSort={{ key: 'issueDate', dir: 'desc' }}
        emptyTitle="No feed issues found" emptyText="Adjust the filters, or record a new feed issue."
        actions={(r) => (
          <>
            <button className="icon-btn" title="Edit" aria-label="Edit feed issue" onClick={() => crud.openEdit(r)}><Pencil size={16} /></button>
            <button className="icon-btn danger" title="Delete" aria-label="Delete feed issue" onClick={() => crud.askDelete(r)}><Trash2 size={16} /></button>
          </>
        )}
      />
      <CrudDialogs
        crud={crud}
        fields={(mode) => feedIssueFields(lk.flocks, lk.feedTypes, mode)}
        initial={(r) => ({ ...r })}
        notes={<div className="form-note">One issue per flock, feed type and day. The backend does not deduct feed stock yet, so this records consumption only.</div>}
        size="wide"
      />
    </div>
  );
}
