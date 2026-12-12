const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n) => String(n).padStart(2, '0');

/** yyyy-MM-dd in the browser's LOCAL timezone (toISOString() would shift the day in IST mornings). */
export function toISO(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const todayISO = () => toISO(new Date());

export function parseISO(s) {
  if (!s) return null;
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(iso, n) {
  const d = parseISO(iso) || new Date();
  d.setDate(d.getDate() + n);
  return toISO(d);
}
/** Inclusive list of ISO dates between two ISO dates. */
export function dateRange(fromISO, toISOStr) {
  const out = [];
  let cur = fromISO;
  let guard = 0;
  while (cur <= toISOStr && guard++ < 1000) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}
export function fmtDate(iso) {
  const d = parseISO(iso);
  if (!d) return '—';
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export function fmtShortDate(iso) {
  const d = parseISO(iso);
  if (!d) return '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
export const fmtNum = (n, digits = 0) =>
  n === null || n === undefined || n === '' || Number.isNaN(Number(n))
    ? '—'
    : Number(n).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const fmtPct = (n, digits = 1) => (n === null || n === undefined || n === '' ? '—' : `${fmtNum(n, digits)}%`);
export const fmtINR = (n, digits = 2) =>
  n === null || n === undefined || n === '' ? '—' : `₹${fmtNum(n, digits)}`;
export const fmtKg = (n, digits = 1) => (n === null || n === undefined ? '—' : `${fmtNum(n, digits)} kg`);

export function titleCase(s) {
  if (!s) return '—';
  return String(s).toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
export const sum = (arr, fn = (x) => x) => arr.reduce((a, x) => a + (Number(fn(x)) || 0), 0);
export function groupBy(arr, keyFn) {
  const m = new Map();
  arr.forEach((x) => {
    const k = keyFn(x);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  });
  return m;
}
export const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
