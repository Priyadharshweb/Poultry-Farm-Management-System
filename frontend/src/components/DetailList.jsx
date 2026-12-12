export default function DetailList({ items, columns = 3 }) {
  return (
    <dl className={`detail detail-grid ${columns === 2 ? 'two' : ''}`} style={{ margin: 0 }}>
      {items.map((it) => (
        <div key={it.label}>
          <dt>{it.label}</dt>
          <dd>{it.value === null || it.value === undefined || it.value === '' ? '—' : it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
