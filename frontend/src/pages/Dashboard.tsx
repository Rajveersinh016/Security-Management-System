import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, BellDot, CarFront, Clock3, ChevronRight, ShieldAlert, ShieldCheck, Sparkles, UserPlus, Users } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import api from '../services/api';
import type { DashboardStats, UserProfile } from '../types';

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  time: string;
  unread: boolean;
}

interface DemoSettings {
  siteName: string;
  workingHours: string;
  alertMode: string;
  allowWalkIns: boolean;
  requireApproval: boolean;
}

const cards = [
  { key: 'visitors_today', label: 'Visitors today', icon: Users, trend: '+12% vs yesterday', progress: 82, tone: 'orange' },
  { key: 'visitors_inside', label: 'Inside premises', icon: ShieldCheck, trend: '+4 active now', progress: 68, tone: 'green' },
  { key: 'vehicles_inside', label: 'Vehicles inside', icon: CarFront, trend: '5 arrivals today', progress: 64, tone: 'amber' },
  { key: 'total_users', label: 'Active users', icon: Users, trend: 'Stable workforce', progress: 88, tone: 'slate' },
] as const;

const quickActions = [
  { title: 'Approve visitor', description: 'Review pending visitor requests', icon: UserPlus, to: '/visitors?mode=approval' },
  { title: 'Create gate pass', description: 'Open the employee gate pass form', icon: BadgeCheck, to: '/employee-passes?mode=create' },
  { title: 'Vehicle entry', description: 'Log a new vehicle arrival', icon: CarFront, to: '/vehicles?mode=entry' },
  { title: 'Vehicle exit', description: 'Record a vehicle exit', icon: ShieldAlert, to: '/vehicles?mode=exit' },
  { title: 'Employee access', description: 'Create an employee access entry', icon: Users, to: '/employee-passes?mode=entry' },
  { title: 'Security alert', description: 'Open urgent access workflow', icon: ShieldCheck, to: '/visitors?mode=emergency' },
];

const scheduleItems = [
  { time: '08:30', title: 'Vendor handover', detail: 'Dock 2 reception' },
  { time: '10:00', title: 'Compliance review', detail: 'HR conference room' },
  { time: '14:30', title: 'Executive escort', detail: 'Administration block' },
];

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<DemoSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const [statsRes, notificationsRes, profileRes, settingsRes] = await Promise.all([
        api.get<DashboardStats>('/dashboard/stats'),
        api.get<NotificationItem[]>('/notifications'),
        api.get<UserProfile>('/profile'),
        api.get<DemoSettings>('/settings'),
      ]);
      setStats(statsRes.data);
      setNotifications(notificationsRes.data);
      setProfile(profileRes.data);
      setSettings(settingsRes.data);
      setLoading(false);
    };

    void loadData();
  }, []);

  if (loading || !stats || !settings || !profile) {
    return (
      <div className="dashboard-grid">
        <div className="card hero-card hero-panel">
          <div className="skeleton-grid">
            <div className="skeleton-block lg" />
            <div className="skeleton-block md" />
            <div className="skeleton-block sm" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-grid">
      <div className="dashboard-hero">
        <div className="card hero-card hero-panel">
          <div className="hero-card-head">
            <div className="hero-brand">
              <BrandLogo collapsed={true} />
              <div>
                <p className="eyebrow">Security operations center</p>
                <h3>Welcome back to PGP Glass Limited</h3>
              </div>
            </div>
            <div className="hero-badge">
              <Sparkles size={15} />
              <span>Secure access</span>
            </div>
          </div>
          <p>Monitor visitors, employee requests, and vehicle entries from a polished operations console tailored for the PGP campus.</p>
          <div className="button-row">
            <button className="primary-btn" onClick={() => navigate('/visitors?mode=approval')}>
              Review pending access <ArrowRight size={16} />
            </button>
            <button className="ghost-btn" onClick={() => navigate('/reports')}>Open reports</button>
          </div>
          <div className="overview-list">
            <div className="list-row">
              <strong>Today's visitors</strong>
              <span className="detail-pill">{stats.visitors_today} checked in</span>
            </div>
            <div className="list-row">
              <strong>Pending approvals</strong>
              <span className="detail-pill">{stats.pending_employee_passes} requests</span>
            </div>
            <div className="list-row">
              <strong>Shift coverage</strong>
              <span className="detail-pill">{settings.workingHours}</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="section-header">
            <h3>Upcoming visitor schedule</h3>
            <span className="muted">Today</span>
          </div>
          <div className="schedule-list">
            {scheduleItems.map((item) => (
              <div key={item.time} className="schedule-item">
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.detail}</p>
                </div>
                <span className="detail-pill">{item.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card compact-card">
        <div className="section-header">
          <h3>Quick actions</h3>
          <span className="muted">One-click workflows</span>
        </div>
        <div className="quick-actions-grid">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.title} className="action-card" type="button" onClick={() => navigate(item.to)}>
                <div className="action-card-icon">
                  <Icon size={18} />
                </div>
                <div className="action-card-body">
                  <strong>{item.title}</strong>
                  <p>{item.description}</p>
                </div>
                <ChevronRight size={16} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.key} className="card stat-card">
              <div className="stat-card-top">
                <div className={`stat-icon ${card.tone}`}><Icon size={18} /></div>
                <div>
                  <h4>{stats[card.key as keyof DashboardStats] as number}</h4>
                  <p>{card.label}</p>
                </div>
              </div>
              <div className="stat-card-footer">
                <span className="trend-pill">{card.trend}</span>
                <div className="mini-progress"><span style={{ width: `${card.progress}%` }} /></div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel-grid">
        <div className="card">
          <div className="section-header">
            <h3>Visitor flow</h3>
            <span className="muted">Weekly trend</span>
          </div>
          <div className="trend-chart">
            {stats.weekly_trends.map((item) => (
              <div key={item.day} className="trend-column">
                <div className="trend-bar-wrap">
                  <div className="trend-bar" style={{ height: `${Math.max(24, item.visitors * 8)}%` }} />
                </div>
                <span>{item.day.slice(0, 3)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="section-header">
            <h3>Security alerts</h3>
            <span className="muted">Live priority</span>
          </div>
          <div className="activity-stack">
            <div className="activity-pill"><Clock3 size={14} /> <span>Peak movement around 11:00 AM</span></div>
            <div className="activity-pill"><BellDot size={14} /> <span>Priority alerts remain manageable</span></div>
            <div className="activity-pill"><ShieldCheck size={14} /> <span>Approval turnaround improved by 18%</span></div>
          </div>
        </div>
      </div>

      <div className="panel-grid">
        <div className="card">
          <div className="section-header">
            <h3>Recent activity</h3>
            <span className="muted">Timeline</span>
          </div>
          <ul className="timeline">
            {stats.recent_activities.map((item) => (
              <li key={item.id} className="timeline-item">
                <div className="timeline-dot" />
                <div className="timeline-content">
                  <div className="timeline-top">
                    <strong>{item.action}</strong>
                    <span>{item.time}</span>
                  </div>
                  <p>{item.details}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <div className="section-header">
            <h3>Notifications</h3>
            <span className="muted">Latest</span>
          </div>
          <div className="stack-list">
            {notifications.map((item) => (
              <div key={item.id} className="list-row">
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.message}</p>
                </div>
                <span className={item.unread ? 'pill active' : 'pill'}>{item.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
