import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { getResourceSummary } from '../services/api.js';

const STATUS_COLORS = {
  running: '#36a36b',
  stopped: '#8b98ad',
  maintenance: '#e0a13d',
  decommissioned: '#d65c5c',
};

const STATUS_LABELS = {
  running: 'Running',
  stopped: 'Stopped',
  maintenance: 'Maintenance',
  decommissioned: 'Decommissioned',
};

const formatNumber = (value) => Number(value || 0).toLocaleString(undefined, {
  maximumFractionDigits: 2,
});

function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    getResourceSummary()
      .then(({ data }) => {
        if (active) setSummary(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retry = () => setReloadKey((key) => key + 1);
  const runningCount = summary?.countByStatus
    ?.find((item) => item.status === 'running')?.count || 0;
  const statusData = (summary?.countByStatus || []).map((item) => ({
    ...item,
    label: STATUS_LABELS[item.status] || item.status,
  }));
  const topResources = summary?.top5MostExpensive || [];

  return (
    <section className="page dashboard-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Dashboard</h1>
          <p className="page-description">A clear view of your cloud footprint and monthly spend.</p>
        </div>
        <Link className="button button-primary" to="/resources/new">Add resource</Link>
      </div>

      {error && (
        <div className="dashboard-error" role="alert">
          <span>{error}</span>
          <button className="text-button" type="button" onClick={retry}>Try again</button>
        </div>
      )}

      {loading && !summary ? (
        <div className="dashboard-loading" role="status">Loading dashboard…</div>
      ) : error && !summary ? (
        <div className="dashboard-empty-error">
          <h2>Dashboard data could not be loaded</h2>
          <p>Check your connection and try again.</p>
          <button className="button button-secondary" type="button" onClick={retry}>Retry</button>
        </div>
      ) : (
        <>
          <div className="stat-grid">
            <StatCard
              label="Total resources"
              value={formatNumber(summary?.totalResources)}
              detail="Tracked in inventory"
              accent="blue"
            />
            <StatCard
              label="Total monthly cost"
              value={formatNumber(summary?.totalMonthlyCost)}
              detail="Excludes decommissioned resources"
              accent="violet"
              suffix="/ month"
            />
            <StatCard
              label="Running resources"
              value={formatNumber(runningCount)}
              detail="Currently marked as running"
              accent="green"
            />
          </div>

          <div className="dashboard-chart-grid">
            <section className="dashboard-card chart-card">
              <div className="dashboard-card-heading">
                <div>
                  <h2>Cost by environment</h2>
                  <p>Monthly costs for active resources</p>
                </div>
              </div>
              {(summary?.costByEnvironment || []).length === 0 ? (
                <div className="chart-empty">No cost data available yet.</div>
              ) : (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary.costByEnvironment}
                      margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                    >
                      <CartesianGrid stroke="#edf0f5" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="environment"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#78859a', fontSize: 11 }}
                        tickFormatter={(value) => value.charAt(0).toUpperCase() + value.slice(1)}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#8b96a8', fontSize: 10 }}
                        tickFormatter={formatNumber}
                      />
                      <Tooltip
                        formatter={(value) => [formatNumber(value), 'Monthly cost']}
                        labelFormatter={(value) => `Environment: ${value}`}
                        contentStyle={{
                          border: '1px solid #e8ecf3',
                          borderRadius: 9,
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="monthlyCost" name="Monthly cost" fill="#5278e8" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="dashboard-card chart-card">
              <div className="dashboard-card-heading">
                <div>
                  <h2>Resources by status</h2>
                  <p>Current inventory distribution</p>
                </div>
              </div>
              {statusData.length === 0 ? (
                <div className="chart-empty">No status data available yet.</div>
              ) : (
                <div className="chart-container status-chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="48%"
                        innerRadius={55}
                        outerRadius={83}
                        paddingAngle={3}
                      >
                        {statusData.map((item) => (
                          <Cell key={item.status} fill={STATUS_COLORS[item.status] || '#9ba6b7'} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name) => [value, name]}
                        contentStyle={{
                          border: '1px solid #e8ecf3',
                          borderRadius: 9,
                          fontSize: 12,
                        }}
                      />
                      <Legend
                        verticalAlign="bottom"
                        height={32}
                        iconType="circle"
                        iconSize={7}
                        formatter={(value) => <span className="chart-legend-label">{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          <section className="dashboard-card top-resources-card">
            <div className="dashboard-card-heading top-resources-heading">
              <div>
                <h2>Top 5 most expensive</h2>
                <p>Highest monthly cost among active resources</p>
              </div>
              <Link className="text-link" to="/resources">View all resources <span aria-hidden="true">→</span></Link>
            </div>
            {topResources.length === 0 ? (
              <div className="dashboard-table-empty">No resources to rank yet.</div>
            ) : (
              <div className="table-scroll">
                <table className="resource-table dashboard-top-table">
                  <thead>
                    <tr>
                      <th scope="col">Resource</th>
                      <th scope="col">Environment</th>
                      <th scope="col">Provider</th>
                      <th scope="col">Status</th>
                      <th scope="col">Monthly cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topResources.map((resource) => (
                      <tr key={resource._id}>
                        <td>
                          <Link className="resource-name" to={`/resources/${resource._id}`}>
                            {resource.name}
                          </Link>
                          <span className="resource-type">{resource.type}</span>
                        </td>
                        <td><span className="table-secondary">{resource.environment}</span></td>
                        <td><span className="provider-label">{resource.provider}</span></td>
                        <td><StatusBadge status={resource.status} /></td>
                        <td className="cost-cell">{formatNumber(resource.monthlyCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}

export default Dashboard;
