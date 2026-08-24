import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, Users } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';

const DEMO_ACCOUNTS = [
  { email: 'admin@pgpglass.com', password: 'admin123', role: 'Admin', color: '#f58220' },
  { email: 'guard@pgpglass.com', password: 'guard123', role: 'Guard', color: '#8b5e3c' },
  { email: 'manager@pgpglass.com', password: 'manager123', role: 'Manager', color: '#c95a00' },
  { email: 'employee@pgpglass.com', password: 'employee123', role: 'Employee', color: '#2f7d3d' },
  { email: 'hr@pgpglass.com', password: 'hr123', role: 'HR', color: '#7a6f62' },
  { email: 'receptionist@pgpglass.com', password: 'reception123', role: 'Receptionist', color: '#b35300' },
];

export default function Login() {
  const [email, setEmail] = useState('admin@pgpglass.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const { login } = useAuth();
  const { t, language, setLanguage } = useSettings();
  const navigate = useNavigate();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch {
      setError('Login failed. Please use one of the demo credentials below.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <BrandLogo />
        </div>
        <div className="login-intro">
          <h2>Secure access portal</h2>
          <p>Sign in to the PGP Glass Limited security management system and manage visitors, vehicles, and passes from one place.</p>
        </div>

        <form onSubmit={submit}>
          <label>
            <Mail size={16} />
            <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t('email')} type="email" autoComplete="username" />
          </label>
          <label>
            <Lock size={16} />
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t('password')} autoComplete="current-password" />
          </label>
          <div className="forgot-password-row">
            <button type="button" className="text-link-btn" onClick={() => setShowForgotModal(true)}>
              Forgot Password?
            </button>
          </div>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" disabled={loading}>
            {loading ? 'Signing in…' : <><span>{t('signIn')}</span><ArrowRight size={16} /></>}
          </button>
        </form>

        <div className="demo-accounts">
          <p className="demo-title">
            <Users size={14} />
            <strong>{t('demoAccounts')} — click to fill</strong>
          </p>
          <div className="demo-account-grid">
            {DEMO_ACCOUNTS.map((account) => (
              <button key={account.email} type="button" className="demo-account-btn" onClick={() => quickLogin(account)}>
                <span className="demo-dot" style={{ background: account.color }} />
                <div>
                  <div className="demo-role" style={{ color: account.color }}>{account.role}</div>
                  <div className="demo-email">{account.email}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="settings-strip login-settings">
          <select value={language} onChange={(event) => setLanguage(event.target.value as 'en' | 'hi' | 'gu')}>
            <option value="en">English</option>
            <option value="hi">हिंदी</option>
            <option value="gu">ગુજરાતી</option>
          </select>
        </div>
      </div>
      {showForgotModal && <ForgotPasswordModal onClose={() => setShowForgotModal(false)} />}
    </div>
  );
}
