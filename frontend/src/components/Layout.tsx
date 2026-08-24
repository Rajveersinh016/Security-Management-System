import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BadgeCheck, BarChart3, Bell, CalendarDays, CarFront, ChevronRight, Languages, LayoutDashboard, LogOut, PanelLeftClose, PanelLeftOpen, QrCode, Search, Settings, Users } from 'lucide-react';
import { COMPANY_NAME, SECURITY_DEPT } from '../constants';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import type { Language } from '../i18n';
import BrandLogo from './BrandLogo';

const navigation = [
  { to: '/dashboard', key: 'dashboard', icon: LayoutDashboard, roles: ['admin', 'guard', 'receptionist', 'manager', 'employee', 'hr'] },
  { to: '/visitors', key: 'visitors', icon: Users, roles: ['admin', 'guard', 'receptionist', 'manager', 'employee', 'hr'] },
  { to: '/employee-passes', key: 'employeePasses', icon: BadgeCheck, roles: ['admin', 'manager', 'employee', 'hr'] },
  { to: '/vehicles', key: 'vehicles', icon: CarFront, roles: ['admin', 'guard', 'receptionist', 'manager', 'employee', 'hr'] },
  { to: '/qr-scan', key: 'qrScan', icon: QrCode, roles: ['admin', 'guard'] },
  { to: '/reports', key: 'reports', icon: BarChart3, roles: ['admin', 'manager', 'hr'] },
  { to: '/admin', key: 'admin', icon: Settings, roles: ['admin'] },
];

const breadcrumbMap: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/visitors': 'Visitors',
  '/employee-passes': 'Employee Passes',
  '/vehicles': 'Vehicles',
  '/qr-scan': 'QR Scan',
  '/reports': 'Reports',
  '/admin': 'Administration',
};

export default function Layout() {
  const { user, logout, hasRole } = useAuth();
  const { language, setLanguage, t } = useSettings();
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const userName = user?.full_name?.split(' ')[0] ?? 'there';
  const today = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date());
  const currentLabel = breadcrumbMap[location.pathname] ?? 'Overview';

  return (
    <div className="app-shell">
      <aside className={`sidebar${collapsed ? ' is-collapsed' : ''}`}>
        <div className="sidebar-brand">
          <BrandLogo collapsed={collapsed} hideTextOnMobile />
          <button className="sidebar-toggle" onClick={() => setCollapsed((current) => !current)} aria-label="Toggle sidebar">
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        <div className="sidebar-section-label">Operations</div>
        <nav className="sidebar-nav">
          {navigation.filter((item) => hasRole(item.roles)).map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <item.icon size={18} />
              <span>{t(item.key)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div>
            <strong>{user?.full_name ?? 'User'}</strong>
            <p>{user?.role ?? 'employee'}</p>
          </div>
          <button onClick={logout} className="icon-btn" aria-label="Log out">
            <LogOut size={16} />
          </button>
        </div>
        <div className="sidebar-footnote">
          <span>{COMPANY_NAME}</span>
          <span>{SECURITY_DEPT}</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <div>
              <p className="eyebrow">{SECURITY_DEPT} • secure access operations</p>
              <h2>{t('welcomeBack')}, {userName}</h2>
              <div className="breadcrumb">
                <button className="back-link" type="button" onClick={() => navigate(-1)}>
                  Back
                </button>
                <ChevronRight size={14} />
                <span>Operations</span>
                <ChevronRight size={14} />
                <span>{currentLabel}</span>
              </div>
            </div>
            <div className="topbar-date">
              <CalendarDays size={16} />
              <span>{today}</span>
            </div>
          </div>

          <div className="topbar-actions">
            <label className="topbar-search" aria-label="Search">
              <Search size={16} />
              <input type="search" placeholder="Search" />
            </label>
            <button className="icon-btn" aria-label="Notifications">
              <Bell size={16} />
            </button>

            <label className="language-select compact" aria-label="Select language">
              <Languages size={15} />
              <select value={language} onChange={(event) => setLanguage(event.target.value as Language)}>
                <option value="en">EN</option>
                <option value="hi">HI</option>
                <option value="gu">GU</option>
              </select>
            </label>
            <div className="user-pill">
              <div className="avatar">{userName[0]?.toUpperCase() ?? 'U'}</div>
              <div>
                <strong>{user?.full_name ?? 'User'}</strong>
                <p>{user?.role ?? 'employee'}</p>
              </div>
            </div>
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>
        <footer className="app-footer">
          <span>{COMPANY_NAME}</span>
          <span>{SECURITY_DEPT}</span>
        </footer>
      </main>
    </div>
  );
}
