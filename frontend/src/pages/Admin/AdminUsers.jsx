import { useCallback, useMemo, useState } from 'react';
import { Check, X, UserCheck, ArrowRightLeft, History } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Badge from '../../components/Badge';
import Modal, { ConfirmDialog } from '../../components/Modal';
import { Banner, Loading, ErrorState } from '../../components/States';
import { useApi, useMulti } from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { adminApi } from '../../api';
import { fmtDate } from '../../utils/format';

const STATUS_TONE = { PENDING: 'amber', APPROVED: 'green', REJECTED: 'red' };
const ROLE_LABEL = { ADMIN: 'Admin', FARM_MANAGER: 'Farm Manager', STAFF: 'Staff' };

/** Ownership history of one farm (newest first). */
function FarmHistory({ farm, onClose }) {
  const { data, loading, error, reload } = useApi(() => adminApi.farmHistory(farm.id), [farm.id]);
  return (
    <Modal title={`Ownership history – ${farm.farmName}`} size="wide" onClose={onClose}
      footer={<button className="btn" onClick={onClose}>Close</button>}>
      {loading && !data && <Loading label="Loading history…" />}
      {error && <ErrorState error={error} compact onRetry={reload} />}
      {data && data.length === 0 && <p className="muted">No ownership changes have been recorded for this farm yet.</p>}
      {data && data.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>When</th><th>Change</th><th>From</th><th>To</th><th>By</th><th>Reason</th></tr></thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id}>
                  <td>{e.changedAt ? fmtDate(e.changedAt.slice(0, 10)) : '—'}</td>
                  <td><Badge tone={e.action === 'TRANSFER' ? 'amber' : 'green'}>{e.action}</Badge></td>
                  <td>{e.fromUsername || '—'}</td>
                  <td>{e.toUsername}</td>
                  <td>{e.changedByUsername}</td>
                  <td>{e.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

/** Administration: approve sign-ups, give an owner-less farm or supplier to ONE Farm Manager, transfer farms. */
export default function AdminUsers() {
  const toast = useToast();
  const { data, errors, loading, reload } = useMulti({
    users: () => adminApi.users(),
    farms: () => adminApi.farms(),
    suppliers: () => adminApi.suppliers(),
  }, []);
  const users = data.users || [];
  const farms = data.farms || [];
  const suppliers = data.suppliers || [];
  const [filter, setFilter] = useState('PENDING');
  const [rejecting, setRejecting] = useState(null);
  const [choice, setChoice] = useState({});          // 'f<farmId>' / 's<supplierId>' -> chosen userId
  const [busy, setBusy] = useState(null);
  const [transfer, setTransfer] = useState(null);    // { farm, newOwnerId, reason }
  const [history, setHistory] = useState(null);
  // Modal re-focuses itself whenever onClose changes identity, so these MUST be stable (or typing in a field loses focus).
  const closeTransfer = useCallback(() => setTransfer(null), []);
  const closeHistory = useCallback(() => setHistory(null), []);
  const closeReject = useCallback(() => setRejecting(null), []);

  const pending = users.filter((u) => u.approvalStatus === 'PENDING').length;
  const managers = useMemo(
    () => users.filter((u) => u.role === 'FARM_MANAGER' && u.approvalStatus === 'APPROVED' && u.enabled),
    [users],
  );
  const shown = useMemo(() => users.filter((u) => !filter || u.approvalStatus === filter), [users, filter]);

  const run = async (key, fn, okMessage) => {
    setBusy(key);
    try {
      await fn();
      toast.success(okMessage);
      reload();
      return true;
    } catch (e) {
      toast.error(e.message);
      reload();                                   // a conflict usually means the screen is out of date
      return false;
    } finally {
      setBusy(null);
    }
  };

  const picker = (key, label, onAssign) => (
    <div className="row" style={{ gap: 8 }}>
      <select className="select" aria-label={label} value={choice[key] || ''}
        onChange={(e) => setChoice((c) => ({ ...c, [key]: e.target.value }))}>
        <option value="">Select manager…</option>
        {managers.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.username})</option>)}
      </select>
      <button className="btn btn-sm btn-primary" disabled={!choice[key] || busy === key} onClick={onAssign}>
        <UserCheck size={14} /> Assign
      </button>
    </div>
  );

  const userCols = [
    { key: 'fullName', header: 'Name', sortable: true, render: (u) => (<><div className="cell-main">{u.fullName}</div><div className="cell-sub">{u.username}</div></>) },
    { key: 'email', header: 'Contact', render: (u) => (<><div>{u.email}</div><div className="cell-sub">{u.phone || '—'}</div></>) },
    { key: 'requestedFarmName', header: 'Requested farm', render: (u) => u.requestedFarmName || '—' },
    { key: 'role', header: 'Role', render: (u) => <Badge tone="blue">{ROLE_LABEL[u.role] || u.role}</Badge> },
    { key: 'approvalStatus', header: 'Status', render: (u) => <Badge tone={STATUS_TONE[u.approvalStatus] || 'gray'}>{u.approvalStatus}</Badge> },
    { key: 'farmCount', header: 'Farms', align: 'right', sortable: true },
    { key: 'createdAt', header: 'Registered', sortable: true, render: (u) => (u.createdAt ? fmtDate(u.createdAt.slice(0, 10)) : '—') },
  ];

  const owner = (r) => (r.ownerId
    ? (<><div className="cell-main">{r.ownerName}</div><div className="cell-sub">{r.ownerUsername}</div></>)
    : <Badge tone="amber">Not assigned</Badge>);

  const farmCols = [
    { key: 'farmCode', header: 'Farm', sortable: true, render: (f) => (<><div className="cell-main">{f.farmName}</div><div className="cell-sub">{f.farmCode}</div></>) },
    { key: 'ownerUsername', header: 'Owner', render: owner },
    { key: 'assign', header: 'Ownership', render: (f) => (f.ownerId
      ? (
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm" onClick={() => setTransfer({ farm: f, newOwnerId: '', reason: '' })}>
            <ArrowRightLeft size={14} /> Transfer
          </button>
          <button className="btn btn-sm" onClick={() => setHistory(f)}><History size={14} /> History</button>
        </div>
      )
      : picker(`f${f.id}`, `Farm manager for ${f.farmName}`,
        () => run(`f${f.id}`, () => adminApi.assignFarm(f.id, Number(choice[`f${f.id}`])), `${f.farmName} assigned`))) },
  ];

  const supplierCols = [
    { key: 'supplierCode', header: 'Supplier', sortable: true, render: (s) => (<><div className="cell-main">{s.supplierName}</div><div className="cell-sub">{s.supplierCode}</div></>) },
    { key: 'ownerUsername', header: 'Owner', render: owner },
    { key: 'assign', header: 'Assign to', render: (s) => (s.ownerId
      ? <span className="muted">One owner per supplier</span>
      : picker(`s${s.id}`, `Farm manager for supplier ${s.supplierName}`,
        () => run(`s${s.id}`, () => adminApi.assignSupplier(s.id, Number(choice[`s${s.id}`])), `${s.supplierName} assigned`))) },
  ];

  const transferTargets = transfer ? managers.filter((m) => m.id !== transfer.farm.ownerId) : [];
  const submitTransfer = async () => {
    const t = transfer;
    const ok = await run(`t${t.farm.id}`, () => adminApi.transferFarm(t.farm.id, {
      newOwnerId: Number(t.newOwnerId), expectedCurrentOwnerId: t.farm.ownerId, reason: t.reason.trim() || null,
    }), `${t.farm.farmName} transferred`);
    if (ok) setTransfer(null);
  };

  return (
    <>
      <PageHeader title="Users & Farm Owners" subtitle="Approve new Farm Managers and manage ownership. A farm or supplier has exactly one owner at any time." />
      {pending > 0 && <Banner tone="warn" title={`${pending} account${pending > 1 ? 's' : ''} awaiting approval.`}>Review them below.</Banner>}

      <div className="card">
        <div className="card-head">
          <h3>Accounts</h3>
          <select className="select" style={{ width: 'auto' }} value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
            <option value="PENDING">Awaiting approval</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="">All accounts</option>
          </select>
        </div>
        <div className="card-body flush">
          <DataTable columns={userCols} rows={shown} loading={loading} error={errors.users} onRetry={reload}
            emptyTitle={filter === 'PENDING' ? 'No accounts are waiting for approval' : 'No accounts match'}
            actions={(u) => (u.approvalStatus === 'PENDING' ? (
              <>
                <button className="btn btn-sm btn-primary" disabled={busy === `u${u.id}`}
                  onClick={() => run(`u${u.id}`, () => adminApi.approve(u.id), `${u.username} approved`)}><Check size={14} /> Approve</button>
                <button className="btn btn-sm" disabled={busy === `u${u.id}`} onClick={() => setRejecting(u)}><X size={14} /> Reject</button>
              </>
            ) : null)}
          />
        </div>
      </div>

      <div className="card mt">
        <div className="card-head"><h3>Farm ownership</h3><span className="sub">A farm without an owner is visible only to Admins until assigned.</span></div>
        <div className="card-body flush">
          <DataTable columns={farmCols} rows={farms} loading={loading} error={errors.farms} onRetry={reload} emptyTitle="No farms exist yet" />
        </div>
      </div>

      <div className="card mt">
        <div className="card-head"><h3>Supplier ownership</h3><span className="sub">Suppliers are private to their owner; purchase orders can only join a farm and supplier of the same manager.</span></div>
        <div className="card-body flush">
          <DataTable columns={supplierCols} rows={suppliers} loading={loading} error={errors.suppliers} onRetry={reload} emptyTitle="No suppliers exist yet" />
        </div>
      </div>

      {rejecting && (
        <ConfirmDialog
          title="Reject this sign-up?" danger confirmLabel="Reject"
          message={<p><strong>{rejecting.fullName}</strong> ({rejecting.username}) will not be able to sign in.</p>}
          onConfirm={() => run(`u${rejecting.id}`, () => adminApi.reject(rejecting.id), `${rejecting.username} rejected`)}
          onClose={closeReject}
        />
      )}

      {transfer && (
        <Modal title={`Transfer ${transfer.farm.farmName}`} onClose={closeTransfer}
          footer={(
            <>
              <button className="btn" onClick={closeTransfer}>Cancel</button>
              <button className="btn btn-primary" disabled={!transfer.newOwnerId || busy === `t${transfer.farm.id}`} onClick={submitTransfer}>
                <ArrowRightLeft size={14} /> Transfer farm
              </button>
            </>
          )}>
          <p>Current owner: <strong>{transfer.farm.ownerName}</strong> ({transfer.farm.ownerUsername})</p>
          <div className="field mt-s">
            <label htmlFor="transfer-to">New owner</label>
            <select id="transfer-to" className="select" value={transfer.newOwnerId}
              onChange={(e) => setTransfer({ ...transfer, newOwnerId: e.target.value })}>
              <option value="">Select an approved Farm Manager…</option>
              {transferTargets.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.username})</option>)}
            </select>
          </div>
          <div className="field mt-s">
            <label htmlFor="transfer-reason">Reason (optional)</label>
            <textarea id="transfer-reason" className="textarea" maxLength={500} rows={2} value={transfer.reason}
              onChange={(e) => setTransfer({ ...transfer, reason: e.target.value })} />
          </div>
          <Banner tone="warn" title="What happens.">
            The farm and everything recorded under it (sheds, flocks, feed, mortality, vaccination, egg and sales records)
            move to the new owner at once, and the previous owner loses access. The farm never has two owners.
            Existing purchase orders keep their original supplier as history; the new owner uses their own suppliers for new orders.
            The change is recorded in the ownership history.
          </Banner>
        </Modal>
      )}
      {history && <FarmHistory farm={history} onClose={closeHistory} />}
    </>
  );
}
