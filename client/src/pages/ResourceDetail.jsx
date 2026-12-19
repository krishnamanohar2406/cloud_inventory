import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge.jsx';
import { changeResourceStatus, getResource } from '../services/api.js';

const STATUSES = ['running', 'stopped', 'maintenance', 'decommissioned'];

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

const formatCost = (value) => Number(value || 0).toLocaleString(undefined, {
  maximumFractionDigits: 2,
});

function DetailField({ label, children }) {
  return (
    <div className="detail-field">
      <dt>{label}</dt>
      <dd>{children || '—'}</dd>
    </div>
  );
}

function ResourceDetail() {
  const { id } = useParams();
  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [statusError, setStatusError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [pendingStatus, setPendingStatus] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');

    getResource(id)
      .then(({ data }) => {
        if (active) setResource(data.data);
      })
      .catch((requestError) => {
        if (active) setLoadError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleStatusChange = async (event) => {
    const nextStatus = event.target.value;
    setPendingStatus(nextStatus);
    setUpdatingStatus(true);
    setStatusError('');
    setStatusMessage('');

    try {
      const { data } = await changeResourceStatus(id, nextStatus);
      setResource(data.data);
      setStatusMessage('Resource status updated.');
    } catch (requestError) {
      setStatusError(requestError.message);
    } finally {
      setPendingStatus('');
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return <section className="page resource-detail-state" role="status">Loading resource…</section>;
  }

  if (loadError || !resource) {
    return (
      <section className="page">
        <Link className="back-link" to="/resources">← Back to resources</Link>
        <div className="form-message form-message-error" role="alert">
          {loadError || 'Resource not found'}
        </div>
      </section>
    );
  }

  const history = [...(resource.statusHistory || [])].reverse();

  return (
    <section className="page resource-detail-page">
      <Link className="back-link" to="/resources">← Back to resources</Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">RESOURCE DETAILS</p>
          <h1>{resource.name}</h1>
          <p className="page-description">{resource.type} · {resource.provider}</p>
        </div>
        <Link className="button button-secondary" to={`/resources/${id}/edit`}>Edit resource</Link>
      </div>

      <section className="detail-status-panel" aria-label="Resource status">
        <div className="detail-status-current">
          <span className="detail-section-label">Current status</span>
          <StatusBadge status={resource.status} />
        </div>
        <label className="status-change-control">
          <span>Change status</span>
          <select
            value={pendingStatus || resource.status}
            onChange={handleStatusChange}
            disabled={updatingStatus}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </section>

      {statusError && <div className="form-message form-message-error" role="alert">{statusError}</div>}
      {statusMessage && <div className="resource-success" role="status">{statusMessage}</div>}

      <div className="resource-detail-grid">
        <section className="dashboard-card detail-card">
          <div className="dashboard-card-heading">
            <div>
              <h2>Resource information</h2>
              <p>Configuration and ownership details</p>
            </div>
          </div>
          <dl className="detail-fields">
            <DetailField label="Name">{resource.name}</DetailField>
            <DetailField label="Resource type">{resource.type}</DetailField>
            <DetailField label="Environment">{resource.environment}</DetailField>
            <DetailField label="Provider">{resource.provider}</DetailField>
            <DetailField label="Region">{resource.region}</DetailField>
            <DetailField label="Owner">{resource.owner}</DetailField>
            <DetailField label="Monthly cost">{formatCost(resource.monthlyCost)}</DetailField>
            <DetailField label="Resource ID">{resource._id}</DetailField>
            <DetailField label="Tags">
              {resource.tags?.length ? (
                <span className="detail-tags">
                  {resource.tags.map((tag, index) => <span className="detail-tag" key={`${tag}-${index}`}>{tag}</span>)}
                </span>
              ) : '—'}
            </DetailField>
            <DetailField label="Created">{formatDate(resource.createdAt)}</DetailField>
            <DetailField label="Last updated">{formatDate(resource.updatedAt)}</DetailField>
          </dl>
        </section>

        <section className="dashboard-card history-card">
          <div className="dashboard-card-heading">
            <div>
              <h2>Status history</h2>
              <p>Recorded status changes</p>
            </div>
          </div>
          {history.length === 0 ? (
            <div className="history-empty">No status changes recorded.</div>
          ) : (
            <ol className="status-timeline">
              {history.map((entry, index) => (
                <li className="timeline-entry" key={`${entry.status}-${entry.changedAt}-${index}`}>
                  <span className={`timeline-marker timeline-marker-${entry.status}`} aria-hidden="true" />
                  <div className="timeline-content">
                    <StatusBadge status={entry.status} />
                    <time dateTime={entry.changedAt}>{formatDate(entry.changedAt)}</time>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </section>
  );
}

export default ResourceDetail;
