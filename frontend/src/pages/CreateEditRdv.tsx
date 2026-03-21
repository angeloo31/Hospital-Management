import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ChevronLeft, Save, Loader2, AlertCircle } from 'lucide-react';
import { rdvApi, patientApi, authApi, consultationApi, serviceApi } from '../services/api';
import { RendezVous, Patient, User, CreateRdvDto, CreateConsultationDto, Service } from '../types';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';
import { AxiosError } from 'axios';
import { CreatePatientModal } from '../components/CreatePatientModal';
import { useTranslation } from 'react-i18next';

// ===== CREATE/EDIT RDV PAGE =====
export const CreateEditRdvPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { isSenior, isSecretaire } = usePermissions();
  const [error, setError] = useState('');
  const [showPatientModal, setShowPatientModal] = useState(false);
  const { t } = useTranslation();
  const isEdit = !!id && id !== 'new';

  const { data: existingRdv } = useQuery({
    queryKey: ['rdv', id],
    queryFn: () => rdvApi.getById(id!).then((r) => r.data.rdv as RendezVous),
    enabled: isEdit,
  });

  const { data: patientsData } = useQuery({
    queryKey: ['patients-list'],
    queryFn: () => patientApi.getAll({ limit: 200 }).then((r) => r.data.patients as Patient[]),
  });

  const { data: doctorsData } = useQuery({
    queryKey: ['doctors'],
    queryFn: () => authApi.getDoctors().then((r) => r.data.doctors as User[]),
  });

  const { data: servicesData } = useQuery({
    queryKey: ['services'],
    queryFn: () => serviceApi.getAll().then((r) => r.data.services as Service[]),
  });

  const mutation = useMutation({
    mutationFn: (data: CreateRdvDto) =>
      isEdit
        ? rdvApi.update(id!, data as unknown as Record<string, unknown>)
        : rdvApi.create(data as unknown as Record<string, unknown>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rdv'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      navigate('/appointments');
    },
    onError: (err: AxiosError<{ message: string }>) => {
      setError(err.response?.data?.message || 'Erreur lors de la sauvegarde');
    },
  });

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<CreateRdvDto>({
    defaultValues: existingRdv ? {
      patient: typeof existingRdv.patient === 'string' ? existingRdv.patient : (existingRdv.patient as Patient)._id,
      medecin: typeof existingRdv.medecin === 'string' ? existingRdv.medecin : (existingRdv.medecin as User)._id,
      service: typeof existingRdv.service === 'string' ? existingRdv.service : (existingRdv.service as Service)._id,
      dateTime: existingRdv.dateTime?.slice(0, 16),
      duration: existingRdv.duration,
      motif: existingRdv.motif,
      notes: existingRdv.notes,
      status: existingRdv.status,
    } : {
      medecin: !isSenior && !isSecretaire ? user?._id : '',
      duration: 30,
    },
  });

  const canSelectDoctor = isSenior || isSecretaire;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <button onClick={() => navigate('/appointments')} className="btn-ghost px-0 text-gray-500">
        <ChevronLeft className="w-4 h-4" /> {t('common.back')}
      </button>

      <div className="card">
        <h2 className="section-title mb-6">
          {isEdit ? t('appointments.edit_rdv_title') : t('appointments.new_rdv_title')}
        </h2>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        <form
          onSubmit={handleSubmit((data) => {
            setError('');
            mutation.mutate(data);
          })}
          className="space-y-5"
        >
          {/* Patient */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="label mb-0">{t('common.patient')} *</label>
              {!isEdit && (
                <button
                  type="button"
                  onClick={() => setShowPatientModal(true)}
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                >
                  + {t('dashboard.new_patient')}
                </button>
              )}
            </div>
            <select
              className={`input-field ${errors.patient ? 'input-error' : ''}`}
              {...register('patient', { required: t('appointments.select_patient') })}
            >
              <option value="">{t('appointments.select_patient')}</option>
              {patientsData?.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.firstName} {p.lastName} — {p.dossierNumber}
                </option>
              ))}
            </select>
            {errors.patient && <p className="text-red-500 text-xs mt-1">{errors.patient.message}</p>}
          </div>

          {/* Doctor */}
          <div>
            <label className="label">{t('common.doctor')} *</label>
            {canSelectDoctor ? (
              <select
                className={`input-field ${errors.medecin ? 'input-error' : ''}`}
                {...register('medecin', { required: t('appointments.select_doctor') })}
              >
                <option value="">{t('appointments.select_doctor')}</option>
                {doctorsData?.map((d) => (
                  <option key={d._id} value={d._id}>
                    Dr. {d.firstName} {d.lastName} — {d.grade === 'SENIOR' ? t('roles.senior') : t('roles.junior')}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className="input-field bg-gray-50"
                value={`Dr. ${user?.firstName} ${user?.lastName}`}
                disabled
              />
            )}
            {errors.medecin && <p className="text-red-500 text-xs mt-1">{errors.medecin.message}</p>}
          </div>

          {/* Service */}
          <div>
            <label className="label">{t('common.service')} *</label>
            <select
              className={`input-field ${errors.service ? 'input-error' : ''}`}
              {...register('service', { required: t('appointments.select_service') })}
            >
              <option value="">{t('appointments.select_service')}</option>
              {servicesData?.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.nomService}
                </option>
              ))}
            </select>
            {errors.service && <p className="text-red-500 text-xs mt-1">{errors.service.message}</p>}
          </div>

          {/* Date Time + Duration */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('appointments.date_time')} *</label>
              <input
                type="datetime-local"
                className={`input-field ${errors.dateTime ? 'input-error' : ''}`}
                {...register('dateTime', { required: t('appointments.date_time') })}
              />
              {errors.dateTime && <p className="text-red-500 text-xs mt-1">{errors.dateTime.message}</p>}
            </div>
            <div>
              <label className="label">{t('common.duration')} ({t('common.minutes')})</label>
              <select className="input-field" {...register('duration', { valueAsNumber: true })}>
                {[15, 20, 30, 45, 60, 90, 120].map((d) => (
                  <option key={d} value={d}>{d} {t('common.minutes')}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Status (Only in Edit Mode) */}
          {isEdit && (
            <div>
              <label className="label">{t('common.status', { defaultValue: 'Statut' })}</label>
              <select className={`input-field ${errors.status ? 'input-error' : ''}`} {...register('status')}>
                <option value="PLANIFIE">{t('appointments.planifie', { defaultValue: 'Planifié' })}</option>
                <option value="CONFIRME">{t('appointments.confirme', { defaultValue: 'Confirmé' })}</option>
                <option value="EN_COURS">{t('appointments.en_cours', { defaultValue: 'En cours' })}</option>
                <option value="TERMINE">{t('appointments.termine', { defaultValue: 'Terminé' })}</option>
                <option value="ANNULE">{t('appointments.annule', { defaultValue: 'Annulé' })}</option>
              </select>
            </div>
          )}

          {/* Motif */}
          <div>
            <label className="label">{t('common.motif')} *</label>
            <input
              className={`input-field ${errors.motif ? 'input-error' : ''}`}
              placeholder={t('appointments.motif_placeholder')}
              {...register('motif', { required: t('common.motif'), minLength: { value: 3, message: t('common.motif') } })}
            />
            {errors.motif && <p className="text-red-500 text-xs mt-1">{errors.motif.message}</p>}
          </div>

          {/* Notes */}
          <div>
            <label className="label">{t('common.notes')} ({t('common.optional', { defaultValue: 'optional' })})</label>
            <textarea
              className="input-field resize-none"
              rows={3}
              placeholder={t('appointments.notes_placeholder')}
              {...register('notes')}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate('/appointments')} className="btn-secondary flex-1">
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? t('common.save') : t('dashboard.new_rdv')}
            </button>
          </div>
        </form>
      </div>

      {showPatientModal && (
        <CreatePatientModal
          onClose={() => setShowPatientModal(false)}
          onSuccess={(newPatientId) => {
            setShowPatientModal(false);
            setValue('patient', newPatientId, { shouldValidate: true });
          }}
        />
      )}
    </div>
  );
};

// ===== CREATE CONSULTATION PAGE =====
export const ConsultationCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { canCreateConsultations } = usePermissions();
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const [rdvSearch, setRdvSearch] = useState('');

  const { data: rdvsData } = useQuery({
    queryKey: ['rdv-for-consultation', rdvSearch],
    queryFn: () =>
      rdvApi.getAll({ limit: 100 }).then((r) => r.data.rdvs as RendezVous[]),
  });

  const mutation = useMutation({
    mutationFn: (data: CreateConsultationDto) =>
      consultationApi.create(data as unknown as Record<string, unknown>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rdv'] });
      navigate('/appointments');
    },
    onError: (err: AxiosError<{ message: string }>) => {
      setError(err.response?.data?.message || 'Erreur lors de la création de la consultation');
    },
  });

  const { register, handleSubmit, formState: { errors } } = useForm<CreateConsultationDto>();

  if (!canCreateConsultations()) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="card text-center max-w-sm">
          <p className="text-gray-500">{t('consultations.doctors_only')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <button onClick={() => navigate('/appointments')} className="btn-ghost px-0 text-gray-500">
        <ChevronLeft className="w-4 h-4" /> {t('common.back')}
      </button>

      <div className="card">
        <h2 className="section-title mb-6">{t('consultations.new_title')}</h2>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        <form
          onSubmit={handleSubmit((data) => { setError(''); mutation.mutate(data); })}
          className="space-y-5"
        >
          {/* RDV selection */}
          <div>
            <label className="label">{t('common.rdv', { defaultValue: 'Appointment' })} *</label>
            <select
              className={`input-field ${errors.rendezvous ? 'input-error' : ''}`}
              {...register('rendezvous', { required: t('consultations.select_rdv') })}
            >
              <option value="">{t('consultations.select_rdv')}</option>
              {rdvsData?.map((rdv) => {
                const p = rdv.patient as Patient;
                return (
                  <option key={rdv._id} value={rdv._id}>
                    {p?.firstName} {p?.lastName} — {rdv.motif}
                  </option>
                );
              })}
            </select>
            {errors.rendezvous && <p className="text-red-500 text-xs mt-1">{errors.rendezvous.message}</p>}
          </div>

          {/* Diagnostic */}
          <div>
            <label className="label">{t('consultations.diagnostic')} *</label>
            <input
              className={`input-field ${errors.diagnosticPrincipal ? 'input-error' : ''}`}
              placeholder={t('consultations.diagnostic')}
              {...register('diagnosticPrincipal', { required: t('consultations.diagnostic'), minLength: { value: 3, message: t('consultations.diagnostic') } })}
            />
            {errors.diagnosticPrincipal && <p className="text-red-500 text-xs mt-1">{errors.diagnosticPrincipal.message}</p>}
          </div>

          {/* Examen clinique */}
          <div>
            <label className="label">{t('consultations.clinical_exam')} *</label>
            <textarea
              className={`input-field resize-none ${errors.examenClinique ? 'input-error' : ''}`}
              rows={4}
              placeholder={t('consultations.exam_placeholder')}
              {...register('examenClinique', { required: t('consultations.clinical_exam') })}
            />
            {errors.examenClinique && <p className="text-red-500 text-xs mt-1">{errors.examenClinique.message}</p>}
          </div>

          {/* Conclusion */}
          <div>
            <label className="label">{t('consultations.conclusion')} *</label>
            <textarea
              className={`input-field resize-none ${errors.conclusion ? 'input-error' : ''}`}
              rows={3}
              placeholder={t('consultations.conclusion_placeholder')}
              {...register('conclusion', { required: t('consultations.conclusion') })}
            />
            {errors.conclusion && <p className="text-red-500 text-xs mt-1">{errors.conclusion.message}</p>}
          </div>

          {/* Traitement */}
          <div>
            <label className="label">{t('consultations.treatment')}</label>
            <textarea
              className="input-field resize-none"
              rows={3}
              placeholder={t('consultations.treatment_placeholder')}
              {...register('traitementPrescrit')}
            />
          </div>

          {/* Recommendations */}
          <div>
            <label className="label">{t('consultations.recommendations')}</label>
            <textarea
              className="input-field resize-none"
              rows={2}
              placeholder={t('consultations.rec_placeholder')}
              {...register('recommendations')}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate('/appointments')} className="btn-secondary flex-1">
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {t('consultations.save_consult')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
