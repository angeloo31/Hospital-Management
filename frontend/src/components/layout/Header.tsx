import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, Search, Plus, Moon, Sun, Globe, Menu } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  setMobileOpen: (open: boolean) => void;
}

const routeTitles: Record<string, string> = {
  '/dashboard': 'Tableau de bord',
  '/calendar': 'Calendrier',
  '/appointments': 'Rendez-vous',
  '/appointments/new': 'Nouveau rendez-vous',
  '/patients': 'Patients',
  '/profile': 'Mon profil',
  '/consultations/new': 'Nouvelle consultation',
};

const Header: React.FC<HeaderProps> = ({ setMobileOpen }) => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    setLangOpen(false);
  };

  const getTitle = () => {
    if (location.pathname.startsWith('/patients/') && location.pathname !== '/patients/new') {
      return t('nav.patient_file', 'Patient File');
    }
    if (location.pathname.startsWith('/appointments/') && location.pathname !== '/appointments/new') {
      return t('nav.rdv_detail', 'Appointment Detail');
    }
    
    // Extract path key for translation (e.g. /dashboard -> dashboard)
    let key = location.pathname.substring(1);
    if (key === 'consultations/new') key = 'new_consultation';
    if (key === 'appointments/new') key = 'new_rdv'; // We handle nav.appointments separately but let's just use defaults for now with t()
    
    return t(`nav.${key}`, routeTitles[location.pathname] || 'Hospital RDV');
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('header.greeting_morning');
    if (hour < 18) return t('header.greeting_afternoon');
    return t('header.greeting_evening');
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-800 border-b border-medical-border dark:border-slate-700 px-6 flex items-center justify-between shadow-sm sticky top-0 z-[5]">
      {/* Left: Title & Mobile Toggle */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="md:hidden p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        >
          <Menu className="w-6 h-6" />
        </button>
        <div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">{getTitle()}</h1>
          <p className="text-xs text-gray-400 hidden lg:block">
            {getGreeting()}, {user?.firstName}
          </p>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
      
        {/* Language selector */}
        <div className="relative">
          <button
            onClick={() => setLangOpen(!langOpen)}
            className="btn-ghost px-2 py-2 flex items-center gap-1.5 text-gray-500 dark:text-gray-400 font-medium text-sm"
          >
            <Globe className="w-5 h-5" />
            <span className="uppercase hidden md:inline">{i18n.language.substring(0, 2)}</span>
          </button>
          {langOpen && (
            <div className="absolute right-0 top-12 w-32 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-card-hover py-2 z-50 overflow-hidden">
              <button onClick={() => changeLanguage('fr')} className={`w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-slate-700 text-sm ${i18n.language.startsWith('fr') ? 'font-bold text-primary-600' : 'text-gray-700 dark:text-gray-200'}`}>Français</button>
              <button onClick={() => changeLanguage('en')} className={`w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-slate-700 text-sm ${i18n.language.startsWith('en') ? 'font-bold text-primary-600' : 'text-gray-700 dark:text-gray-200'}`}>English</button>
              <button onClick={() => changeLanguage('ar')} className={`w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-slate-700 text-sm ${i18n.language.startsWith('ar') ? 'font-bold text-primary-600' : 'text-gray-700 dark:text-gray-200'}`}>العربية</button>
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="btn-ghost p-2 text-gray-500 dark:text-gray-400"
          title={t('header.theme_toggle', { defaultValue: 'Toggle theme' })}
        >
          {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
        </button>

        {/* Quick add RDV */}
        <button
          onClick={() => navigate('/appointments/new')}
          className="btn-primary text-xs py-2 px-3 hidden sm:inline-flex"
        >
          <Plus className="w-3.5 h-3.5" />
          {t('header.new_rdv')}
        </button>

        {/* Notifications (placeholder) */}
        <div className="relative">
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="btn-ghost p-2 relative"
          >
            <Bell className="w-5 h-5 text-gray-500" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-12 w-72 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-card-hover p-4 z-50">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">{t('header.notifications')}</p>
              <p className="text-xs text-gray-400 text-center py-4">{t('header.no_notifications')}</p>
            </div>
          )}
        </div>

        {/* User avatar */}
        <div className="w-9 h-9 rounded-full bg-primary-600 flex items-center justify-center ml-1">
          <span className="text-white text-sm font-bold">
            {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
          </span>
        </div>
      </div>
    </header>
  );
};

export default Header;
