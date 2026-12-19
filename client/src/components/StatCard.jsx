function StatCard({ label, value, detail, accent = 'blue', suffix }) {
  return (
    <article className={`stat-card stat-card-${accent}`}>
      <div className="stat-card-top">
        <span className="stat-card-label">{label}</span>
        <span className="stat-card-indicator" aria-hidden="true" />
      </div>
      <div className="stat-card-value">
        <strong>{value}</strong>
        {suffix && <span>{suffix}</span>}
      </div>
      <p className="stat-card-detail">{detail}</p>
    </article>
  );
}

export default StatCard;
