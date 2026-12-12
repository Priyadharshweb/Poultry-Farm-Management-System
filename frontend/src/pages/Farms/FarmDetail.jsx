import { useNavigate, useParams, Link } from 'react-router-dom';
import { Pencil, Trash2, Warehouse, Building2, Bird, Users } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import DetailList from '../../components/DetailList';
import StatCard from '../../components/StatCard';
import Badge from '../../components/Badge';
import CrudDialogs from '../../components/CrudDialogs';
import { Loading, ErrorState, EmptyState } from '../../components/States';
import { useMulti } from '../../hooks/useApi';
import { useCrud } from '../../hooks/useCrud';
import { farmsApi, shedsApi, flocksApi, eggStockApi } from '../../api';
import { farmFields } from './farmFields';
import { fmtNum, sum } from '../../utils/format';

export default function FarmDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data, errors, loading, reload } = useMulti({
    farm: () => farmsApi.get(id),
    sheds: () => shedsApi.list({ farmId: id }),
    flocks: () => flocksApi.list({ farmId: id }),
    stock: () => eggStockApi.list({ farmId: id }),
  }, [id]);
  const crud = useCrud({
    api: { ...farmsApi, remove: async (i) => { await farmsApi.remove(i); nav('/farms'); } },
    entity: 'Farm', reload, nameOf: (r) => `${r.farmCode} – ${r.farmName}`,
  });

  if (loading && !data.farm) return <Loading />;
  if (errors.farm) return <ErrorState error={errors.farm} onRetry={reload} />;
  const farm = data.farm;
  if (!farm) return null;
  const sheds = data.sheds || [];
  const flocks = data.flocks || [];
  const active = flocks.filter((f) => f.status === 'ACTIVE');
  const activeByShed = Object.fromEntries(active.map((f) => [f.shedId, f]));

  const shedCols = [
    { key: 'shedName', header: 'Shed', sortable: true, render: (s) => <Link to={`/sheds/${s.id}`}><span className="cell-main">{s.shedName}</span> <span className="cell-sub">{s.shedCode}</span></Link> },
    { key: 'shedType', header: 'Type', render: (s) => <Badge value={s.shedType} /> },
    { key: 'capacity', header: 'Capacity', align: 'right', sortable: true, render: (s) => fmtNum(s.capacity) },
    { key: 'flock', header: 'Current flock', render: (s) => (activeByShed[s.id] ? <Link to={`/flocks/${activeByShed[s.id].id}`}>{activeByShed[s.id].flockCode}</Link> : <span className="muted">Empty</span>) },
    { key: 'birds', header: 'Birds', align: 'right', render: (s) => (activeByShed[s.id] ? fmtNum(activeByShed[s.id].currentCount) : '—') },
    { key: 'status', header: 'Status', render: (s) => <Badge value={s.status} /> },
  ];
  const flockCols = [
    { key: 'flockCode', header: 'Flock', sortable: true, render: (f) => <Link to={`/flocks/${f.id}`}><span className="cell-main">{f.flockCode}</span><div className="cell-sub">{f.flockName}</div></Link> },
    { key: 'shedName', header: 'Shed', sortable: true },
    { key: 'breedName', header: 'Breed' },
    { key: 'currentCount', header: 'Birds', align: 'right', sortable: true, render: (f) => fmtNum(f.currentCount) },
    { key: 'status', header: 'Status', render: (f) => <Badge value={f.status} /> },
  ];
  const stock = data.stock || [];

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Farms', to: '/farms' }, { label: farm.farmName }]}
        title={farm.farmName}
        subtitle={`${farm.farmCode} · ${[farm.district, farm.state].filter(Boolean).join(', ') || 'Location not set'}`}
        actions={
          <>
            <button className="btn" onClick={() => crud.openEdit(farm)}><Pencil size={16} /> Edit</button>
            <button className="btn btn-danger" onClick={() => crud.askDelete(farm)}><Trash2 size={16} /> Delete</button>
          </>
        }
      />
      <div className="grid cols-4">
        <StatCard icon={Building2} label="Sheds" value={fmtNum(sheds.length)} note={`${fmtNum(sum(sheds, (s) => s.capacity))} bird capacity`} loading={loading} />
        <StatCard icon={Bird} label="Active flocks" value={fmtNum(active.length)} loading={loading} />
        <StatCard icon={Users} label="Birds on farm" value={fmtNum(sum(active, (f) => f.currentCount))} tone="egg" loading={loading} />
        <StatCard icon={Warehouse} label="Status" value={<Badge value={farm.status} />} loading={loading} />
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Farm details</h3></div>
        <div className="card-body">
          <DetailList items={[
            { label: 'Farm code', value: farm.farmCode },
            { label: 'Farm name', value: farm.farmName },
            { label: 'Status', value: <Badge value={farm.status} /> },
            { label: 'Address', value: farm.location },
            { label: 'District', value: farm.district },
            { label: 'State', value: farm.state },
            { label: 'Contact person', value: farm.contactPerson },
            { label: 'Contact phone', value: farm.contactPhone },
          ]} />
        </div>
      </div>
      <div className="grid cols-21 mt">
        <div className="card">
          <div className="card-head"><h3>Sheds</h3></div>
          <div className="card-body flush mt">
            <DataTable columns={shedCols} rows={sheds} error={errors.sheds} loading={loading} pageSize={10} emptyTitle="No sheds in this farm" emptyText="Add sheds from Shed Management." />
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h3>Egg stock</h3></div>
          <div className="card-body">
            {errors.stock ? <ErrorState error={errors.stock} compact /> : stock.length === 0 ? (
              <EmptyState compact title="No egg stock" text="This farm has no stock rows. Stock is created when egg production is recorded." />
            ) : (
              stock.map((s) => (
                <div className="kv" key={s.id}><span>Grade {s.gradeCode}</span><span>{fmtNum(s.quantity)} eggs</span></div>
              ))
            )}
          </div>
        </div>
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Flocks</h3></div>
        <div className="card-body flush mt">
          <DataTable columns={flockCols} rows={flocks} error={errors.flocks} loading={loading} emptyTitle="No flocks in this farm" />
        </div>
      </div>
      <CrudDialogs crud={crud} fields={farmFields} />
    </>
  );
}
