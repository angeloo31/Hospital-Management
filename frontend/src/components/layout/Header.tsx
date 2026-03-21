import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, Moon, Sun, Globe, Menu } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  setMobileOpen: (open: boolean) => void;
}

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
      return t('nav.patient_file', 'Fiche Patient');
    }
    if (location.pathname.startsWith('/appointments/') && location.pathname !== '/appointments/new') {
      return t('nav.rdv_detail', 'Détail du rendez-vous');
    }
    let key = location.pathname.substring(1);
    if (key === 'consultations/new') key = 'new_consultation';
    return t(`nav.${key}`, 'Hospital RDV');
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('header.greeting_morning');
    if (hour < 18) return t('header.greeting_afternoon');
    return t('header.greeting_evening');
  };

  return (
    <header className="h-16 bg-white dark:bg-[#111827] border-b border-gray-100 dark:border-slate-800 px-4 md:px-6 flex items-center justify-between sticky top-0 z-10 shadow-sm dark:shadow-slate-900/50">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="md:hidden p-2 rounded-xl text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-base font-bold text-gray-900 dark:text-white leading-tight">
            {getTitle()}
          </h1>
          <p className="text-xs text-gray-400 dark:text-slate-500 hidden lg:block leading-tight">
            {getGreeting()}, {user?.firstName}
          </p>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">

        {/* Language Selector */}
        <div className="relative">
          <button
            onClick={() => { setLangOpen(!langOpen); setNotifOpen(false); }}
            className="btn-ghost px-2.5 py-2 text-xs font-semibold flex items-center gap-1.5 uppercase tracking-wide"
          >
            <Globe className="w-4 h-4" />
            <span className="hidden sm:inline">{i18n.language.substring(0, 2)}</span>
          </button>
          {langOpen && (
            <div className="absolute right-0 top-12 w-36 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-xl py-1.5 z-50 overflow-hidden">
              {[
                { code: 'fr', label: 'Français' },
                { code: 'en', label: 'English' },
                { code: 'ar', label: 'العربية' },
              ].map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => changeLanguage(lang.code)}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${i18n.language.startsWith(lang.code)
                      ? 'font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20'
                      : 'text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700/60'
                    }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="btn-ghost p-2.5 rounded-xl"
          title={theme === 'light' ? 'Mode sombre' : 'Mode clair'}
        >
          {theme === 'light'
            ? <Moon className="w-4.5 h-4.5 text-gray-500" />
            : <Sun className="w-4.5 h-4.5 text-amber-400" />
          }
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => { setNotifOpen(!notifOpen); setLangOpen(false); }}
            className="btn-ghost p-2.5 rounded-xl relative"
          >
            <Bell className="w-4.5 h-4.5 text-gray-500 dark:text-slate-400" />
            <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-500 rounded-full shadow-sm shadow-red-500/50" />
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-12 w-72 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-xl p-5 z-50">
              <p className="text-sm font-bold text-gray-800 dark:text-white mb-3">{t('header.notifications')}</p>
              <div className="flex flex-col items-center py-6 gap-2">
                <Bell className="w-8 h-8 text-gray-200 dark:text-slate-700" />
                <p className="text-xs text-gray-400 dark:text-slate-500">{t('header.no_notifications')}</p>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar */}
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-teal-500 flex items-center justify-center ml-2 cursor-pointer shadow-md shadow-primary-500/20 hover:shadow-lg hover:shadow-primary-500/30 transition-all" onClick={() => navigate('/profile')}>
          <span className="text-white text-xs font-bold">
            {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
          </span>
        </div>
      </div>
    </header>
  );
};

export default Header;
