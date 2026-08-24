import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { COMPANY_NAME } from '../constants';

interface ForgotPasswordModalProps {
  onClose: () => void;
}

export default function ForgotPasswordModal({ onClose }: ForgotPasswordModalProps) {
  const [email, setEmail] = useState('');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const closeModal = () => {
    setIsClosing(true);
    window.setTimeout(onClose, 180);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your work email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSuccess(true);
  };

  const helper = useMemo(() => `We will send a secure reset link for ${COMPANY_NAME} to your registered inbox.`, []);

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      closeModal();
    }
  };

  const stopCardInteraction = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
  };

  return (
    <div
      className={`modal-overlay${isClosing ? ' is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      onMouseDown={handleBackdropClick}
      onClick={handleBackdropClick}
    >
      <div className="modal-card" onMouseDown={stopCardInteraction} onClick={stopCardInteraction}>
        <button className="icon-btn close-btn" onClick={closeModal} aria-label="Close">
          <X size={18} />
        </button>
        <div className="modal-icon">
          <BrandLogo collapsed={true} />
        </div>
        <h2>Reset your password</h2>
        <p className="modal-subtitle">{helper}</p>

        {success ? (
          <div className="success-card modal-success">
            <CheckCircle2 size={18} />
            <p>Password reset link sent successfully.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="modal-form">
            <label className="modal-field">
              <span className="field-label">Email address <span className="required">*</span></span>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="you@company.com"
                autoFocus
              />
              <span className="field-hint">Use the email linked to your account.</span>
              {error ? <p className="inline-error">{error}</p> : null}
            </label>
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={closeModal}>
                Cancel
              </button>
              <button type="submit" className="primary-btn">
                Send Reset Link
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
