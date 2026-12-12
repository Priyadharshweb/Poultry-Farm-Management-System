export default function StatCard({ icon: Icon, label, value, note, tone = '', loading }) {
  return (
    <div className={`card stat ${loading ? 'loading' : ''}`}>
      <div className={`stat-icon ${tone}`}>{Icon && <Icon size={21} />}</div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{loading ? '0' : value}</div>
        {note && !loading && <div className="stat-note">{note}</div>}
      </div>
    </div>
  );
}
