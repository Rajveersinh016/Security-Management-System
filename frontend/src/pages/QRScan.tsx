import { useState } from 'react';
import { QrCode, ShieldCheck, ShieldX, Search, User, BadgeCheck, CarFront } from 'lucide-react';
import api from '../services/api';

interface VerificationResult {
  valid: boolean;
  kind?: 'visitor' | 'employee' | 'vehicle';
  name?: string;
  status?: string;
  message?: string;
  details?: string;
}

const SAMPLE_CODES = [
  { code: 'VTR-001', label: 'Visitor – Naina Desai',     kind: 'visitor'  },
  { code: 'VTR-002', label: 'Visitor – Jamal Khan',      kind: 'visitor'  },
  { code: 'VTR-003', label: 'Visitor – Sita Verma',      kind: 'visitor'  },
  { code: 'EMP-001', label: 'Employee – Kunal Shah',     kind: 'employee' },
  { code: 'EMP-003', label: 'Employee – Priya Mehta',    kind: 'employee' },
  { code: 'VEH-001', label: 'Vehicle – GJ-01-AB-1234',  kind: 'vehicle'  },
  { code: 'VEH-003', label: 'Vehicle – RJ-14-EF-7890',  kind: 'vehicle'  },
];

const kindIcon = (kind?: string) => {
  if (kind === 'employee') return <BadgeCheck size={20} />;
  if (kind === 'vehicle')  return <CarFront size={20} />;
  return <User size={20} />;
};

const kindLabel = (kind?: string) =>
  kind === 'employee' ? 'Employee Pass' : kind === 'vehicle' ? 'Vehicle Entry' : 'Visitor Pass';

export default function QRScan() {
  const [code, setCode] = useState('VTR-001');
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const verify = async (overrideCode?: string) => {
    const targetCode = overrideCode ?? code;
    if (!targetCode.trim()) return;
    setLoading(true);
    setResult(null);
    const res = await api.post<VerificationResult>('/qr/verify', { code: targetCode });
    setResult(res.data);
    setLoading(false);
  };

  const handleQuick = (sampleCode: string) => {
    setCode(sampleCode);
    void verify(sampleCode);
  };

  return (
    <div className="page-stack">
      {/* Scanner panel */}
      <div className="card">
        <div className="section-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <QrCode size={20} />
            <h3>QR Verification</h3>
          </div>
          <span className="pill active">Live</span>
        </div>
        <p className="muted" style={{ marginBottom: '1rem' }}>
          Enter a visitor, employee, or vehicle pass code to verify its status instantly.
          All codes are checked against the local demo database.
        </p>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              value={code}
              onChange={(e) => { setCode(e.target.value.toUpperCase()); setResult(null); }}
              onKeyDown={(e) => e.key === 'Enter' && void verify()}
              placeholder="e.g. VTR-001, EMP-001, VEH-001"
              style={{ paddingLeft: '2rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}
            />
          </div>
          <button
            className="primary-btn"
            onClick={() => void verify()}
            disabled={loading || !code.trim()}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 120 }}
          >
            {loading ? 'Verifying…' : <><QrCode size={16} /> Verify</>}
          </button>
        </div>

        {/* Result card */}
        {result && (
          <div
            className={result.valid ? 'success-card' : 'error-card'}
            style={{ marginTop: '1.25rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}
          >
            <div style={{ fontSize: '1.5rem', marginTop: 2 }}>
              {result.valid ? <ShieldCheck size={28} color="var(--success)" /> : <ShieldX size={28} color="var(--danger)" />}
            </div>
            <div style={{ flex: 1 }}>
              <strong style={{ fontSize: '1.05rem' }}>
                {result.valid ? 'Access Verified ✓' : 'Verification Failed ✗'}
              </strong>
              {result.valid ? (
                <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {kindIcon(result.kind)}
                    <span style={{ fontWeight: 600 }}>{kindLabel(result.kind)}</span>
                  </div>
                  <p><strong>Name:</strong> {result.name ?? '—'}</p>
                  <p><strong>Status:</strong> <span className="pill active">{result.status ?? '—'}</span></p>
                  {result.details && <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{result.details}</p>}
                </div>
              ) : (
                <p style={{ marginTop: '0.4rem' }}>{result.message}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Quick verify samples */}
      <div className="card">
        <div className="section-header">
          <h3>Quick verify samples</h3>
          <span className="muted">Click any code to verify instantly</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.6rem', marginTop: '0.5rem' }}>
          {SAMPLE_CODES.map((s) => {
            const Icon = s.kind === 'employee' ? BadgeCheck : s.kind === 'vehicle' ? CarFront : User;
            return (
              <button
                key={s.code}
                type="button"
                onClick={() => handleQuick(s.code)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.6rem 0.9rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-alt)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s',
                }}
              >
                <Icon size={16} color="var(--primary)" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', fontFamily: 'monospace', color: 'var(--primary)' }}>{s.code}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.label}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
