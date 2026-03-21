import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Calendar, Phone, Mail, MapPin, User, Edit2, Loader2, Save, X } from 'lucide-react';
import { patientApi, rdvApi, consultationApi } from '../services/api';
import { Patient, RendezVous, Consultation, RdvStatusLabels, RdvStatusColors } from '../types';
import { format, differenceInYears, Locale } from 'date-fns';
import { ar, fr, enUS } from 'date-fns/locale';
import { usePermissions } from '../hooks/usePermissions';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';

const PatientDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation();
  const { canViewConsultations, isSecretaire } = usePermissions();
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'rdv' | 'consultations'>('info');

  const locales: Record<string, Locale> = { fr, ar, en: enUS };
  const currentLocale = locales[i18n.language.substring(0, 2)] || enUS;

  const { data: patientData, isLoading: patientLoading } = useQuery({
    queryKey: ['patient', id],
    queryFn: () => patientApi.getById(id!).then((r) => r.data.patient as Patient),
    enabled: !!id,
  });

  const { data: rdvData } = useQuery({
    queryKey: ['patient-rdv', id],
    queryFn: () => rdvApi.getAll({ patient: id!, limit: 50 }).then((r) => r.data.rdvs as RendezVous[]),
    enabled: !!id,
  });

  const { data: consultationData } = useQuery({
    queryKey: ['patient-consultations', id],
    queryFn: () => consultationApi.getByPatient(id!).then((r) => r.data.consultations as Consultation[]),
    enabled: !!id && canViewConsultations(),
  });

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => patientApi.update(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient', id] });
      setIsEditing(false);
    },
  });

  const { register, handleSubmit, formState: { errors } } = useForm<Patient>({
    values: patientData,
  });

  if (patientLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
      </div>
    );
  }

  if (!patientData) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-400">{t('patients.no_patient_found')}</p>
        <button onClick={() => navigate('/patients')} className="btn-primary mt-4">
          {t('common.back_to_patients')}
        </button>
      </div>
    );
  }

  const p = patientData;
  const age = differenceInYears(new Date(), new Date(p.birthDate));

  const onSubmit = (data: Patient) => {
    updateMutation.mutate({
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      email: data.email,
      address: data.address,
      birthDate: data.birthDate,
    });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Back */}
      <button onClick={() => navigate('/patients')} className="btn-ghost px-0 text-gray-500">
        <ChevronLeft className="w-4 h-4" /> {t('common.back_to_patients')}
      </button>

      {/* Patient banner */}
      <div className="card">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-teal-500 rounded-2xl flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xl font-bold">
              {p.firstName.charAt(0)}{p.lastName.charAt(0)}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {p.firstName} {p.lastName}
                </h2>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  <span className="text-sm text-gray-500">{age} {t('patients.years')}</span>
                  <span className="text-gray-300">•</span>
                  <span className={`badge ${p.gender === 'M' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                    {p.gender === 'M' ? t('patients.male') : t('patients.female')}
                  </span>
                  {p.bloodGroup && (
                    <>
                      <span className="text-gray-300">•</span>
                      <span className="badge bg-red-100 text-red-700">{t('patients.blood_group')} {p.bloodGroup}</span>
                    </>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-teal-700 bg-teal-50 px-3 py-1.5 rounded-lg font-semibold">
                  {p.dossierNumber}
                </span>
                {!isEditing && (
                  <button onClick={() => setIsEditing(true)} className="btn-secondary text-sm py-2">
                    <Edit2 className="w-3.5 h-3.5" /> {t('common.edit')}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-500">
              <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {p.phone}</span>
              {p.email && <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {p.email}</span>}
              {p.address && <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {p.address}</span>}
              {p.createdBy && typeof p.createdBy !== 'string' && (
                <span className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-700/50 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-md text-xs font-medium border border-gray-100 dark:border-slate-600">
                  <User className="w-3 h-3 text-gray-400 dark:text-gray-500" /> {t('common.created_by', { defaultValue: 'Créé par' })}: <b>{p.createdBy.firstName} {p.createdBy.lastName}</b>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit form */}
      {isEditing && (
        <div className="card">
          <h3 className="section-title mb-4">{t('profile.edit_profile')}</h3>
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">{t('common.first_name') || 'Prénom'}</label>
              <input className="input-field" {...register('firstName', { required: true })} />
            </div>
            <div>
              <label className="label">{t('common.last_name') || 'Nom'}</label>
              <input className="input-field" {...register('lastName', { required: true })} />
            </div>
            <div>
              <label className="label">{t('common.phone') || 'Téléphone'}</label>
              <input className="input-field" {...register('phone', { required: true })} />
            </div>
            <div>
              <label className="label">{t('common.email') || 'Email'}</label>
              <input type="email" className="input-field" {...register('email')} />
            </div>
            <div>
              <label className="label">{t('common.birth_date') || 'Date de naissance'}</label>
              <input type="date" className="input-field" {...register('birthDate')} />
            </div>
            <div>
              <label className="label">{t('common.address') || 'Adresse'}</label>
              <input className="input-field" {...register('address')} />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-3">
              <button type="button" onClick={() => setIsEditing(false)} className="btn-secondary">
                <X className="w-4 h-4" /> {t('common.cancel')}
              </button>
              <button type="submit" className="btn-primary" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {t('common.save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-slate-700">
        {[
          { key: 'rdv', label: `${t('nav.appointments')} (${rdvData?.length || 0})` },
          ...(!isSecretaire ? [{ key: 'consultations', label: `${t('consultations.title')} (${consultationData?.length || 0})` }] : []),
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as 'info' | 'rdv' | 'consultations')}
            className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.key
              ? 'border-primary-500 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* RDV tab */}
      {activeTab === 'rdv' && (
        <div className="card p-0 overflow-hidden">
          {!rdvData || rdvData.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-10 h-10 text-gray-200 mx-auto mb-2" />
              <p className="text-gray-400">{t('appointments.no_rdv_found')}</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-slate-700/50">
              {rdvData.map((rdv) => (
                <div
                  key={rdv._id}
                  onClick={() => navigate(`/appointments/${rdv._id}`)}
                  className="px-6 py-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors"
                >
                  <div className="text-center min-w-[4rem]">
                    <p className="text-sm font-bold text-primary-600">
                      {format(new Date(rdv.dateTime), 'HH:mm')}
                    </p>
                    <p className="text-xs text-gray-400">
                      {format(new Date(rdv.dateTime), 'dd/MM/yyyy')}
                    </p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white text-sm truncate">{rdv.motif}</p>
                  </div>
                  <span className={`badge ${RdvStatusColors[rdv.status]}`}>
                    {RdvStatusLabels[rdv.status]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Consultations tab */}
      {activeTab === 'consultations' && !isSecretaire && (
        <div className="space-y-4">
          {!consultationData || consultationData.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-gray-400">{t('consultations.no_consultations', { defaultValue: 'No consultations' })}</p>
            </div>
          ) : (
            consultationData.map((c) => (
              <div key={c._id} className="card">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-gray-500">
                    {format(new Date(c.createdAt), 'dd MMMM yyyy', { locale: currentLocale })}
                  </p>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{t('consultations.diagnostic')}</p>
                    <p className="text-gray-800 dark:text-gray-200 text-sm">{c.diagnosticPrincipal}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{t('consultations.conclusion')}</p>
                    <p className="text-gray-800 dark:text-gray-200 text-sm">{c.conclusion}</p>
                  </div>
                  {c.traitementPrescrit && (
                    <div>
                      <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{t('consultations.treatment')}</p>
                      <p className="text-gray-800 dark:text-gray-200 text-sm">{c.traitementPrescrit}</p>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default PatientDetailPage;
