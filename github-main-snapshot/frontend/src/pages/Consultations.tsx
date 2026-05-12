import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
    Search,
    Filter,
    FileText,
    User,
    ChevronRight,
    X,
    Loader2,
    Calendar,
    Stethoscope,
    Edit2,
    Trash2,
    Plus,
    Clock,
} from 'lucide-react';
import { consultationApi } from '../services/api';
import { Consultation, Patient, User as UserType } from '../types';
import { format, parseISO } from 'date-fns';
import { fr, enUS, arSA } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '../hooks/usePermissions';

const dateLocales: Record<string, any> = { fr, en: enUS, ar: arSA };

const ConsultationsPage: React.FC = () => {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const { isSecretaire, isDoctor, isAdmin } = usePermissions();
    const currentLocale = dateLocales[i18n.language.substring(0, 2)] || fr;

    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    const { data, isLoading } = useQuery({
        queryKey: ['consultations', dateFrom, dateTo],
        queryFn: () =>
            consultationApi
                .getAll({
                    ...(dateFrom && { dateFrom }),
                    ...(dateTo && { dateTo }),
                    limit: 100,
                })
                .then((r) => r.data.consultations as Consultation[]),
        enabled: !isSecretaire,
    });

    const consultations = data || [];

    // Client-side filtering for patient name
    const filteredConsultations = consultations.filter((c) => {
        const patient = c.patient as Patient;
        if (!patient || !patient._id) return false; // Skip consultations without a valid patient
        
        const fullName = `${patient?.firstName} ${patient?.lastName}`.toLowerCase();
        return fullName.includes(searchTerm.toLowerCase());
    });

    if (isSecretaire) {
        return (
            <div className="flex flex-col items-center justify-center py-20 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
                <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
                    <X className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('common.access_denied')}</h2>
                <p className="text-gray-500 dark:text-slate-400 mt-2 text-center max-w-md">
                    {t('consultations.doctors_only')}
                </p>
                <button onClick={() => navigate('/dashboard')} className="btn-primary mt-6">
                    {t('common.back_to_dashboard')}
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="page-title">{t('consultations.title')}</h1>
                    <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
                        {t('consultations.subtitle', { count: filteredConsultations.length, defaultValue: `Liste des consultations médicales (${filteredConsultations.length})` })}
                    </p>
                </div>
                {(isDoctor || isAdmin) && (
                    <button onClick={() => navigate('/consultations/new')} className="btn-primary">
                        <Plus className="w-4 h-4" /> {t('nav.new_consultation')}
                    </button>
                )}
            </div>

            {/* Toolbar */}
            <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 dark:text-slate-500" />
                    <input
                        type="text"
                        className="input-field pl-11 py-3"
                        placeholder={t('patients.search_placeholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-1">
                        <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                            <Calendar className="w-3.5 h-3.5" />
                            {t('common.period')}
                        </div>
                        <input
                            type="date"
                            className="border-none bg-transparent focus:ring-0 text-sm py-1.5 rounded-lg text-gray-600 dark:text-slate-300"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                        />
                        <span className="text-gray-300">→</span>
                        <input
                            type="date"
                            className="border-none bg-transparent focus:ring-0 text-sm py-1.5 rounded-lg text-gray-600 dark:text-slate-300"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                        />
                    </div>

                    {(searchTerm || dateFrom || dateTo) && (
                        <button
                            onClick={() => { setSearchTerm(''); setDateFrom(''); setDateTo(''); }}
                            className="btn-ghost text-xs whitespace-nowrap"
                        >
                            <X className="w-3 h-3" /> {t('common.reset')}
                        </button>
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="card p-0 overflow-hidden border-none shadow-premium bg-medical-card dark:bg-slate-800">
                {isLoading ? (
                    <div className="flex items-center justify-center py-24">
                        <div className="flex flex-col items-center gap-3">
                            <Loader2 className="w-10 h-10 text-primary-500 animate-spin" />
                            <p className="text-sm font-medium text-gray-400 dark:text-slate-500">{t('common.loading')}</p>
                        </div>
                    </div>
                ) : filteredConsultations.length === 0 ? (
                    <div className="text-center py-24 bg-white/50 dark:bg-slate-800/50">
                        <div className="w-20 h-20 bg-gray-50 dark:bg-slate-700/50 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-gray-100 dark:border-slate-700">
                            <Stethoscope className="w-10 h-10 text-gray-200 dark:text-slate-600" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t('consultations.no_consultations_found', { defaultValue: 'Aucune consultation trouvée' })}</h3>
                        <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">{t('consultations.clear_filters', { defaultValue: 'Essayez de modifier vos filtres ou effectuez une nouvelle consultation' })}</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100 dark:divide-slate-700">
                        {filteredConsultations.map((c) => {
                            const patient = c.patient as Patient;
                            const medecin = c.medecin as UserType;
                            const creator = c.createdBy as UserType;
                            const date = parseISO(c.createdAt || new Date().toISOString());

                            return (
                                <div
                                    key={c._id}
                                    className="px-6 py-5 flex items-start gap-5 hover:bg-primary-50/30 dark:hover:bg-slate-700/30 transition-all cursor-pointer group"
                                    onClick={() => {
                                        if (patient?._id) {
                                            navigate(`/patients/${patient._id}?tab=consultations`);
                                        } else {
                                            console.warn('Patient not found for consultation', c._id);
                                        }
                                    }}
                                >
                                    <div className="min-w-[4.5rem] text-center pt-1">
                                        <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1">
                                            {format(date, 'MMM', { locale: currentLocale })}
                                        </p>
                                        <p className="text-2xl font-black text-primary-600 leading-none">
                                            {format(date, 'dd')}
                                        </p>
                                        <p className="text-[10px] text-gray-400 font-medium mt-1">
                                            {format(date, 'yyyy')}
                                        </p>
                                    </div>                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-4 mb-2">
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-bold text-gray-900 dark:text-white group-hover:text-primary-700 dark:group-hover:text-primary-400 transition-colors truncate">
                                                    {patient?.firstName} {patient?.lastName}
                                                </h4>
                                                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                                    <span className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400 whitespace-nowrap">
                                                        <span className="w-1.5 h-1.5 bg-teal-400 rounded-full"></span>
                                                        {patient?.dossierNumber}
                                                    </span>
                                                    <span className="text-gray-300 dark:text-slate-600">•</span>
                                                    <span className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400 whitespace-nowrap">
                                                        <User className="w-3 h-3 text-gray-400 dark:text-slate-500" />
                                                        Dr. {medecin?.firstName} {medecin?.lastName}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-2">
                                                <span className="text-[10px] bg-white dark:bg-slate-800 px-2.5 py-1 rounded-full border border-gray-100 dark:border-slate-700 shadow-sm font-bold text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                                                    <Clock className="w-3 h-3 text-primary-400" />
                                                    {format(date, 'HH:mm')}
                                                </span>
                                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                                    {(isDoctor || isAdmin) && (
                                                        <>
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    navigate(`/patients/${patient?._id}`);
                                                                }}
                                                                className="p-1.5 text-primary-600 bg-white dark:bg-slate-800 hover:bg-primary-50 rounded-lg border border-gray-100 dark:border-slate-700 shadow-sm transition-all"
                                                                title={t('ordonnance.add', { defaultValue: 'Prescription' })}
                                                            >
                                                                <FileText className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    navigate(`/consultations/${c._id}`);
                                                                }}
                                                                className="p-1.5 text-amber-600 bg-white dark:bg-slate-800 hover:bg-amber-50 rounded-lg border border-gray-100 dark:border-slate-700 shadow-sm transition-all"
                                                                title={t('common.edit')}
                                                            >
                                                                <Edit2 className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    // We would need a mutation here, but for now we'll navigate if we want to confirm or just let it handled in PatientDetail 
                                                                    // For consistency, let's just use navigate to patient detail
                                                                    navigate(`/patients/${patient?._id}`);
                                                                }}
                                                                className="p-1.5 text-red-600 bg-white dark:bg-slate-800 hover:bg-red-50 rounded-lg border border-gray-100 dark:border-slate-700 shadow-sm transition-all"
                                                                title={t('common.delete')}
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="bg-white/60 dark:bg-slate-700/60 p-3 rounded-xl border border-white dark:border-slate-600">
                                                <p className="text-[10px] font-bold text-primary-500 uppercase tracking-widest mb-1.5">Diagnostic</p>
                                                <p className="text-sm text-gray-700 dark:text-gray-200 font-medium line-clamp-1 leading-relaxed">
                                                    {c.diagnosticPrincipal}
                                                </p>
                                            </div>
                                            <div className="bg-white/60 dark:bg-slate-700/60 p-3 rounded-xl border border-white dark:border-slate-600">
                                                <p className="text-[10px] font-bold text-teal-500 uppercase tracking-widest mb-1.5">Conclusion</p>
                                                <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-1 leading-relaxed italic">
                                                    "{c.conclusion}"
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="pt-2">
                                        <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center border border-gray-100 dark:border-slate-700 shadow-sm opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                                            <ChevronRight className="w-4 h-4 text-primary-500" />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ConsultationsPage;
