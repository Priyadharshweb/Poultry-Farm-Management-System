import { useNavigate, useParams, Link } from 'react-router-dom';
import { Pencil, Trash2, Building2, Users, Maximize } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import DetailList from '../../components/DetailList';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import Progress from '../../components/Progress';
import CrudDialogs from '../../components/CrudDialogs';
import { Loading, ErrorState, EmptyState } from '../../components/States';
import { useMulti } from '../../hooks/useApi';
import { useLookups, opts } from '../../hooks/useLookups';
import { useCrud } from '../../hooks/useCrud';
import { shedsApi, flocksApi } from '../../api';
import { shedFields, shedEditNote } from './shedFields';
import { fmtNum, fmtDate } from '../../utils/format';

export default function ShedDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const lk = useLookups(['farms']);
  const { data, errors, loading, reload } = useMulti({
    shed: () => shedsApi.get(id),
    flocks: () => flocksApi.list({ shedId: id }),
  }, [id]);
  const crud = useCrud({
    api: { ...shedsApi, remove: async (i) => { await shedsApi.remove(i); nav('/sheds'); } },
    entity: 'Shed', reload, nameOf: (r) => `${r.shedName} (${r.farmName})`,
  });

  if (loading && !data.shed) return <Loading />;
  if (errors.shed) return <ErrorState error={errors.shed} onRetry={reload} />;
  const shed = data.shed;
  if (!shed) return null;
  const flocks = data.flocks || [];
  const current = flocks.find((f) => f.status === 'ACTIVE');
  const farmOpts = opts(lk.farms, 'id', (f) => `${f.farmCode} – ${f.farmName}`);

  const cols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (f) => <Link to={`/flocks/${f.id}`}><span className="cell-main">{f.flockCode}</span><div className="cell-sub">{f.flockName}</div></Link> },
    { key: 'breedName', header: 'Breed' },
    { key: 'startDate', header: 'Started', sortable: true, render: (f) => fmtDate(f.startDate) },
    { key: 'endDate', header: 'Ended', render: (f) => fmtDate(f.endDate) },
    { key: 'initialCount', header: 'Initial', align: 'right', render: (f) => fmtNum(f.initialCount) },
    { key: 'currentCount', header: 'Current', align: 'right', render: (f) => fmtNum(f.currentCount) },
    { key: 'status', header: 'Status', render: (f) => <Badge value={f.status} /> },
  ];

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Sheds', to: '/sheds' }, { label: shed.shedName }]}
        title={shed.shedName}
        subtitle={`${shed.shedCode} · ${shed.farmName}`}
        actions={
          <>
            <button className="btn" onClick={() => crud.openEdit(shed)}><Pencil size={16} /> Edit</button>
            <button className="btn btn-danger" onClick={() => crud.askDelete(shed)}><Trash2 size={16} /> Delete</button>
          </>
        }
      />
      <div className="grid cols-3">
        <StatCard icon={Maximize} label="Bird capacity" value={fmtNum(shed.capacity)} note={shed.areaSqft ? `${fmtNum(shed.areaSqft)} sq ft` : undefined} loading={loading} />
        <StatCard icon={Users} label="Birds now" value={current ? fmtNum(current.currentCount) : '0'} tone="egg"
          note={current ? `${Math.round((current.currentCount / shed.capacity) * 100)}% of capacity` : 'No active flock'} loading={loading} />
        <StatCard icon={Building2} label="Type · Status" value={<span className="row"><Badge value={shed.shedType} /><Badge value={shed.status} /></span>} loading={loading} />
      </div>
      <div className="grid cols-2 mt">
        <div className="card">
          <div className="card-head"><h3>Shed details</h3></div>
          <div className="card-body">
            <DetailList columns={2} items={[
              { label: 'Farm', value: <Link to={`/farms/${shed.farmId}`}>{shed.farmName}</Link> },
              { label: 'Shed code', value: shed.shedCode },
              { label: 'Type', value: <Badge value={shed.shedType} /> },
              { label: 'Capacity', value: `${fmtNum(shed.capacity)} birds` },
              { label: 'Area', value: shed.areaSqft ? `${fmtNum(shed.areaSqft, 2)} sq ft` : null },
              { label: 'Status', value: <Badge value={shed.status} /> },
            ]} />
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h3>Current flock</h3></div>
          <div className="card-body">
            {errors.flocks ? <ErrorState error={errors.flocks} compact /> : !current ? (
              <EmptyState compact title="Shed is empty" text="No ACTIVE flock is housed here." />
            ) : (
              <>
                <div className="cell-main"><Link to={`/flocks/${current.id}`}>{current.flockCode}</Link> · {current.flockName}</div>
                <div className="cell-sub" style={{ marginBottom: 10 }}>{current.breedName} · {current.ageDays} days old · started {fmtDate(current.startDate)}</div>
                <Progress value={current.currentCount} max={shed.capacity} />
                <div className="kv mt"><span>Birds now</span><span>{fmtNum(current.currentCount)}</span></div>
                <div className="kv"><span>Initial placement</span><span>{fmtNum(current.initialCount)}</span></div>
                <div className="kv"><span>Free capacity</span><span>{fmtNum(shed.capacity - current.currentCount)}</span></div>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Flock history in this shed</h3></div>
        <div className="card-body flush mt">
          <DataTable columns={cols} rows={flocks} loading={loading} error={errors.flocks} emptyTitle="No flocks have been housed here" />
        </div>
      </div>
      <CrudDialogs crud={crud} fields={shedFields(farmOpts)} notes={(m) => (m === 'edit' ? <div className="form-note">{shedEditNote}</div> : null)} />
    </>
  );
}
