import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DashboardIcon, CreditCardIcon, CalculatorIcon, UserCircleIcon, LogoutIcon } from './icons/Icons';

const navItems = [
  { to: '/anggota/dashboard', label: 'Dashboard', icon: <DashboardIcon className="w-6 h-6 mb-1" /> },
  { to: '/anggota/keuangan', label: 'Keuangan', icon: <CreditCardIcon className="w-6 h-6 mb-1" /> },
  { to: '/anggota/pinjaman', label: 'Pinjaman', icon: <CalculatorIcon className="w-6 h-6 mb-1" /> },
  { to: '/anggota/profil', label: 'Profil', icon: <UserCircleIcon className="w-6 h-6 mb-1" /> },
];

const BottomNavBar: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const NavLinkClasses = ({ isActive }: { isActive: boolean }) =>
    `bottom-nav-link flex flex-col items-center justify-center text-center w-full pt-1.5 pb-1 transition-colors duration-200 ${
      isActive ? 'is-active text-primary' : 'text-gray-text hover:text-primary'
    }`;
    
  const LogoutButtonClasses = `bottom-nav-link flex flex-col items-center justify-center text-center w-full pt-1.5 pb-1 transition-colors duration-200 text-gray-text hover:text-primary`;

  return (
    <nav className="bottom-member-nav fixed bottom-0 left-0 right-0 bg-background/95 border-t border-zinc-800 z-50 pb-[max(0.35rem,env(safe-area-inset-bottom))]" aria-label="Navigasi anggota">
      <div className="bottom-nav-inner flex justify-around max-w-lg mx-auto px-1 sm:px-2">
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} className={NavLinkClasses}>
            {React.cloneElement(item.icon as React.ReactElement, { className: 'w-4 h-4 sm:w-5 sm:h-5 mb-0.5' })}
            <span className="text-[10px] sm:text-[11px] font-medium">{item.label}</span>
          </NavLink>
        ))}
        <button onClick={handleLogout} className={LogoutButtonClasses}>
            <LogoutIcon className="w-4 h-4 sm:w-5 sm:h-5 mb-0.5" />
            <span className="text-[10px] sm:text-[11px] font-medium">Logout</span>
        </button>
      </div>
    </nav>
  );
};

export default BottomNavBar;