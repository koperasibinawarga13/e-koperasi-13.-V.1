import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, wide = false }) => {
  // FIX: Moved the style injection logic into a useEffect hook.
  // This ensures the code only runs on the client-side (in the browser) after the component mounts,
  // preventing a "document is not defined" error during the server-side build process.
  // An ID is added to the style tag to prevent it from being injected multiple times.
  useEffect(() => {
    const styleId = 'modal-animation-styles';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.innerHTML = `
        @keyframes fade-in-up {
            from {
                opacity: 0;
                transform: translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        .animate-fade-in-up {
            animation: fade-in-up 0.3s ease-out forwards;
        }
        `;
        document.head.appendChild(style);
    }
  }, []); // Run only once when the component mounts

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className={`modal-panel animate-fade-in-up${wide ? ' modal-panel--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="modal-title">{title}</h2>
          <button type="button" onClick={onClose} className="modal-close-button" aria-label="Tutup dialog">
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-content">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;