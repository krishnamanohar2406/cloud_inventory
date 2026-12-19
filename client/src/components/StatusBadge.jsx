const STATUS_LABELS = {
  running: 'Running',
  stopped: 'Stopped',
  maintenance: 'Maintenance',
  decommissioned: 'Decommissioned',
};

function StatusBadge({ status }) {
  const label = STATUS_LABELS[status] || status || 'Unknown';

  return (
    <span className={`status-badge status-${status || 'unknown'}`}>
      <span className="status-dot" aria-hidden="true" />
      {label}
    </span>
  );
}

export default StatusBadge;
