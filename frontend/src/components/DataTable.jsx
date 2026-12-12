import { useMemo, useState, useEffect } from 'react';
import { ArrowUp, ArrowDown, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { Loading, EmptyState, ErrorState } from './States';
import { downloadCsv } from '../utils/csv';

/**
 * columns: [{ key, header, accessor?(row), render?(row), sortable?, align?:'right', csv?(row) }]
 * `actions(row)` renders the trailing action cell. Tables stack into cards on phones.
 */
export default function DataTable({
  columns, rows, rowKey = 'id', loading, error, onRetry, emptyTitle, emptyText, emptyAction,
  pageSize = 10, actions, onRowClick, exportName, footerLeft, defaultSort, totalRow,
}) {
  const [sort, setSort] = useState(defaultSort || null);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(pageSize);

  useEffect(() => setPage(0), [rows, size]);

  const get = (c, r) => (c.accessor ? c.accessor(r) : r[c.key]);
  const sorted = useMemo(() => {
    if (!rows) return [];
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return rows;
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = get(col, a);
      const y = get(col, b);
      if (x === y) return 0;
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
      return String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' }) * dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, sort, columns]);

  const pages = Math.max(1, Math.ceil(sorted.length / size));
  const cur = Math.min(page, pages - 1);
  const visible = sorted.slice(cur * size, cur * size + size);

  const toggleSort = (c) => {
    if (!c.sortable) return;
    setSort((s) => (s?.key === c.key ? (s.dir === 'asc' ? { key: c.key, dir: 'desc' } : null) : { key: c.key, dir: 'asc' }));
  };

  const exportCsv = () => {
    const cols = columns.filter((c) => c.csv !== false);
    downloadCsv(
      exportName,
      cols.map((c) => (typeof c.header === 'string' ? c.header : c.key)),
      sorted.map((r) => cols.map((c) => (c.csv ? c.csv(r) : get(c, r)))),
    );
  };

  if (loading && !rows?.length) return <Loading />;
  if (error && !rows?.length) return <ErrorState error={error} onRetry={onRetry} />;
  if (!rows || rows.length === 0) {
    return <EmptyState title={emptyTitle || 'No records found'} text={emptyText} action={emptyAction} />;
  }

  return (
    <>
      <div className="table-wrap">
        <table className="table stackable">
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`${c.sortable ? 'sortable' : ''} ${c.align === 'right' ? 'num' : ''}`}
                  onClick={() => toggleSort(c)}
                  aria-sort={sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  <span className="sort">
                    {c.header}
                    {sort?.key === c.key && (sort.dir === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}
                  </span>
                </th>
              ))}
              {actions && <th className="actions"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {visible.map((r, i) => (
              <tr
                key={r[rowKey] ?? i}
                className={onRowClick ? 'clickable' : ''}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
              >
                {columns.map((c) => (
                  <td key={c.key} data-label={typeof c.header === 'string' ? c.header : ''} className={c.align === 'right' ? 'num' : ''}>
                    <div className="cell-content">{c.render ? c.render(r) : (get(c, r) ?? '—')}</div>
                  </td>
                ))}
                {actions && (
                  <td className="actions" onClick={(e) => e.stopPropagation()}>{actions(r)}</td>
                )}
              </tr>
            ))}
            {totalRow && (
              <tr className="total-row">
                {columns.map((c, i) => (
                  <td key={c.key} className={c.align === 'right' ? 'num' : ''} data-label={typeof c.header === 'string' ? c.header : ''}>
                    {i === 0 ? 'Total' : totalRow[c.key] ?? ''}
                  </td>
                ))}
                {actions && <td />}
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="table-foot">
        <span>
          {footerLeft || `Showing ${cur * size + 1}–${Math.min(sorted.length, cur * size + size)} of ${sorted.length}`}
        </span>
        <div className="pager">
          {exportName && (
            <button className="btn btn-sm" onClick={exportCsv}><Download size={14} /> Export CSV</button>
          )}
          <select className="select" value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label="Rows per page">
            {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n} / page</option>)}
          </select>
          <button className="icon-btn" disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
          <span>{cur + 1} / {pages}</span>
          <button className="icon-btn" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
        </div>
      </div>
    </>
  );
}
