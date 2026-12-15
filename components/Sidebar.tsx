import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Banknote,
  Bell,
  Calculator,
  ChartNoAxesCombined,
  ChevronDown,
  Clock3,
  FileSpreadsheet,
  FileClock,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldUser,
  UserRound,
  UsersRound,
  WalletCards,
  Newspaper,
  X,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { Logo } from './icons/Logo';

interface NavItem {
  to?: string;
  label: string;
  icon: React.ReactNode;
  children?: NavItem[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const transactionMenu: NavItem = {
  label: 'Transaksi',
  icon: <Banknote size={19} />,
  children: [
    { to: '/admin/transaksi', label: 'Input Transaksi', icon: <Banknote size={17} /> },
    { to: '/admin/riwayat-transaksi', label: 'Riwayat Transaksi', icon: <Clock3 size={17} /> },
    { to: '/admin/rekap-transaksi', label: 'Rekap Transaksi Manual', icon: <FileSpreadsheet size={17} /> },
  ],
};

const standardAdminGroups: NavGroup[] = [
  { label: 'Ruang kerja', items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={19} /> }] },
  {
    label: 'Pengelolaan',
    items: [
      { to: '/admin/anggota', label: 'Data Anggota', icon: <UsersRound size={19} /> },
      { to: '/admin/upload', label: 'Upload Data', icon: <Upload size={19} /> },
    ],
  },
  {
    label: 'Keuangan',
    items: [
      transactionMenu,
      { to: '/admin/laporan', label: 'Laporan', icon: <ChartNoAxesCombined size={19} /> },
      { to: '/admin/pinjaman', label: 'Pengajuan Pinjaman', icon: <WalletCards size={19} /> },
    ],
  },
  { label: 'Informasi', items: [{ to: '/admin/pengumuman', label: 'Pengumuman', icon: <Bell size={19} /> }] },
  { label: 'Akun', items: [{ to: '/admin/profil', label: 'Profil Admin', icon: <ShieldUser size={19} /> }] },
];

const privilegedAdminGroups: NavGroup[] = [
  ...standardAdminGroups,
  {
    label: 'Konfigurasi',
    items: [
      {
        label: 'Pengaturan',
        icon: <Settings size={19} />,
        children: [
          { to: '/admin/pengaturan-admin', label: 'Akun Admin', icon: <UsersRound size={17} /> },
          { to: '/admin/pengaturan-kewajiban', label: 'Kewajiban Anggota', icon: <WalletCards size={17} /> },
          { to: '/admin/pengaturan-pinjaman', label: 'Suku Bunga Pinjaman', icon: <Calculator size={17} /> },
          { to: '/admin/pengaturan-jasa', label: 'Jasa Persentase', icon: <ChartNoAxesCombined size={17} /> },
        ],
      },
    ],
  },
];

const anggotaGroups: NavGroup[] = [
  { label: 'Ringkasan', items: [{ to: '/anggota/dashboard', label: 'Beranda', icon: <LayoutDashboard size={19} /> }] },
  {
    label: 'Layanan',
    items: [
      { to: '/anggota/keuangan', label: 'Simpanan & Keuangan', icon: <WalletCards size={19} /> },
      { to: '/anggota/pinjaman', label: 'Pinjaman', icon: <Calculator size={19} /> },
      { to: '/anggota/rekening-koran', label: 'Rekening Koran', icon: <FileClock size={19} /> },
      { to: '/berita', label: 'Informasi', icon: <Newspaper size={19} /> },
    ],
  },
  { label: 'Akun', items: [{ to: '/anggota/profil', label: 'Profil', icon: <UserRound size={19} /> }] },
];

interface SidebarProps {
  isCollapsed: boolean;
  toggleSidebar: () => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isCollapsed, toggleSidebar, isMobileOpen, onMobileClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [openSubMenu, setOpenSubMenu] = useState<string | null>(null);
  const navGroups = user?.role === UserRole.ADMIN
    ? user.email === 'admin@koperasi13.com' ? privilegedAdminGroups : standardAdminGroups
    : anggotaGroups;

  useEffect(() => {
    const activeParent = navGroups.flatMap(group => group.items).find(item =>
      item.children?.some(child => location.pathname.startsWith(child.to || ''))
    );
    setOpenSubMenu(activeParent?.label || null);
  }, [location.pathname, navGroups]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSubMenuToggle = (label: string) => {
    if (isCollapsed && !isMobileOpen) toggleSidebar();
    setOpenSubMenu(current => current === label ? null : label);
  };

  const isChildActive = (children?: NavItem[]) => {
    return children?.some(child => location.pathname.startsWith(child.to || '')) || false;
  }

  return (
    <>
      {/* Backdrop for mobile */}
      <div
        className={`sidebar-backdrop ${isMobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onMobileClose}
        aria-hidden="true"
      ></div>
      
      <div 
        className={`app-sidebar ${isCollapsed ? 'app-sidebar--collapsed' : 'app-sidebar--expanded'} ${isMobileOpen ? 'is-mobile-open' : 'is-mobile-closed'}`}
      >
        <div className="sidebar-brand flex items-center justify-between px-2">
          <Logo className="sidebar-logo" />
          {!isCollapsed && <span className="sidebar-brand-caption">SMPN 13 Tasikmalaya</span>}
          <button
            type="button"
            onClick={onMobileClose}
            className="md:hidden p-2 text-white"
            aria-label="Tutup menu"
          >
            <X size={20} />
          </button>
        </div>
        <button
          onClick={toggleSidebar}
          className="sidebar-collapse-toggle hidden md:flex"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>

        <nav className="sidebar-navigation" aria-label="Menu utama">
          {navGroups.map(group => (
            <section className="sidebar-nav-group" key={group.label}>
              {!isCollapsed && <h2 className="sidebar-group-title">{group.label}</h2>}
              <ul>
                {group.items.map(item => (
                  <li key={item.label} className="sidebar-menu-item">
                    {item.children ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSubMenuToggle(item.label)}
                          className={`sidebar-link sidebar-link--parent ${isChildActive(item.children) ? 'is-active' : ''}`}
                          aria-expanded={openSubMenu === item.label}
                          aria-label={isCollapsed ? item.label : undefined}
                          title={isCollapsed ? item.label : undefined}
                        >
                          <span className="sidebar-link-icon">{item.icon}</span>
                          <span className="sidebar-label">{item.label}</span>
                          {!isCollapsed && <ChevronDown size={15} className={`sidebar-chevron ${openSubMenu === item.label ? 'is-open' : ''}`} />}
                        </button>
                        {(!isCollapsed || isMobileOpen) && openSubMenu === item.label && (
                          <ul className="sidebar-submenu">
                            {item.children.map(child => (
                              <li key={child.to}>
                                <NavLink to={child.to!} onClick={onMobileClose} className={({ isActive }) => `sidebar-submenu-link ${isActive ? 'is-active' : ''}`}>
                                  {child.icon}
                                  <span>{child.label}</span>
                                </NavLink>
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    ) : (
                      <NavLink
                        to={item.to!}
                        onClick={onMobileClose}
                        title={isCollapsed ? item.label : undefined}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}
                      >
                        <span className="sidebar-link-icon">{item.icon}</span>
                        <span className="sidebar-label">{item.label}</span>
                      </NavLink>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            onClick={handleLogout}
            className="sidebar-link sidebar-logout"
            title={isCollapsed ? 'Keluar' : undefined}
          >
            <span className="sidebar-link-icon"><LogOut size={19} /></span>
            <span className="sidebar-label">Keluar</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;