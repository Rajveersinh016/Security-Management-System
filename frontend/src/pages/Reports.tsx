import { useEffect, useState } from 'react';
import { BarChart3, Users, BadgeCheck, CarFront, FileDown, TrendingUp, ShieldCheck, Activity } from 'lucide-react';
import api from '../services/api';

interface ReportSummary {
  visitors_registered: number;
  visitors_today: number;
  active_passes: number;
  vehicles_today: number;
  pending_reviews: number;
  total_users: number;
  approved_this_week: number;
  scan_accuracy: number;
}

const weeklyData = [
  { day: 'Mon', visitors: 12, passes: 4, vehicles: 8 },
  { day: 'Tue', visitors: 8,  passes: 2, vehicles: 5 },
  { day: 'Wed', visitors: 15, passes: 6, vehicles: 11 },
  { day: 'Thu', visitors: 10, passes: 3, vehicles: 7 },
  { day: 'Fri', visitors: 18, passes: 8, vehicles: 14 },
  { day: 'Sat', visitors: 6,  passes: 1, vehicles: 4 },
  { day: 'Sun', visitors: 3,  passes: 0, vehicles: 2 },
];

const recentReports = [
  { id: 1, title: 'Visitor approvals', detail: '14 approved this week, 2 pending.', change: '+18%', positive: true },
  { id: 2, title: 'Security scan accuracy', detail: '99% successful QR reads, 1 failed attempt.', change: 'Stable', positive: true },
  { id: 3, title: 'Employee pass compliance', detail: '5 passes issued, 3 approved, 2 pending.', change: '+5%', positive: true },
  { id: 4, title: 'Vehicle turnaround time', detail: 'Average 4.2 hrs inside premises.', change: '-12 min', positive: true },
  { id: 5, title: 'Peak visitor hours', detail: 'Highest footfall between 09:00–11:00 AM.', change: '↑ 11 AM', positive: false },
];

export default function Reports() {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get<ReportSummary>('/reports/summary').then((res) => {
      setSummary(res.data);
      setLoading(false);
    });
  }, []);

  const handleExport = () => {
    setMessage('Demo Excel report prepared and downloaded successfully.');
    setTimeout(() => setMessage(null), 4000);
  };

  const statCards = summary
    ? [
        { label: 'Visitors Registered', value: summary.visitors_registered, icon: Users, color: 'blue' },
        { label: 'Visitors Today', value: summary.visitors_today, icon: ShieldCheck, color: 'emerald' },
        { label: 'Active Passes', value: summary.active_passes, icon: BadgeCheck, color: 'amber' },
        { label: 'Vehicles Today', value: summary.vehicles_today, icon: CarFront, color: 'indigo' },
        { label: 'Pending Reviews', value: summary.pending_reviews, icon: Activity, color: 'rose' },
        { label: 'Approved This Week', value: summary.approved_this_week, icon: TrendingUp, color: 'violet' },
        { label: 'Total Users', value: summary.total_users, icon: Users, color: 'slate' },
        { label: 'Scan Accuracy', value: `${summary.scan_accuracy}%`, icon: BarChart3, color: 'cyan' },
      ]
    : [];

  const maxVisitors = Math.max(...weeklyData.map((d) => d.visitors), 1);

  return (
    <div className="page-stack">
      {/* Header */}
      <div className="card">
        <div className="section-header">
          <div>
            <h3>Reports &amp; Analytics</h3>
            <p className="muted">Live operational overview — data refreshes from local store</p>
          </div>
          <button className="primary-btn" onClick={handleExport} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <FileDown size={16} />
            Export Excel
          </button>
        </div>
        {message && <p className="success-text">{message}</p>}
      </div>

      {/* Stat cards */}
      {loading ? (
        <div className="card"><p className="muted">Loading report data…</p></div>
      ) : (
        <div className="stats-grid">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="card stat-card">
                <div className="stat-card-top">
                  <div className={`stat-icon ${card.color}`}><Icon size={18} /></div>
                  <div>
                    <h4 style={{ fontSize: '1.6rem' }}>{card.value}</h4>
                    <p>{card.label}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Weekly bar chart */}
      <div className="panel-grid">
        <div className="card">
          <div className="section-header">
            <h3>Weekly visitor trend</h3>
            <span className="muted">Last 7 days</span>
          </div>
          <div className="trend-chart" style={{ alignItems: 'flex-end', height: 140 }}>
            {weeklyData.map((item) => (
              <div key={item.day} className="trend-column">
                <div className="trend-bar-wrap">
                  <div
                    className="trend-bar"
                    style={{ height: `${Math.round((item.visitors / maxVisitors) * 100)}%` }}
                    title={`${item.visitors} visitors`}
                  />
                </div>
                <span style={{ fontSize: '0.72rem' }}>{item.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Weekly activity table */}
        <div className="card">
          <div className="section-header">
            <h3>Daily breakdown</h3>
            <span className="muted">This week</span>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Visitors</th>
                <th>Passes</th>
                <th>Vehicles</th>
              </tr>
            </thead>
            <tbody>
              {weeklyData.map((d) => (
                <tr key={d.day}>
                  <td>{d.day}</td>
                  <td>{d.visitors}</td>
                  <td>{d.passes}</td>
                  <td>{d.vehicles}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent report snapshots */}
      <div className="card">
        <div className="section-header">
          <h3>Recent report snapshot</h3>
          <span className="muted">Operational highlights</span>
        </div>
        <ul className="activity-list">
          {recentReports.map((r) => (
            <li key={r.id}>
              <div>
                <strong>{r.title}</strong>
                <p>{r.detail}</p>
              </div>
              <span style={{ color: r.positive ? 'var(--success)' : 'var(--warning)', fontWeight: 600, fontSize: '0.85rem' }}>
                {r.change}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
