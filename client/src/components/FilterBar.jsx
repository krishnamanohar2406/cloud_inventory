import { useEffect, useState } from 'react';

function FilterBar({ filters, onChange }) {
  const [searchValue, setSearchValue] = useState(filters.search || '');

  useEffect(() => {
    setSearchValue(filters.search || '');
  }, [filters.search]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      if (searchValue !== (filters.search || '')) {
        onChange({ search: searchValue, page: null }, { replace: true });
      }
    }, 400);

    return () => window.clearTimeout(timeoutId);
  }, [filters.search, onChange, searchValue]);

  const updateFilter = (key, value) => onChange({ [key]: value, page: null });

  return (
    <div className="filter-bar" role="search" aria-label="Filter resources">
      <label className="filter-search">
        <span className="visually-hidden">Search by resource, owner, or tag</span>
        <span className="search-icon" aria-hidden="true">⌕</span>
        <input
          type="search"
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          placeholder="Search resources, owners, tags"
        />
      </label>

      <label className="filter-control">
        <span className="visually-hidden">Environment</span>
        <select
          value={filters.environment || ''}
          onChange={(event) => updateFilter('environment', event.target.value)}
        >
          <option value="">All environments</option>
          <option value="dev">Development</option>
          <option value="staging">Staging</option>
          <option value="production">Production</option>
        </select>
      </label>

      <label className="filter-control">
        <span className="visually-hidden">Status</span>
        <select
          value={filters.status || ''}
          onChange={(event) => updateFilter('status', event.target.value)}
        >
          <option value="">All statuses</option>
          <option value="running">Running</option>
          <option value="stopped">Stopped</option>
          <option value="maintenance">Maintenance</option>
          <option value="decommissioned">Decommissioned</option>
        </select>
      </label>

      <label className="filter-control">
        <span className="visually-hidden">Provider</span>
        <select
          value={filters.provider || ''}
          onChange={(event) => updateFilter('provider', event.target.value)}
        >
          <option value="">All providers</option>
          <option value="AWS">AWS</option>
          <option value="Azure">Azure</option>
          <option value="GCP">GCP</option>
          <option value="Other">Other</option>
        </select>
      </label>

      <label className="filter-control filter-sort">
        <span className="visually-hidden">Sort resources</span>
        <select
          value={filters.sort || '-createdAt'}
          onChange={(event) => updateFilter('sort', event.target.value)}
        >
          <option value="-createdAt">Newest first</option>
          <option value="name">Name A–Z</option>
          <option value="-monthlyCost">Cost: high to low</option>
          <option value="monthlyCost">Cost: low to high</option>
          <option value="status">Status</option>
        </select>
      </label>
    </div>
  );
}

export default FilterBar;
