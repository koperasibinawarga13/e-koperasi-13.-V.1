import React from 'react';
import { NavLink } from 'react-router-dom';
import { ArrowLeftRight, Bell, House, UserRound } from 'lucide-react';

const navItems = [
  { to: '/anggota/dashboard', label: 'Beranda', icon: House, end: true },
  { to: '/anggota/rekening-koran', label: 'Transaksi', icon: ArrowLeftRight },
  { to: '/berita', label: 'Notifikasi', icon: Bell },
  { to: '/anggota/profil', label: 'Profil', icon: UserRound },
];

const BottomNavBar: React.FC = () => {
  return (
    <nav className="bottom-member-nav fixed bottom-0 left-0 right-0 bg-background/95 border-t border-zinc-800 z-50 pb-[max(0.35rem,env(safe-area-inset-bottom))]" aria-label="Navigasi anggota">
      <div className="bottom-nav-inner">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `bottom-nav-link ${isActive ? 'is-active' : ''}`}>
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default BottomNavBar;