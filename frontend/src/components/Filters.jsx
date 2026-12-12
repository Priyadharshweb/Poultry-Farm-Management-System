import { Search } from 'lucide-react';

export function SearchFilter({ value, onChange, placeholder = 'Search…' }) {
  return (
    <div className="filter grow">
      <label>Search</label>
      <div className="search" style={{ minWidth: 0, maxWidth: 'none' }}>
        <Search size={16} />
        <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      </div>
    </div>
  );
}

export function SelectFilter({ label, value, onChange, options, all = 'All' }) {
  return (
    <div className="filter">
      <label>{label}</label>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

export function DateFilter({ label, value, onChange, max, min }) {
  return (
    <div className="filter">
      <label>{label}</label>
      <input className="input" type="date" value={value} onChange={(e) => onChange(e.target.value)} max={max} min={min} />
    </div>
  );
}

export function FilterBar({ children }) {
  return <div className="filters">{children}</div>;
}

/** case-insensitive "contains" across the given values */
export const matches = (q, ...vals) => {
  if (!q) return true;
  const s = q.trim().toLowerCase();
  return vals.some((v) => v !== null && v !== undefined && String(v).toLowerCase().includes(s));
};
