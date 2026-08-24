import companyLogoUrl from '../../../images.jpeg';
import { COMPANY_NAME } from '../constants';

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
  hideTextOnMobile?: boolean;
}

export default function BrandLogo({ collapsed = false, className = '', hideTextOnMobile = false }: BrandLogoProps) {
  return (
    <div 
      className={`brand-logo-container ${collapsed ? 'is-collapsed' : ''} ${hideTextOnMobile ? 'hide-text-mobile' : ''} ${className}`.trim()}
      title={collapsed ? COMPANY_NAME : undefined}
    >
      <img
        src={companyLogoUrl}
        alt={`${COMPANY_NAME} logo`}
        className="brand-logo-img"
        loading="eager"
        decoding="async"
      />
      {!collapsed && (
        <div className="brand-logo-text">
          <span className="brand-title">{COMPANY_NAME}</span>
          <span className="brand-subtitle">PGP Security Management System</span>
        </div>
      )}
    </div>
  );
}
