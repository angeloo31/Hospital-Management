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
  Cross,
  Menu,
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
  const { isDoctor, isSecretaire } = usePermissions();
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
      to: '/consultations/new',
      icon: FileText,
      label: t('nav.new_consultation'),
      show: isDoctor,
    },
    { to: '/profile', icon: User, label: t('nav.profile'), always: true },
  ].filter((item) => item.always || item.show);

  return (
    <aside
      className={`
        ${collapsed ? 'w-16' : 'w-64'} 
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        bg-medical-sidebar dark:bg-slate-950 flex flex-col transition-all duration-300 shadow-sidebar fixed h-full z-30
      `}
    >
      {/* Logo + Toggle */}
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-4 py-5 border-b border-white/10`}>
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center">
              <Cross className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-white font-bold text-sm leading-tight">Hospital RDV</p>
              <p className="text-medical-sidebarText text-[10px]">{t('common.rdv_management', { defaultValue: 'RDV Management' })}</p>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center">
            <Cross className="w-4 h-4 text-white" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:block text-medical-sidebarText hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
        >
          {collapsed ? <Menu className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden text-medical-sidebarText hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
        >
          <Cross className="w-4 h-4 rotate-45 transform" />
        </button>
      </div>

      {/* User info */}
      {!collapsed && user && (
        <div className="px-4 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-teal-500 flex items-center justify-center flex-shrink-0">
              <span className="text-white text-sm font-bold">
                {user.firstName.charAt(0)}{user.lastName.charAt(0)}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-white text-sm font-semibold truncate">
                {user.firstName} {user.lastName}
              </p>
              <span
                className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-0.5 ${RoleColors[user.role as keyof typeof RoleColors]}`}
              >
                {t(`roles.${user.role.toLowerCase()}`)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : ''} ${collapsed ? 'justify-center md:px-0' : ''}`
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-white/10">
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className={`sidebar-link w-full ${collapsed ? 'justify-center' : ''} hover:bg-red-900/30 hover:text-red-300`}
          title={collapsed ? t('nav.logout') : undefined}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span>{loggingOut ? t('nav.logout') + '...' : t('nav.logout')}</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
