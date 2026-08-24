import { X } from 'lucide-react';
import QRGenerator from './QRGenerator';
import PhotoPreview from './PhotoPreview';
import BrandLogo from './BrandLogo';
import type { Visitor } from '../types';
import { COMPANY_NAME, SECURITY_DEPT } from '../constants';

interface PassPreviewProps {
  visitor: Visitor | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function PassPreview({ visitor, isOpen, onClose }: PassPreviewProps) {
  if (!isOpen || !visitor) return null;

  const passNumber = visitor.pass_number ?? visitor.visitor_code;
  const qrValue = visitor.qr_code ?? visitor.visitor_code;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="pass-preview-card" onClick={(event) => event.stopPropagation()}>
        <div className="pass-preview-header">
          <div className="pass-preview-brand">
            <BrandLogo collapsed={true} />
            <div>
              <p className="eyebrow">Visitor gate pass</p>
              <h3>{COMPANY_NAME}</h3>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close preview">
            <X size={16} />
          </button>
        </div>

        <div className="pass-preview-body">
          <div className="pass-preview-main">
            <div className="pass-badge">{visitor.status}</div>
            <div className="pass-field"><span>Visitor</span><strong>{visitor.full_name}</strong></div>
            <div className="pass-field"><span>Visitor ID</span><strong>{visitor.visitor_code}</strong></div>
            <div className="pass-field"><span>Company</span><strong>{visitor.company_name ?? '—'}</strong></div>
            <div className="pass-field"><span>Purpose</span><strong>{visitor.purpose}</strong></div>
            <div className="pass-field"><span>Employee</span><strong>{visitor.host_name ?? '—'}</strong></div>
            <div className="pass-field"><span>Vehicle</span><strong>{visitor.vehicle_number ?? '—'}</strong></div>
            <div className="pass-field"><span>Entry</span><strong>{visitor.entry_date ?? '—'} • {visitor.entry_time ?? '—'}</strong></div>
            <div className="pass-field"><span>Pass No.</span><strong>{passNumber}</strong></div>
            <div className="pass-field"><span>Carrying Items</span><strong>{visitor.carrying_items?.length ? visitor.carrying_items.join(', ') : 'None'}</strong></div>
          </div>
          <div className="pass-preview-side">
            <PhotoPreview photo={visitor.photo_data ?? null} alt={visitor.full_name} size="full" />
            <div className="qr-block">
              <QRGenerator value={qrValue ?? visitor.visitor_code} size={110} />
              <p>{visitor.qr_code ?? 'securegate'}</p>
            </div>
          </div>
        </div>
        <div className="pass-preview-footer">
          <div>
            <strong>{SECURITY_DEPT} signature</strong>
            <p>________________</p>
          </div>
          <div>
            <strong>Visitor signature</strong>
            <p>________________</p>
          </div>
        </div>
      </div>
    </div>
  );
}
