import { RefreshCw, ExternalLink, CheckCircle2, XCircle } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DetailList from '../../components/DetailList';
import Badge from '../../components/Badge';
import { Loading, ErrorState, Banner } from '../../components/States';
import { useApi } from '../../hooks/useApi';
import { healthApi, API_BASE_URL } from '../../api';

const CAPS = [
  ['Farms', 'Create · Read · Update · Delete'], ['Sheds', 'Create · Read · Update · Delete'], ['Flocks', 'Create · Read · Update · Delete'],
  ['Breeds', 'Create · Read · Update · Delete'], ['Feed types', 'Create · Read · Update · Delete'], ['Feed issues', 'Create · Read · Update · Delete'],
  ['Mortality', 'Create · Read · Update · Delete'], ['Vaccinations', 'Create · Read · Update · Delete, plus upcoming and overdue lists'],
  ['Egg production', 'Create · Read · Update · Delete'], ['Egg stock', 'Read only (changed by egg production)'], ['Egg grades', 'Create · Read · Update · Delete (used here for prices)'],
  ['Bird sales', 'Create · Read · Update · Delete'], ['Feed purchase orders', 'Create · Read · Update · Delete (statuses Created, Approved, Cancelled)'],
  ['Suppliers', 'List · create · edit (no delete)'],
];

export default function Settings() {
  const { data, loading, error, reload } = useApi(() => healthApi.db(), []);
  const origin = API_BASE_URL.replace(/\/api$/, '');
  return (
    <>
      <PageHeader title="Settings" subtitle="Connection details and what the backend supports." />
      <div className="card">
        <div className="card-head"><h3>Backend connection</h3><button className="btn btn-sm" onClick={reload} disabled={loading}><RefreshCw size={14} /> Test connection</button></div>
        <div className="card-body">
          <div className="kv"><span>API base URL</span><span>{API_BASE_URL}</span></div>
          <div className="kv"><span>Configured with</span><span>VITE_API_BASE_URL in .env</span></div>
          {loading && !data ? <Loading label="Contacting backend…" /> : error ? <div className="mt"><ErrorState error={error} onRetry={reload} compact /></div> : data && (
            <div className="mt">
              <Banner icon={CheckCircle2} title={`Backend is ${data.status}.`}>Connected to the Oracle schema below.</Banner>
              <DetailList items={[
                ...(data.schemaUser ? [{ label: 'Schema user', value: data.schemaUser }, { label: 'Container', value: data.container }, { label: 'Tables', value: data.tables }] : []),
                { label: 'Farms', value: data.farms }, { label: 'Sheds', value: data.sheds }, { label: 'Flocks', value: data.flocks },
              ]} />
            </div>
          )}
          <p className="mt"><a href={`${origin}/swagger-ui.html`} target="_blank" rel="noreferrer">Open the backend's Swagger UI <ExternalLink size={13} style={{ verticalAlign: -2 }} /></a></p>
        </div>
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Backend capabilities used by this app</h3></div>
        <div className="card-body">
          {CAPS.map(([m, c]) => <div className="kv" key={m}><span>{m}</span><span style={{ textAlign: 'right' }}>{c}</span></div>)}
        </div>
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Not available in the backend</h3></div>
        <div className="card-body">
          <p className="muted">Supplier delete · egg stock history · egg sales · flock weights and FCR · feed stock · goods receipts, invoices and payments · mortality alerts · audit log · vaccination template schedule.</p>
        </div>
      </div>
    </>
  );
}
