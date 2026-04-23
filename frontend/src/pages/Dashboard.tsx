import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  CheckCircle,
  Users,
  TrendingUp,
  ChevronRight,
  Activity,
  FileText,
} from 'lucide-react';
import { rdvApi, userApi } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';
import { RendezVous, RdvStatusLabels, RdvStatusColors, Patient, User } from '../types';
import { format } from 'date-fns';
import { fr, enUS, arSA } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

const dateLocales: Record<string, any> = { fr, en: enUS, ar: arSA };

const StatCard: React.FC<{
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}> = ({ title, value, icon, color, subtitle }) => (
  <div className="stat-card">
    <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center flex-shrink-0`}>
      {icon}
    </div>
    <div>
      <p className="text-gray-500 dark:text-gray-400 text-sm">{title}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
      {subtitle && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{subtitle}</p>}
    </div>
  </div>
);

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { isAdmin } = usePermissions();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const currentLocale = dateLocales[i18n.language] || fr;

  const { data: statsData } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => rdvApi.getStats().then((r) => r.data.stats),
    refetchInterval: 30000,
  });

  const { data: todayData } = useQuery({
    queryKey: ['today-rdv'],
    queryFn: () => rdvApi.getToday().then((r) => r.data.rdvs),
    refetchInterval: 30000,
  });

  const { data: pendingUsersData } = useQuery({
    queryKey: ['pending-users'],
    queryFn: () => userApi.getPending().then((r) => r.data.users),
    enabled: !!isAdmin,
    refetchInterval: 60000,
  });

  const stats = statsData || {
    todayTotal: 0,
    todayInProgress: 0,
    todayCompleted: 0,
    todayPlanned: 0,
    totalPatients: 0,
  };

  const todayRdvs: RendezVous[] = todayData || [];
  const pendingCount = pendingUsersData?.length || 0;

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return t('header.greeting_morning');
    if (h < 18) return t('header.greeting_afternoon');
    return t('header.greeting_evening');
  };

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-primary-600 to-teal-600 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">
              {getGreeting()}, Dr. {user?.firstName} 👋
            </h2>
            <p className="text-white/80 mt-1 text-sm">
              {format(new Date(), "EEEE d MMMM yyyy", { locale: currentLocale })} •{' '}
              {stats.todayTotal} {t('dashboard.today_rdv')}
            </p>
          </div>
          <div className="hidden lg:flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl">
            <Activity className="w-4 h-4 text-white" />
            <span className="text-white text-sm font-medium">{t('dashboard.system_operational')}</span>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('dashboard.today_rdv')}
          value={stats.todayTotal}
          icon={<Calendar className="w-6 h-6 text-blue-600" />}
          color="bg-blue-100"
          subtitle={t('dashboard.total_day')}
        />
        <StatCard
          title={t('dashboard.in_progress')}
          value={stats.todayInProgress}
          icon={<Clock className="w-6 h-6 text-amber-600" />}
          color="bg-amber-100"
          subtitle={t('dashboard.at_moment')}
        />
        <StatCard
          title={t('dashboard.completed')}
          value={stats.todayCompleted}
          icon={<CheckCircle className="w-6 h-6 text-green-600" />}
          color="bg-green-100"
          subtitle={t('dashboard.finished_consults')}
        />
        <StatCard
          title={t('dashboard.total_patients')}
          value={stats.totalPatients}
          icon={<Users className="w-6 h-6 text-purple-600" />}
          color="bg-purple-100"
          subtitle={t('dashboard.in_system')}
        />
        {isAdmin && pendingCount > 0 && (
          <div
            onClick={() => navigate('/admin/users')}
            className="stat-card cursor-pointer border-2 border-amber-200 dark:border-amber-700/50 hover:border-amber-400 dark:hover:border-amber-500 bg-amber-50 dark:bg-amber-900/20 group transition-all"
          >
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/50 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-amber-200 dark:group-hover:bg-amber-800/50 transition-colors">
              <Users className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-amber-700 text-sm font-medium">{t('dashboard.pending_requests', { defaultValue: 'Demandes en attente' })}</p>
              <p className="text-2xl font-bold text-amber-900">{pendingCount}</p>
              <p className="text-xs text-amber-600 mt-0.5">{t('dashboard.click_to_validate', { defaultValue: 'Cliquez pour valider' })}</p>
            </div>
          </div>
        )}
      </div>

      {/* Today's RDV list */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
              <Calendar className="w-4 h-4 text-primary-600" />
            </div>
            <h3 className="section-title">{t('dashboard.today_rdv_list')}</h3>
          </div>
          <button
            onClick={() => navigate('/appointments')}
            className="text-primary-600 text-sm font-medium flex items-center gap-1 hover:gap-2 transition-all"
          >
            {t('dashboard.view_all')} <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {todayRdvs.length === 0 ? (
          <div className="text-center py-10">
            <div className="w-14 h-14 bg-gray-100 dark:bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-3">
              <Calendar className="w-6 h-6 text-gray-400 dark:text-gray-500" />
            </div>
            <p className="text-gray-500 dark:text-gray-400 font-medium">{t('dashboard.no_rdv_today')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayRdvs.map((rdv) => {
              const patient = rdv.patient as Patient;
              const medecin = rdv.medecin as User;
              return (
                <div
                  key={rdv._id}
                  onClick={() => navigate(`/appointments/${rdv._id}`)}
                  className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 dark:border-slate-700 hover:border-primary-200 dark:hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-slate-700/50 cursor-pointer transition-all group"
                >
                  <div className="text-center min-w-[3.5rem]">
                    <p className="text-lg font-bold text-primary-600">
                      {format(new Date(rdv.dateTime), 'HH:mm')}
                    </p>
                    <p className="text-[10px] text-gray-400">{rdv.duration} {t('common.minutes')}</p>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white truncate">
                      {patient?.firstName} {patient?.lastName}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{rdv.motif}</p>
                    {medecin && (
                      <p className="text-xs text-gray-400 dark:text-slate-500 mt-0.5">
                        Dr. {medecin.firstName} {medecin.lastName}
                      </p>
                    )}
                  </div>

                  <span className={`badge ${RdvStatusColors[rdv.status]}`}>
                    {RdvStatusLabels[rdv.status]}
                  </span>

                  <ChevronRight className="w-4 h-4 text-gray-300 dark:text-slate-500 group-hover:text-primary-400 transition-colors" />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: t('dashboard.new_rdv'), icon: Calendar, path: '/appointments/new', color: 'bg-primary-600 hover:bg-primary-700' },
          { label: t('dashboard.new_patient'), icon: Users, path: '/patients/new', color: 'bg-teal-600 hover:bg-teal-700' },
          { label: t('nav.new_consultation', { defaultValue: 'Nouvelle Consultation' }), icon: FileText, path: '/consultations/new', color: 'bg-indigo-600 hover:bg-indigo-700' },
          { label: t('dashboard.view_calendar'), icon: TrendingUp, path: '/calendar', color: 'bg-purple-600 hover:bg-purple-700' },
        ].map((action) => (
          <button
            key={action.path}
            onClick={() => navigate(action.path)}
            className={`${action.color} text-white p-4 rounded-2xl flex items-center gap-3 font-medium transition-all shadow-sm hover:shadow-md`}
          >
            <action.icon className="w-5 h-5" />
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
