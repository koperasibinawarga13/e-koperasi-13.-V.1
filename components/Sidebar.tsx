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
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldUser,
  UserRound,
  UsersRound,
  WalletCards,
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

const baseAdminNavItems: NavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={19} /> },
  { to: '/admin/profil', label: 'Profil Admin', icon: <ShieldUser size={19} /> },
  { to: '/admin/anggota', label: 'Data Anggota', icon: <UsersRound size={19} /> },
  { to: '/admin/upload', label: 'Upload Data', icon: <Upload size={19} /> },
  { 
    label: 'Transaksi', 
    icon: <Banknote size={19} />,
    children: [
      { to: '/admin/transaksi', label: 'Input Transaksi', icon: <Banknote size={17} /> },
      { to: '/admin/riwayat-transaksi', label: 'Riwayat Transaksi', icon: <Clock3 size={17} /> },
      { to: '/admin/rekap-transaksi', label: 'Rekap Transaksi Manual', icon: <FileSpreadsheet size={17} /> },
    ]
  },
  { to: '/admin/laporan', label: 'Laporan', icon: <ChartNoAxesCombined size={19} /> },
  { to: '/admin/pinjaman', label: 'Pengajuan Pinjaman', icon: <WalletCards size={19} /> },
  { to: '/admin/pengumuman', label: 'Pengumuman', icon: <Bell size={19} /> },
];

const anggotaNavItems: NavItem[] = [
  { to: '/anggota/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={19} /> },
  { to: '/anggota/keuangan', label: 'Keuangan', icon: <WalletCards size={19} /> },
  { to: '/anggota/pinjaman', label: 'Pengajuan Pinjaman', icon: <Calculator size={19} /> },
  { to: '/anggota/profil', label: 'Profil', icon: <UserRound size={19} /> },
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

  useEffect(() => {
    // Automatically open submenu if the current path is one of its children
    const activeParent = baseAdminNavItems.find(item => 
      item.children?.some(child => location.pathname.startsWith(child.to || ''))
    );
    if (activeParent) {
      setOpenSubMenu(activeParent.label);
    }
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getNavItems = () => {
    if (user?.role === UserRole.ADMIN) {
        let adminNavs = [...baseAdminNavItems];
        if (user.email === 'admin@koperasi13.com') {
            adminNavs.push({
              label: 'Pengaturan', 
              icon: <Settings size={19} />,
              children: [
                { to: '/admin/pengaturan-admin', label: 'Akun Admin', icon: <UsersRound size={17} /> },
                { to: '/admin/pengaturan-kewajiban', label: 'Kewajiban Anggota', icon: <WalletCards size={17} /> },
                { to: '/admin/pengaturan-pinjaman', label: 'Suku Bunga Pinjaman', icon: <Calculator size={17} /> },
                { to: '/admin/pengaturan-jasa', label: 'Jasa Persentase', icon: <ChartNoAxesCombined size={17} /> }
              ]
            });
        }
        return adminNavs;
    }
    return anggotaNavItems;
  };

  const navItems = getNavItems();
  
  const handleSubMenuToggle = (label: string) => {
    setOpenSubMenu(openSubMenu === label ? null : label);
  }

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

        <nav className="flex-grow">
          <ul>
            {navItems.map((item) => (
              <li key={item.label} className="mb-2 group relative">
                {item.children ? (
                  <>
                    <button 
                      onClick={() => handleSubMenuToggle(item.label)}
                      className={`flex items-center justify-between w-full text-gray-text hover:bg-primary-light hover:text-primary rounded-lg transition-colors duration-200 ${
                        isCollapsed ? 'p-3 justify-center' : 'px-4 py-3'
                      } ${isChildActive(item.children) ? 'bg-primary-light text-primary font-semibold' : ''}`}
                    >
                      <div className="flex items-center">
                        <div className="flex-shrink-0">{item.icon}</div>
                        <span className={`sidebar-label ml-3 whitespace-nowrap overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>{item.label}</span>
                      </div>
                      {!isCollapsed && <ChevronDown size={16} className={`transition-transform duration-200 ${openSubMenu === item.label ? 'rotate-180' : ''}`} />}
                    </button>
                    {(!isCollapsed || isMobileOpen) && openSubMenu === item.label && (
                      <ul className="pl-8 pt-2 space-y-2">
                        {item.children.map(child => (
                           <li key={child.to}>
                            <NavLink to={child.to!} onClick={onMobileClose} className={({isActive}) => `flex items-center gap-3 text-sm text-gray-400 hover:text-dark ${isActive ? 'font-bold text-primary' : ''}`}>
                              {child.icon}
                              <span>{child.label}</span>
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <NavLink to={item.to!} className={({isActive}) =>
                    `flex items-center w-full text-gray-text hover:bg-primary-light hover:text-primary rounded-lg transition-colors duration-200 relative ${
                      isCollapsed ? 'p-3 justify-center' : 'px-4 py-3'
                    } ${
                      isActive ? 'bg-primary font-semibold text-black' : ''
                    }`
                  } onClick={onMobileClose}>
                      <div className="flex-shrink-0">{item.icon}</div>
                      <span className={`sidebar-label ml-3 whitespace-nowrap overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>{item.label}</span>
                  </NavLink>
                )}
                {isCollapsed && (
                  <div className="absolute left-full top-1/2 -translate-y-1/2 ml-4 px-2 py-1 bg-zinc-800 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap z-20">
                    {item.label}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="group relative border-t border-zinc-800 pt-2">
          <button
            onClick={handleLogout}
            className={`flex items-center w-full text-gray-text hover:bg-primary-light hover:text-primary rounded-lg transition-colors duration-200 ${isCollapsed ? 'p-3 justify-center' : 'px-4 py-3'}`}
          >
            <div className="flex-shrink-0"><LogOut size={19} /></div>
            <span className={`sidebar-label ml-3 whitespace-nowrap overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>Keluar</span>
          </button>
          {isCollapsed && (
            <div className="absolute left-full top-1/2 -translate-y-1/2 ml-4 px-2 py-1 bg-zinc-800 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap z-20">
              Logout
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;