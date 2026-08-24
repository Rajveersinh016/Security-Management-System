import QRGenerator from './QRGenerator';
import PhotoPreview from './PhotoPreview';
import BrandLogo from './BrandLogo';
import type { Visitor } from '../types';
import { COMPANY_NAME, SECURITY_DEPT } from '../constants';

interface PrintPassProps {
  visitor: Visitor | null;
}

export default function PrintPass({ visitor }: PrintPassProps) {
  if (!visitor) return null;

  const passNumber = visitor.pass_number ?? visitor.visitor_code;
  const qrValue = visitor.qr_code ?? visitor.visitor_code;

  return (
    <div className="print-pass-shell" aria-hidden="true">
      <div className="print-pass-card">
        <div className="print-pass-header">
          <div className="print-pass-brand">
            <BrandLogo collapsed={true} className="print-logo" />
            <div>
              <h3 style={{ textTransform: 'uppercase' }}>{COMPANY_NAME}</h3>
              <p>Visitor Gate Pass</p>
            </div>
          </div>
          <div className="print-pass-badge">{visitor.status}</div>
        </div>

        <div className="print-pass-grid">
          <div className="print-pass-info">
            <div className="pass-field"><span>Visitor Name</span><strong>{visitor.full_name}</strong></div>
            <div className="pass-field"><span>Visitor ID</span><strong>{visitor.visitor_code}</strong></div>
            <div className="pass-field"><span>Phone</span><strong>{visitor.phone_number}</strong></div>
            <div className="pass-field"><span>Purpose</span><strong>{visitor.purpose}</strong></div>
            <div className="pass-field"><span>Department</span><strong>{visitor.department ?? 'Security'}</strong></div>
            <div className="pass-field"><span>Employee</span><strong>{visitor.host_name ?? '—'}</strong></div>
            <div className="pass-field"><span>Vehicle</span><strong>{visitor.vehicle_number ?? '—'}</strong></div>
            <div className="pass-field"><span>Entry</span><strong>{visitor.entry_date ?? '—'} • {visitor.entry_time ?? '—'}</strong></div>
            <div className="pass-field"><span>Pass No.</span><strong>{passNumber}</strong></div>
            <div className="pass-field"><span>Carrying Items</span><strong>{visitor.carrying_items?.length ? visitor.carrying_items.join(', ') : 'None'}</strong></div>
          </div>
          <div className="print-pass-side">
            <PhotoPreview photo={visitor.photo_data ?? null} alt={visitor.full_name} size="full" />
            <div className="qr-block">
              <QRGenerator value={qrValue ?? visitor.visitor_code} size={96} />
            </div>
          </div>
        </div>

        <div className="print-pass-footer">
          <div>
            <strong>{SECURITY_DEPT} signature</strong>
            <p>________________</p>
          </div>
          <div>
            <strong>Visitor signature</strong>
            <p>________________</p>
          </div>
          <div>
            <strong>Security stamp</strong>
            <p>________________</p>
          </div>
        </div>
      </div>
    </div>
  );
}
