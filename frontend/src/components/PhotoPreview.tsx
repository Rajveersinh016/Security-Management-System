import { useState } from 'react';
import { Camera, X } from 'lucide-react';

interface PhotoPreviewProps {
  photo?: string | null;
  alt?: string;
  size?: 'thumb' | 'full';
}

export default function PhotoPreview({ photo, alt = 'Visitor photo', size = 'thumb' }: PhotoPreviewProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!photo) {
    return (
      <div className={`photo-placeholder ${size === 'full' ? 'photo-placeholder-full' : ''}`}>
        <Camera size={18} />
        <span>No photo</span>
      </div>
    );
  }

  return (
    <>
      <button type="button" className={`photo-thumb-btn ${size === 'full' ? 'photo-thumb-btn-full' : ''}`} onClick={() => setIsOpen(true)}>
        <img src={photo} alt={alt} />
      </button>
      {isOpen && (
        <div className="photo-modal" role="dialog" aria-modal="true" onClick={() => setIsOpen(false)}>
          <div className="photo-modal-card" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="photo-close" onClick={() => setIsOpen(false)} aria-label="Close preview">
              <X size={16} />
            </button>
            <img src={photo} alt={alt} />
          </div>
        </div>
      )}
    </>
  );
}
