import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  Calendar,
  Clock,
  User,
  ChevronRight,
  X,
  Loader2,
} from 'lucide-react';
import { rdvApi } from '../services/api';
import { RendezVous, RdvStatus, RdvStatusLabels, RdvStatusColors, Patient, User as UserType } from '../types';
import { format } from 'date-fns';
import { fr, enUS, arSA } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '../hooks/usePermissions';

const dateLocales: Record<string, any> = { fr, en: enUS, ar: arSA };

const AppointmentsPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const currentLocale = dateLocales[i18n.language] || fr;

  const statusOptions: { value: RdvStatus | ''; label: string }[] = [
    { value: '', label: t('appointments.all_statuses') },
    { value: 'PLANIFIE', label: t('appointments.planifie') },
    { value: 'CONFIRME', label: t('appointments.confirme') },
    { value: 'EN_COURS', label: t('appointments.en_cours') },
    { value: 'TERMINE', label: t('appointments.termine') },
    { value: 'ANNULE', label: t('appointments.annule') },
  ];

  const [statusFilter, setStatusFilter] = useState<RdvStatus | ''>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['rdv', statusFilter, dateFrom, dateTo],
    queryFn: () =>
      rdvApi
        .getAll({
          ...(statusFilter && { status: statusFilter }),
          ...(dateFrom && { dateFrom }),
          ...(dateTo && { dateTo }),
          limit: 100,
        })
        .then((r) => r.data.rdvs),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      rdvApi.cancel(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rdv'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setCancelId(null);
      setCancelReason('');
    },
  });

  const rdvs: RendezVous[] = data || [];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Status filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              className="input-field pl-9 py-2.5 pr-8 text-sm w-44 appearance-none cursor-pointer"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as RdvStatus | '')}
            >
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Date filters */}
          <input
            type="date"
            className="input-field py-2.5 text-sm w-40"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            placeholder={t('appointments.date_from')}
          />
          <input
            type="date"
            className="input-field py-2.5 text-sm w-40"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            placeholder={t('appointments.date_to')}
          />

          {(statusFilter || dateFrom || dateTo) && (
            <button
              onClick={() => { setStatusFilter(''); setDateFrom(''); setDateTo(''); }}
              className="btn-ghost text-xs py-2"
            >
              <X className="w-3 h-3" /> {t('common.reset')}
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="card p-0 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700/60 flex items-center justify-between">
          <h3 className="section-title">{t('appointments.title')} ({rdvs.length})</h3>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
          </div>
        ) : rdvs.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-gray-50 dark:bg-slate-800/60 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-gray-100 dark:border-slate-700">
              <Calendar className="w-7 h-7 text-gray-300 dark:text-slate-600" />
            </div>
            <p className="text-gray-400 dark:text-slate-500 font-medium">{t('appointments.no_rdv_found')}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50 dark:divide-slate-700/40">
            {rdvs.map((rdv) => {
              const patient = rdv.patient as Patient;
              const medecin = rdv.medecin as UserType;
              const isActive = ['PLANIFIE', 'CONFIRME'].includes(rdv.status);
              return (
                <div
                  key={rdv._id}
                  className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition-colors group"
                >
                  {/* Date/Time */}
                  <div className="min-w-[5rem] text-center">
                    <p className="text-xs text-gray-400 font-medium">
                      {format(new Date(rdv.dateTime), 'dd MMM', { locale: currentLocale })}
                    </p>
                    <p className="text-base font-bold text-primary-600">
                      {format(new Date(rdv.dateTime), 'HH:mm')}
                    </p>
                  </div>

                  {/* Patient info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-slate-100 truncate">
                      {patient?.firstName} {patient?.lastName}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-slate-400 truncate">{rdv.motif}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400 dark:text-slate-500">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        Dr. {medecin?.firstName} {medecin?.lastName}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {rdv.duration} {t('common.minutes')}
                      </span>
                    </div>
                  </div>

                  {/* Status */}
                  <span className={`badge ${RdvStatusColors[rdv.status]}`}>
                    {t(`appointments.${rdv.status.toLowerCase()}`)}
                  </span>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {/* New Consultation button - for active/confirmed/in-progress appointments */}
                    {['CONFIRME', 'EN_COURS', 'PLANIFIE', 'TERMINE'].includes(rdv.status) && (
                      <button
                        onClick={(e) => { e.stopPropagation(); navigate(`/consultations/new?rdvId=${rdv._id}`); }}
                        className="text-xs px-2.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 rounded-lg transition-colors font-medium whitespace-nowrap"
                        title="Nouvelle consultation"
                      >
                        + Consultation
                      </button>
                    )}
                    {isActive && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setCancelId(rdv._id); }}
                        className="text-red-400 hover:text-red-600 text-xs px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
                      >
                        {t('common.cancel')}
                      </button>
                    )}
                    <button
                      onClick={() => navigate(`/appointments/${rdv._id}`)}
                      className="btn-ghost py-1.5 px-2.5 text-xs flex items-center gap-1"
                      title="Modifier le RDV"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      Modifier
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cancel modal */}
      {cancelId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-700 max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('appointments.cancel_rdv_title')}</h3>
            <p className="text-gray-500 dark:text-slate-400 text-sm mb-4">
              {t('appointments.cancel_rdv_msg')}
            </p>
            <textarea
              className="input-field resize-none"
              rows={3}
              placeholder={t('appointments.cancel_reason_placeholder')}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => { setCancelId(null); setCancelReason(''); }}
                className="btn-secondary flex-1"
              >
                {t('common.back')}
              </button>
              <button
                onClick={() => cancelMutation.mutate({ id: cancelId, reason: cancelReason })}
                disabled={cancelMutation.isPending}
                className="btn-danger flex-1"
              >
                {cancelMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {t('appointments.confirm_cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentsPage;
