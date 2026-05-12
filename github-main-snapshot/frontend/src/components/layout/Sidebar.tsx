import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Calendar,
  ClipboardList,
  Users,
  FileText,
  User,
  LogOut,
  ChevronLeft,
  Menu,
  X,
  Stethoscope,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';
import { RoleLabels, RoleColors } from '../../types';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) => {
  const { user, logout } = useAuth();
  const { isDoctor, isSecretaire, isAdmin } = usePermissions();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    navigate('/login');
    setLoggingOut(false);
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard'), always: true },
    { to: '/calendar', icon: Calendar, label: t('nav.calendar'), always: true },
    { to: '/appointments', icon: ClipboardList, label: t('nav.appointments'), always: true },
    { to: '/patients', icon: Users, label: t('nav.patients'), always: true },
    {
      to: '/admin/users',
      icon: ShieldCheck,
      label: t('nav.users'),
      show: isAdmin,
    },
    {
      to: '/consultations',
      icon: FileText,
      label: t('nav.consultations', { defaultValue: 'Consultations' }),
      show: !isSecretaire,
    },
    {
      to: '/prescriptions',
      icon: ClipboardList,
      label: t('ordonnance.title', { defaultValue: 'Ordonnances' }),
      show: !isSecretaire,
    },
    {
      to: '/admin/logs',
      icon: Activity,
      label: t('nav.activity_logs', { defaultValue: 'Journal d\'activité' }),
      show: isAdmin,
    },
    { to: '/profile', icon: User, label: t('nav.profile'), always: true },
  ].filter((item) => item.always || item.show);

  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`
          ${collapsed ? 'w-[4.5rem]' : 'w-64'} 
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          bg-[#0f1f3d] dark:bg-[#090f1e] flex flex-col
          transition-all duration-300 ease-in-out
          shadow-2xl fixed h-full z-30 border-r border-white/5
        `}
      >
        {/* Logo */}
        <div className={`flex items-center ${collapsed ? 'justify-center px-3' : 'justify-between px-4'} py-5 border-b border-white/8`}>
          {!collapsed && (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-teal-400 to-primary-500 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/30">
                <Stethoscope className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-white font-bold text-sm leading-tight tracking-wide">Hospital</p>
                <p className="text-[#94b3d6]/70 text-[10px] font-medium tracking-widest uppercase">RDV System</p>
              </div>
            </div>
          )}
          {collapsed && (
            <div className="w-9 h-9 bg-gradient-to-br from-teal-400 to-primary-500 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/30">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
          )}

          {/* Desktop collapse button */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden md:flex items-center justify-center w-7 h-7 rounded-lg text-[#94b3d6]/60 hover:text-white hover:bg-white/10 transition-all"
          >
            {collapsed ? <Menu className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          {/* Mobile close button */}
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden flex items-center justify-center w-7 h-7 rounded-lg text-[#94b3d6]/60 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User info */}
        {!collapsed && user && (
          <div className="px-4 py-4 border-b border-white/8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-primary-500 flex items-center justify-center flex-shrink-0 shadow-md">
                <span className="text-white text-sm font-bold">
                  {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-white text-sm font-semibold truncate">
                  {user.firstName} {user.lastName}
                </p>
                <span
                  className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-1 ${RoleColors[user.role as keyof typeof RoleColors]}`}
                >
                  {t(`roles.${user.role.toLowerCase()}`)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Collapsed user avatar */}
        {collapsed && user && (
          <div className="flex justify-center py-3 border-b border-white/8">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-400 to-primary-500 flex items-center justify-center shadow-md" title={`${user.firstName} ${user.lastName}`}>
              <span className="text-white text-xs font-bold">
                {user.firstName.charAt(0)}{user.lastName.charAt(0)}
              </span>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'sidebar-link-active' : ''} ${collapsed ? 'justify-center' : ''}`
              }
              title={collapsed ? item.label : undefined}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-2 py-4 border-t border-white/8">
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className={`sidebar-link w-full text-red-400/80 hover:bg-red-900/20 hover:text-red-300 ${collapsed ? 'justify-center' : ''}`}
            title={collapsed ? t('nav.logout') : undefined}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span className="truncate">{loggingOut ? t('nav.logout') + '...' : t('nav.logout')}</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
