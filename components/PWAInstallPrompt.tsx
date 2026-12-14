import React from 'react';
import { DownloadIcon } from './icons/Icons';
import { usePWA } from '../context/PWAContext';

const PWAInstallPrompt: React.FC = () => {
  const { installPromptEvent, isAppInstalled, triggerInstallPrompt } = usePWA();

  // If there's no deferred prompt event or the app is already installed,
  // don't show the install notification.
  if (!installPromptEvent || isAppInstalled) {
    return null;
  }

  return (
    <div className="pwa-install-card">
      <div className="flex items-start gap-4">
        <div className="pwa-install-icon">
          <DownloadIcon className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="pwa-install-eyebrow">Aplikasi PWA Siap Dipasang</p>
          <p className="mt-1 text-sm font-semibold text-dark">Instal e-Koperasi 13 untuk akses cepat dan aman.</p>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={triggerInstallPrompt}
          className="btn-primary"
        >
          <DownloadIcon className="w-4 h-4" />
          Pasang Sekarang
        </button>
      </div>
    </div>
  );
};

export default PWAInstallPrompt;
