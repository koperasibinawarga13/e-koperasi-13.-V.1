import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import BottomNavBar from '../../components/BottomNavBar';
import { LayoutUiProvider } from '../../context/LayoutUiContext';
import { useAuth } from '../../context/AuthContext';
import { getMaintenanceMode } from '../../services/pengaturanService';

const AnggotaLayout: React.FC = () => {
  const { user } = useAuth();
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [maintenance, setMaintenance] = useState<{ enabled: boolean; message?: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState('');
  const toggleSidebar = () => {
    if (window.matchMedia('(max-width: 767px)').matches) {
      setMobileMenuOpen(open => !open);
    } else {
      setSidebarCollapsed(collapsed => !collapsed);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const m = await getMaintenanceMode();
        if (mounted) setMaintenance(m);
      } catch (err) {
        if (mounted) setMaintenance({ enabled: false });
      }
    })();
    return () => { mounted = false; };
  }, []);

  // While loading maintenance flag, render nothing (or a spinner)
  if (maintenance === null) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-sm text-gray-text">Memeriksa status aplikasi...</div>
      </div>
    );
  }

  // If maintenance enabled and user is not admin => show maintenance-only page
  if (maintenance.enabled && user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="max-w-lg text-center p-8 bg-surface rounded-xl shadow">
          <h2 className="text-2xl font-bold mb-2">Aplikasi Sedang Maintenance</h2>
          <p className="text-sm text-gray-text mb-4">{maintenance.message || 'Maaf, layanan sedang dimatikan untuk pemeliharaan. Silakan coba beberapa saat lagi.'}</p>
          <div className="mt-4">
            <button
              onClick={async () => {
                setCheckMessage('');
                setChecking(true);
                try {
                  const m = await getMaintenanceMode();
                  setMaintenance(m);
                  if (!m.enabled) {
                    // maintenance finished, reload to show app
                    window.location.reload();
                  } else {
                    setCheckMessage('Masih dalam maintenance. Silakan coba lagi nanti.');
                  }
                } catch (err) {
                  setCheckMessage('Gagal memeriksa status. Silakan coba lagi.');
                } finally {
                  setChecking(false);
                }
              }}
              disabled={checking}
              className="bg-primary text-black px-4 py-2 rounded font-semibold"
            >
              {checking ? 'Memeriksa...' : 'Periksa Lagi'}
            </button>
            {checkMessage && <p className="text-xs text-gray-text mt-2">{checkMessage}</p>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <LayoutUiProvider value={{ toggleSidebar }}>
    <div className="member-layout bg-background min-h-screen text-dark">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        toggleSidebar={() => setSidebarCollapsed(collapsed => !collapsed)}
        isMobileOpen={isMobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />
      <div className="relative flex-1">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="mobile-menu-toggle"
          aria-label="Buka menu"
        >
          <Menu size={20} />
        </button>
        <main className={`app-main ${isSidebarCollapsed ? 'app-main--collapsed' : 'app-main--expanded'}`}>
          <Outlet />
        </main>
      </div>
      <BottomNavBar />
    </div>
    </LayoutUiProvider>
  );
};

export default AnggotaLayout;