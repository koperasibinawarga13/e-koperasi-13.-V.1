import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import { LayoutUiProvider } from '../../context/LayoutUiContext';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/Modal';
import { getMaintenanceMode, setMaintenanceMode } from '../../services/pengaturanService';

const AdminLayout: React.FC = () => {
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleSidebar = () => {
    if (window.matchMedia('(max-width: 767px)').matches) {
      setMobileMenuOpen(open => !open);
    } else {
      setSidebarCollapsed(collapsed => !collapsed);
    }
  };

  const { user } = useAuth();
  const [isMaintModalOpen, setMaintModalOpen] = useState(false);
  const [maintEnabled, setMaintEnabled] = useState(false);
  const [maintMessage, setMaintMessage] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const m = await getMaintenanceMode();
        if (mounted) {
          setMaintEnabled(m.enabled);
          setMaintMessage(m.message || '');
        }
      } catch (err) {
        // ignore
      }
    })();
    return () => { mounted = false; };
  }, []);

  const handleSaveMaintenance = async () => {
    try {
      await setMaintenanceMode(maintEnabled, maintMessage);
      setMaintModalOpen(false);
      alert('Pengaturan maintenance berhasil disimpan.');
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan pengaturan maintenance.');
    }
  };

  return (
    <LayoutUiProvider value={{ toggleSidebar }}>
    <div className="bg-background min-h-screen text-dark">
      <Sidebar 
        isCollapsed={isSidebarCollapsed} 
        toggleSidebar={toggleSidebar} 
        isMobileOpen={isMobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />
      <div className="relative flex-1">
        {/* Hamburger Button for Mobile */}
        <button 
          onClick={() => setMobileMenuOpen(true)} 
          className="mobile-menu-toggle"
          aria-label="Open sidebar"
        >
          <Menu size={20} />
        </button>
        <main className={`app-main ${isSidebarCollapsed ? 'app-main--collapsed' : 'app-main--expanded'}`}>
          {user?.role === 'admin' && (
            <div className="maintenance-control">
              <button
                onClick={() => setMaintModalOpen(true)}
                className="px-3 py-2 rounded-lg font-semibold"
                title="Toggle Maintenance Mode"
              >
                Mode pemeliharaan
              </button>
            </div>
          )}

          <Outlet />

          <Modal isOpen={isMaintModalOpen} onClose={() => setMaintModalOpen(false)} title="Maintenance Mode">
            <div>
              <label className="flex items-center gap-2 mb-3">
                <input type="checkbox" checked={maintEnabled} onChange={(e) => setMaintEnabled(e.target.checked)} />
                <span>Aktifkan maintenance</span>
              </label>
              <label className="block text-sm mb-2">Pesan (opsional)</label>
              <input value={maintMessage} onChange={(e) => setMaintMessage(e.target.value)} className="w-full p-2 rounded bg-zinc-800 text-white mb-4" />
              <div className="flex justify-end gap-3">
                <button onClick={() => setMaintModalOpen(false)} className="bg-zinc-700 px-4 py-2 rounded">Batal</button>
                <button onClick={handleSaveMaintenance} className="bg-green-600 px-4 py-2 rounded text-white">Simpan</button>
              </div>
            </div>
          </Modal>
        </main>
      </div>
    </div>
    </LayoutUiProvider>
  );
};

export default AdminLayout;