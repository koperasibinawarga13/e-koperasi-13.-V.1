import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CalendarDays, ChevronDown, CircleUserRound, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLayoutUi } from '../context/LayoutUiContext';
import { getMaintenanceMode } from '../services/pengaturanService';

interface HeaderProps {
  title: string;
  description?: string;
}

const PAGE_DESCRIPTIONS: Record<string, string> = {
  'Dashboard Admin': 'Ringkasan kondisi keuangan dan aktivitas koperasi.',
  Dashboard: 'Ringkasan saldo, simpanan, pinjaman, dan aktivitas Anda.',
  'Data Anggota': 'Kelola data dan status keanggotaan koperasi.',
  'Input Transaksi Bulanan': 'Catat transaksi anggota dengan aman dan terstruktur.',
  'Edit Riwayat Transaksi': 'Tinjau dan perbarui transaksi yang tercatat.',
  'Laporan Keuangan': 'Pantau saldo dan rincian keuangan seluruh anggota.',
  'Transaksi Anggota': 'Catat setoran, pengambilan simpanan, angsuran, dan pinjaman baru. Saldo dihitung otomatis.',
  'Laporan & Buku Kas': 'Neraca, perhitungan hasil usaha, dan buku kas siap cetak sebagai bahan RAT.',
  'SHU & RAT': 'Hitung Sisa Hasil Usaha dan pembagiannya per anggota sebagai lampiran RAT.',
  'Pengaturan Koperasi & SHU': 'Identitas koperasi, saldo awal kas, jadwal RAT, dan persentase alokasi SHU.',
  'Rekapitulasi Transaksi Manual': 'Tinjau ringkasan transaksi manual berdasarkan periode.',
  'Pengajuan Pinjaman': 'Tinjau dan kelola permohonan pinjaman anggota.',
  'Pengajuan Pinjaman Anggota': 'Ajukan dan pantau status permohonan pinjaman Anda.',
  'Pengaturan Akun Admin': 'Kelola akun dan akses administrator.',
  'Pengaturan Kewajiban Anggota Baru': 'Atur nominal kewajiban yang ditampilkan saat pendaftaran.',
  'Pengaturan Suku Bunga Pinjaman': 'Atur suku bunga yang digunakan pada simulasi pinjaman.',
  'Kelola Pengumuman & Berita Produk': 'Kelola informasi dan pengumuman untuk anggota.',
  'Profil Admin': 'Kelola informasi akun dan keamanan administrator.',
  'Profil Anggota': 'Lihat dan perbarui informasi profil Anda.',
};

const Header: React.FC<HeaderProps> = ({ title, description }) => {
  const { user, logout } = useAuth();
  const layoutUi = useLayoutUi();
  const navigate = useNavigate();
  const [maintenance, setMaintenance] = useState<{ enabled: boolean; message?: string }>({ enabled: false });
  const [now, setNow] = useState(() => new Date());
  const isAdmin = user?.role === 'admin';
  const currentPeriod = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const currentDateTime = now.toLocaleString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const mode = await getMaintenanceMode();
        if (mounted) setMaintenance(mode);
      } catch (err) {
        console.error('Failed to check maintenance mode:', err);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {maintenance.enabled && (
        <div className="w-full bg-red-600 text-white text-sm py-2 px-4 text-center font-semibold">
          Aplikasi sedang dalam mode maintenance. {maintenance.message || ''}
        </div>
      )}
      <header className="app-topbar">
        <div className="topbar-leading">
          <button
            type="button"
            className="topbar-menu-button"
            onClick={layoutUi?.toggleSidebar}
            aria-label="Buka atau ciutkan navigasi"
            title="Navigasi"
          >
            <Menu size={19} aria-hidden="true" />
          </button>
          <div className="topbar-page-title">
            <h1>{title}</h1>
            <p>{description || PAGE_DESCRIPTIONS[title] || 'Kelola informasi koperasi dengan ringkas dan teratur.'}</p>
          </div>
        </div>
        <div className="header-actions">
          <span className="header-date">{currentDateTime}</span>
          <div className="period-pill">
            <CalendarDays size={16} aria-hidden="true" />
            <span>Periode berjalan · {currentPeriod}</span>
          </div>
          <Link
            to={isAdmin ? '/admin/pengumuman' : '/berita'}
            className="header-icon-link"
            aria-label="Lihat pengumuman"
            title="Pengumuman"
          >
            <Bell size={18} aria-hidden="true" />
          </Link>
          <details className="profile-dropdown">
            <summary className="profile-summary" aria-label="Menu profil pengguna">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="" className="profile-avatar" />
              ) : (
                <CircleUserRound className="profile-avatar" aria-hidden="true" />
              )}
              <span className="profile-summary-text">
                <span className="profile-name">{user?.name || 'Pengguna'}</span>
                <span className="profile-role">{isAdmin ? 'Administrator' : 'Anggota'}</span>
              </span>
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <div className="profile-menu">
              <Link to={isAdmin ? '/admin/profil' : '/anggota/profil'}>Profil saya</Link>
              <button type="button" onClick={handleLogout}>
                <LogOut size={16} aria-hidden="true" />
                Keluar
              </button>
            </div>
          </details>
        </div>
      </header>
    </>
  );
};

export default Header;
