import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import FilterBar from '../components/FilterBar.jsx';
import Pagination from '../components/Pagination.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import useResources from '../hooks/useResources.js';

const FILTER_KEYS = ['search', 'environment', 'status', 'provider', 'sort', 'page', 'limit'];

function ResourceList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [resourceToDelete, setResourceToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const queryString = searchParams.toString();
  const filters = useMemo(() => {
    const currentParams = new URLSearchParams(queryString);
    return FILTER_KEYS.reduce((result, key) => {
      const value = currentParams.get(key);
      if (value !== null) result[key] = value;
      return result;
    }, {});
  }, [queryString]);
  const requestParams = useMemo(() => ({
    ...filters,
    page: Number(filters.page || 1),
    limit: Number(filters.limit || 10),
  }), [filters]);
  const {
    resources,
    page,
    limit,
    total,
    totalPages,
    loading,
    error,
    removeResource,
    retry,
  } = useResources(requestParams);

  useEffect(() => {
    const message = location.state?.successMessage;
    if (!message) return;

    setSuccessMessage(message);
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location.pathname, location.search, location.state, navigate]);

  const updateFilters = useCallback((updates, { replace = false } = {}) => {
    const nextParams = new URLSearchParams(queryString);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) {
        nextParams.delete(key);
      } else {
        nextParams.set(key, String(value));
      }
    });
    setSearchParams(nextParams, { replace });
  }, [queryString, setSearchParams]);

  const changePage = (nextPage) => updateFilters({ page: nextPage });

  const clearFilters = () => {
    const nextParams = new URLSearchParams();
    if (filters.limit) nextParams.set('limit', filters.limit);
    setSearchParams(nextParams, { replace: true });
  };

  const confirmDelete = async () => {
    if (!resourceToDelete) return;

    setDeleting(true);
    setDeleteError('');
    try {
      await removeResource(resourceToDelete._id);
      setResourceToDelete(null);
      if (page > 1 && resources.length === 1) {
        changePage(page - 1);
      }
    } catch (requestError) {
      setDeleteError(requestError.message);
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(
    filters.search || filters.environment || filters.status || filters.provider,
  );

  return (
    <section className="page resource-list-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">INVENTORY</p>
          <h1>Resources</h1>
          <p className="page-description">Search, filter, and manage your cloud resources.</p>
        </div>
        <Link className="button button-primary" to="/resources/new">Add resource</Link>
      </div>

      <FilterBar filters={filters} onChange={updateFilters} />

      {successMessage && (
        <div className="resource-success" role="status">
          <span>{successMessage}</span>
          <button
            className="text-button"
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSuccessMessage('')}
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="resource-alert" role="alert">
          <span>{error}</span>
          <button className="text-button" type="button" onClick={retry}>Try again</button>
        </div>
      )}

      <div className="resource-table-card">
        {loading ? (
          <div className="resource-state" role="status">Loading resources…</div>
        ) : error && resources.length === 0 ? (
          <div className="resource-state">
            <h2>Resources could not be loaded</h2>
            <p>Check your connection and try again.</p>
            <button className="button button-secondary" type="button" onClick={retry}>Retry</button>
          </div>
        ) : resources.length === 0 ? (
          <div className="resource-state">
            <div className="placeholder-icon" aria-hidden="true">▤</div>
            <h2>{hasActiveFilters ? 'No matching resources' : 'No resources yet'}</h2>
            <p>
              {hasActiveFilters
                ? 'Try changing or clearing the filters to see more results.'
                : 'Add your first cloud resource to start tracking ownership and spend.'}
            </p>
            {hasActiveFilters ? (
              <button className="text-button" type="button" onClick={clearFilters}>Clear filters</button>
            ) : (
              <Link className="button button-primary" to="/resources/new">Add resource</Link>
            )}
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="resource-table">
                <thead>
                  <tr>
                    <th scope="col">Resource</th>
                    <th scope="col">Environment</th>
                    <th scope="col">Provider</th>
                    <th scope="col">Owner</th>
                    <th scope="col">Monthly cost</th>
                    <th scope="col">Status</th>
                    <th scope="col"><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {resources.map((resource) => (
                    <tr key={resource._id}>
                      <td>
                        <Link className="resource-name" to={`/resources/${resource._id}`}>
                          {resource.name}
                        </Link>
                        <span className="resource-type">{resource.type}</span>
                      </td>
                      <td><span className="table-secondary">{resource.environment}</span></td>
                      <td><span className="provider-label">{resource.provider}</span></td>
                      <td><span className="table-secondary">{resource.owner || '—'}</span></td>
                      <td className="cost-cell">
                        {Number(resource.monthlyCost).toLocaleString(undefined, {
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td><StatusBadge status={resource.status} /></td>
                      <td>
                        <div className="row-actions">
                          <Link
                            className="row-action"
                            to={`/resources/${resource._id}/edit`}
                            aria-label={`Edit ${resource.name}`}
                          >
                            Edit
                          </Link>
                          <button
                            className="row-action row-action-danger"
                            type="button"
                            onClick={() => {
                              setDeleteError('');
                              setResourceToDelete(resource);
                            }}
                            aria-label={`Delete ${resource.name}`}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span className="results-count">
                Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
              </span>
              <Pagination page={page} totalPages={totalPages} onChange={changePage} />
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(resourceToDelete)}
        title="Delete resource?"
        message={resourceToDelete
          ? `This will permanently remove “${resourceToDelete.name}” from your inventory.`
          : ''}
        error={deleteError}
        confirmLabel={deleting ? 'Deleting…' : 'Delete resource'}
        busy={deleting}
        onCancel={() => {
          setDeleteError('');
          setResourceToDelete(null);
        }}
        onConfirm={confirmDelete}
      />
    </section>
  );
}

export default ResourceList;
