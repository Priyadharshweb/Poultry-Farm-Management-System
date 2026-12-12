import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, CheckCheck } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Badge from '../../components/Badge';
import Tabs from '../../components/Tabs';
import CrudDialogs from '../../components/CrudDialogs';
import { Banner, EmptyState, ErrorState, Loading } from '../../components/States';
import { FilterBar, SelectFilter, SearchFilter, matches } from '../../components/Filters';
import { useApi } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { vaccinationsApi } from '../../api';
import { VACCINATION_STATUS, VACCINATION_METHODS } from '../../utils/constants';
import { fmtDate, fmtNum, titleCase, todayISO, groupBy } from '../../utils/format';

const vaccinationFields = (flocks, mode) => [
  {
    name: 'flockId', label: 'Flock', type: 'select', numeric: true, required: true, span: 2,
    options: flocks.filter((f) => mode === 'edit' || f.status === 'ACTIVE').map((f) => ({ value: f.id, label: `${f.flockCode} · ${f.farmName} / ${f.shedName}` })),
  },
  { name: 'vaccineName', label: 'Vaccine name', required: true, maxLength: 100 },
  { name: 'diseaseTarget', label: 'Disease targeted', maxLength: 100 },
  { name: 'method', label: 'Method', type: 'select', options: VACCINATION_METHODS },
  { name: 'dueDate', label: 'Due date', type: 'date', required: true },
  { name: 'status', label: 'Status', type: 'select', options: VACCINATION_STATUS, default: 'SCHEDULED', required: true },
  {
    name: 'administeredDate', label: 'Administered on', type: 'date', required: true, maxToday: true,
    visible: (v) => v.status === 'COMPLETED', default: todayISO(),
  },
  { name: 'birdsVaccinated', label: 'Birds vaccinated', type: 'number', integer: true, min: 1, max: 10000000, visible: (v) => v.status === 'COMPLETED' },
  {
    name: 'nextDueDate', label: 'Next due date', type: 'date', hint: 'Optional booster date.',
    validate: (val, v) => (v.dueDate && val < v.dueDate ? 'Next due date cannot be before the due date' : ''),
  },
  { name: 'remarks', label: 'Remarks', maxLength: 250, span: 2 },
];

function DueBadge({ v }) {
  if (v.overdue) return <Badge tone="red">Overdue by {Math.abs(v.daysToDue)} d</Badge>;
  if (v.status === 'SCHEDULED') return <Badge tone={v.daysToDue <= 3 ? 'amber' : 'green'}>{v.daysToDue === 0 ? 'Due today' : `In ${v.daysToDue} d`}</Badge>;
  return <Badge value={v.status} />;
}

/** Agenda of SCHEDULED vaccinations grouped by month. */
function ScheduleView({ rows, loading, error, onRetry }) {
  if (loading && !rows.length) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  const sched = rows.filter((v) => v.status === 'SCHEDULED').sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  if (!sched.length) return <EmptyState title="Nothing scheduled" text="Scheduled vaccinations will appear here as an agenda, grouped by month." />;
  const monthKey = (d) => d.slice(0, 7);
  const label = (k) => new Date(`${k}-01T00:00:00`).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const months = [...groupBy(sched, (v) => monthKey(v.dueDate))];
  return (
    <div className="stack">
      {months.map(([k, items]) => (
        <div className="card" key={k}>
          <div className="card-head"><h3>{label(k)}</h3><span className="sub">{items.length} scheduled</span></div>
          <div className="card-body">
            <ul className="list">
              {items.map((v) => (
                <li key={v.id}>
                  <div>
                    <div className="cell-main">{v.vaccineName} <span className="muted" style={{ fontWeight: 500 }}>· {v.diseaseTarget || 'no disease noted'}</span></div>
                    <div className="cell-sub"><Link to={`/flocks/${v.flockId}`}>{v.flockCode}</Link> · {v.shedName} · {titleCase(v.method)}</div>
                  </div>
                  <div className="meta"><div>{fmtDate(v.dueDate)}</div><DueBadge v={v} /></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Vaccinations() {
  const [sp] = useSearchParams();
  const [tab, setTab] = useState('all');
  const [flockId, setFlockId] = useState(sp.get('flockId') || '');
  const [status, setStatus] = useState('');
  const [days, setDays] = useState(7);
  const [q, setQ] = useState('');
  const lk = useLookups(['flocks']);

  const all = useApi(() => vaccinationsApi.list({ flockId, status }), [flockId, status]);
  const upcoming = useApi(() => vaccinationsApi.upcoming(days), [days]);
  const overdue = useApi(() => vaccinationsApi.overdue(), []);
  const sched = useApi(() => vaccinationsApi.list({ flockId, status: 'SCHEDULED' }), [flockId]);
  const reloadAll = () => { all.reload(); upcoming.reload(); overdue.reload(); sched.reload(); };
  const crud = useCrud({ api: vaccinationsApi, entity: 'Vaccination', reload: reloadAll, nameOf: (r) => `${r.vaccineName} · ${r.flockCode}` });

  const flockOpts = opts(lk.flocks, 'id', (f) => `${f.flockCode} · ${f.shedName}`);
  const byQuery = (list) => (list || []).filter((v) => matches(q, v.vaccineName, v.diseaseTarget, v.flockCode, v.shedName) && (!flockId || String(v.flockId) === String(flockId)));
  const markDone = (v) => crud.openEdit({ ...v, status: 'COMPLETED', administeredDate: todayISO(), birdsVaccinated: v.birdsVaccinated ?? lk.flocks.find((f) => f.id === v.flockId)?.currentCount ?? '' });

  const columns = [
    { key: 'dueDate', header: 'Due date', sortable: true, render: (v) => fmtDate(v.dueDate) },
    { key: 'vaccineName', header: 'Vaccine', sortable: true, render: (v) => (<><div className="cell-main">{v.vaccineName}</div><div className="cell-sub">{v.diseaseTarget}</div></>), csv: (v) => v.vaccineName },
    { key: 'flockCode', header: 'Flock', sortable: true, render: (v) => (<><div className="cell-main"><Link to={`/flocks/${v.flockId}`}>{v.flockCode}</Link></div><div className="cell-sub">{v.shedName}</div></>), csv: (v) => v.flockCode },
    { key: 'method', header: 'Method', render: (v) => titleCase(v.method) },
    { key: 'administeredDate', header: 'Given on', render: (v) => fmtDate(v.administeredDate) },
    { key: 'birdsVaccinated', header: 'Birds', align: 'right', render: (v) => fmtNum(v.birdsVaccinated) },
    { key: 'status', header: 'Status', render: (v) => <DueBadge v={v} />, csv: (v) => (v.overdue ? 'OVERDUE' : v.status) },
  ];
  const actions = (v) => (
    <>
      {v.status === 'SCHEDULED' && <button className="icon-btn" title="Mark as completed" aria-label="Mark as completed" onClick={() => markDone(v)}><CheckCheck size={16} /></button>}
      <button className="icon-btn" title="Edit" aria-label="Edit vaccination" onClick={() => crud.openEdit(v)}><Pencil size={16} /></button>
      <button className="icon-btn danger" title="Delete" aria-label="Delete vaccination" onClick={() => crud.askDelete(v)}><Trash2 size={16} /></button>
    </>
  );

  const upRows = byQuery(upcoming.data);
  const odRows = byQuery(overdue.data);
  const tabs = [
    { key: 'all', label: 'All vaccinations', count: all.data ? all.data.length : undefined },
    { key: 'upcoming', label: 'Upcoming', count: upcoming.data ? upcoming.data.length : undefined },
    { key: 'overdue', label: 'Overdue', count: overdue.data ? overdue.data.length : undefined, alert: (overdue.data || []).length > 0 },
    { key: 'schedule', label: 'Schedule' },
  ];

  return (
    <>
      <PageHeader
        title="Vaccination Management"
        subtitle="Plan, track and complete flock vaccinations."
        actions={<button className="btn btn-primary" onClick={crud.openAdd}><Plus size={16} /> Schedule vaccination</button>}
      />
      {(overdue.data || []).length > 0 && tab !== 'overdue' && (
        <Banner tone="error" title={`${overdue.data.length} vaccination${overdue.data.length > 1 ? 's are' : ' is'} overdue.`}>
          <button className="btn btn-sm" style={{ marginLeft: 8 }} onClick={() => setTab('overdue')}>Review overdue</button>
        </Banner>
      )}
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      <div className="card">
        <FilterBar>
          <SearchFilter value={q} onChange={setQ} placeholder="Vaccine, disease, flock…" />
          <SelectFilter label="Flock" value={flockId} onChange={setFlockId} options={flockOpts} all="All flocks" />
          {tab === 'all' && <SelectFilter label="Status" value={status} onChange={setStatus} options={VACCINATION_STATUS} />}
          {tab === 'upcoming' && (
            <div className="filter">
              <label>Look ahead</label>
              <select className="select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                {[7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>Next {d} days</option>)}
              </select>
            </div>
          )}
        </FilterBar>
        {tab === 'all' && (
          <DataTable columns={columns} rows={byQuery(all.data)} loading={all.loading} error={all.error} onRetry={all.reload} exportName="vaccinations" pageSize={25}
            defaultSort={{ key: 'dueDate', dir: 'desc' }} emptyTitle="No vaccinations found" emptyText="Schedule a vaccination or adjust the filters." actions={actions} />
        )}
        {tab === 'upcoming' && (
          <DataTable columns={columns} rows={upRows} loading={upcoming.loading} error={upcoming.error} onRetry={upcoming.reload} exportName="vaccinations-upcoming"
            defaultSort={{ key: 'dueDate', dir: 'asc' }} emptyTitle={`Nothing due in the next ${days} days`} emptyText="Scheduled vaccinations due soon will be listed here." actions={actions} />
        )}
        {tab === 'overdue' && (
          <DataTable columns={columns} rows={odRows} loading={overdue.loading} error={overdue.error} onRetry={overdue.reload} exportName="vaccinations-overdue"
            defaultSort={{ key: 'dueDate', dir: 'asc' }} emptyTitle="No overdue vaccinations" emptyText="Everything scheduled is on time." actions={actions} />
        )}
      </div>
      {tab === 'schedule' && (
        <div style={{ marginTop: 18 }}>
          <ScheduleView rows={byQuery(sched.data)} loading={sched.loading} error={sched.error} onRetry={sched.reload} />
          <p className="muted" style={{ marginTop: 14, fontSize: 13 }}>
            This agenda shows vaccinations that have been scheduled for flocks. The age-based template schedule stored in the database (vaccination_schedule table) has no API yet, so it cannot be applied automatically.
          </p>
        </div>
      )}
      <CrudDialogs
        crud={crud} size="wide" fields={(mode) => vaccinationFields(lk.flocks, mode)}
        notes={<div className="form-note">Status COMPLETED requires an administered date. An administered date is only allowed for COMPLETED vaccinations.</div>}
      />
    </>
  );
}
