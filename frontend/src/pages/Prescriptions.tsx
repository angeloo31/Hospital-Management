import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { 
    Search, 
    FileText, 
    User, 
    Printer, 
    Trash2, 
    Edit2, 
    Loader2, 
    Calendar,
    ClipboardList,
    Plus,
    Clock,
    ChevronRight,
    X,
    AlertCircle,
} from 'lucide-react';
import { ordonnanceApi, patientApi, consultationApi } from '../services/api';
import { Ordonnance, Patient, User as UserType } from '../types';
import { format } from 'date-fns';
import { fr, enUS, arSA } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '../hooks/usePermissions';
import PrescriptionModal from '../components/PrescriptionModal';

const dateLocales: Record<string, any> = { fr, en: enUS, ar: arSA };

const PrescriptionsPage: React.FC = () => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { t, i18n } = useTranslation();
    const { isDoctor, isAdmin } = usePermissions();
    const currentLocale = dateLocales[i18n.language.substring(0, 2)] || fr;

    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingOrdonnance, setEditingOrdonnance] = useState<Ordonnance | null>(null);

    // ── New Prescription Wizard ──────────────────────────────────────────────
    type WizardStep = 'patient' | 'consultation' | 'write';
    const [wizardOpen, setWizardOpen] = useState(false);
    const [wizardStep, setWizardStep] = useState<WizardStep>('patient');
    const [wizardPatient, setWizardPatient] = useState<Patient | null>(null);
    const [wizardConsultationId, setWizardConsultationId] = useState('');
    const [wizardPatientSearch, setWizardPatientSearch] = useState('');

    const { data: allPatients } = useQuery({
        queryKey: ['patients-list'],
        queryFn: () => patientApi.getAll().then(r => r.data.patients as Patient[]),
        enabled: wizardOpen && wizardStep === 'patient',
    });

    const { data: patientConsultations, isLoading: consultLoading } = useQuery({
        queryKey: ['consultations-for-patient', wizardPatient?._id],
        queryFn: () => consultationApi.getByPatient(wizardPatient!._id).then(r => r.data.consultations as any[]),
        enabled: !!wizardPatient && wizardStep === 'consultation',
    });

    const createMutation = useMutation({
        mutationFn: (data: any) => ordonnanceApi.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['ordonnances-global'] });
            closeWizard();
        },
    });

    const closeWizard = () => {
        setWizardOpen(false);
        setWizardStep('patient');
        setWizardPatient(null);
        setWizardConsultationId('');
        setWizardPatientSearch('');
    };

    const { data, isLoading } = useQuery({
        queryKey: ['ordonnances-global'],
        queryFn: () => ordonnanceApi.getAll().then(r => r.data.ordonnances as Ordonnance[]),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => ordonnanceApi.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['ordonnances-global'] });
        }
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }: { id: string, data: any }) => ordonnanceApi.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['ordonnances-global'] });
            setIsModalOpen(false);
            setEditingOrdonnance(null);
        }
    });

    const prescriptions = data || [];

    const filteredPrescriptions = prescriptions.filter(p => {
        const patient = p.patient as unknown as Patient;
        const patientName = `${patient?.firstName} ${patient?.lastName}`.toLowerCase();
        const medNames = p.medications.map(m => m.name.toLowerCase()).join(' ');
        return patientName.includes(searchTerm.toLowerCase()) || medNames.includes(searchTerm.toLowerCase());
    });

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-24">
                <Loader2 className="w-10 h-10 text-primary-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="page-title">{t('ordonnance.title', { defaultValue: 'Ordonnances' })}</h1>
                    <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
                        {t('ordonnance.subtitle', { count: filteredPrescriptions.length, defaultValue: `Gestion des prescriptions médicales (${filteredPrescriptions.length})` })}
                    </p>
                </div>
                {(isDoctor || isAdmin) && (
                    <button 
                        onClick={() => { setWizardOpen(true); setWizardStep('patient'); }} 
                        className="btn-primary"
                    >
                        <Plus className="w-4 h-4" /> {t('ordonnance.add', { defaultValue: 'Nouvelle Prescription' })}
                    </button>
                )}
            </div>

            <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400 dark:text-slate-500" />
                    <input
                        type="text"
                        className="input-field pl-11 py-3"
                        placeholder={t('ordonnance.search_placeholder', { defaultValue: 'Rechercher par patient ou médicament...' })}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="card p-0 overflow-hidden border-none shadow-premium bg-medical-card dark:bg-slate-800">
                {filteredPrescriptions.length === 0 ? (
                    <div className="text-center py-24 bg-white/50 dark:bg-slate-800/50">
                        <div className="w-20 h-20 bg-gray-50 dark:bg-slate-700/50 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-gray-100 dark:border-slate-700">
                            <ClipboardList className="w-10 h-10 text-gray-200 dark:text-slate-600" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{t('ordonnance.no_prescriptions_found', { defaultValue: 'Aucune ordonnance trouvée' })}</h3>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4">
                        {filteredPrescriptions.map((p) => {
                            const patient = p.patient as unknown as Patient;
                            const medecin = p.medecin as unknown as UserType;
                            
                            return (
                                <div key={p._id} className="bg-white dark:bg-slate-900/50 rounded-2xl border border-gray-100 dark:border-slate-700 p-5 shadow-sm hover:shadow-md transition-all group border-l-4 border-l-primary-500">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-primary-50 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
                                                <User className="w-5 h-5 text-primary-500" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-gray-900 dark:text-white group-hover:text-primary-600 transition-colors truncate max-w-[150px]">
                                                    {patient?.firstName} {patient?.lastName}
                                                </h4>
                                                <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">{patient?.dossierNumber}</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                            <button 
                                                onClick={() => navigate(`/ordonnance/${p._id}/print`)}
                                                className="p-1.5 text-gray-400 hover:text-primary-500"
                                                title={t('common.print')}
                                            >
                                                <Printer className="w-4 h-4" />
                                            </button>
                                            {(isDoctor || isAdmin) && (
                                                <>
                                                    <button 
                                                        onClick={() => {
                                                            setEditingOrdonnance(p);
                                                            setIsModalOpen(true);
                                                        }}
                                                        className="p-1.5 text-gray-400 hover:text-amber-500"
                                                        title={t('common.edit')}
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </button>
                                                    <button 
                                                        onClick={() => {
                                                            if (window.confirm(t('common.confirm_delete'))) {
                                                                deleteMutation.mutate(p._id);
                                                            }
                                                        }}
                                                        className="p-1.5 text-gray-400 hover:text-red-500"
                                                        title={t('common.delete')}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between text-xs py-1.5 px-3 bg-gray-50 dark:bg-slate-800 rounded-lg">
                                            <span className="text-gray-500 font-medium flex items-center gap-1.5">
                                                <Calendar className="w-3.5 h-3.5" />
                                                {format(new Date(p.createdAt), 'dd/MM/yyyy')}
                                            </span>
                                            <span className="text-gray-500 font-medium flex items-center gap-1.5">
                                                <Clock className="w-3.5 h-3.5" />
                                                {format(new Date(p.createdAt), 'HH:mm')}
                                            </span>
                                        </div>

                                        <div className="py-2">
                                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                                <ClipboardList className="w-3 h-3" />
                                                {p.medications.length} {t('ordonnance.medications', { defaultValue: 'Médicaments' })}
                                            </p>
                                            <div className="space-y-1.5">
                                                {p.medications.slice(0, 3).map((m, idx) => (
                                                    <div key={idx} className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                                                        <span className="w-1 h-1 bg-primary-400 rounded-full"></span>
                                                        <span className="font-semibold">{m.name}</span>
                                                        <span className="text-gray-400 text-[10px]">({m.dosage})</span>
                                                    </div>
                                                ))}
                                                {p.medications.length > 3 && (
                                                    <p className="text-[10px] text-gray-400 italic pl-3">+ {p.medications.length - 3} {t('common.more', { defaultValue: 'de plus' })}...</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-4 pt-4 border-t border-gray-50 dark:border-slate-800 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center">
                                                <User className="w-3 h-3 text-teal-600" />
                                            </div>
                                            <p className="text-[10px] font-medium text-gray-500">Dr. {medecin?.firstName} {medecin?.lastName}</p>
                                        </div>
                                        <button 
                                            onClick={() => navigate(`/ordonnance/${p._id}/print`)}
                                            className="text-[10px] font-bold text-primary-600 hover:underline"
                                        >
                                            {t('common.view_details', { defaultValue: 'Voir détails' })}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ── NEW PRESCRIPTION WIZARD ── */}
            {wizardOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg flex flex-col max-h-[92vh] sm:max-h-[88vh]">
                        {/* Header */}
                        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
                            <div>
                                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                    Nouvelle Prescription : Étape {wizardStep === 'patient' ? '1/2' : '2/2'}
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    {wizardStep === 'patient' 
                                        ? 'Sélectionnez le patient concerné' 
                                        : `Sélectionnez la consultation de ${wizardPatient?.firstName} ${wizardPatient?.lastName}`
                                    }
                                </p>
                            </div>
                            <button
                                onClick={closeWizard}
                                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                <X className="w-5 h-5 text-slate-500" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
                            {wizardStep === 'patient' && (
                                <div className="space-y-4">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            type="text"
                                            className="input-field pl-9 py-2 text-sm"
                                            placeholder="Rechercher un patient par nom..."
                                            value={wizardPatientSearch}
                                            onChange={(e) => setWizardPatientSearch(e.target.value)}
                                            autoFocus
                                        />
                                    </div>

                                    <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-1">
                                        {(allPatients ?? [])
                                            .filter(p => `${p.firstName} ${p.lastName}`.toLowerCase().includes(wizardPatientSearch.toLowerCase()) || p.dossierNumber.toLowerCase().includes(wizardPatientSearch.toLowerCase()))
                                            .slice(0, 15)
                                            .map(p => (
                                                <button
                                                    key={p._id}
                                                    onClick={() => {
                                                        setWizardPatient(p);
                                                        setWizardStep('consultation');
                                                    }}
                                                    className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-850 hover:border-primary-300 hover:bg-primary-50/20 dark:hover:bg-primary-950/10 text-left transition-all group"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-600 dark:text-slate-300">
                                                            {p.firstName.charAt(0)}{p.lastName.charAt(0)}
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-primary-600 dark:group-hover:text-primary-400">
                                                                {p.firstName} {p.lastName}
                                                            </p>
                                                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">{p.dossierNumber}</p>
                                                        </div>
                                                    </div>
                                                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                                                </button>
                                            ))}
                                        {(allPatients ?? []).length === 0 && (
                                            <p className="text-center py-6 text-xs text-slate-400">Aucun patient trouvé.</p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {wizardStep === 'consultation' && (
                                <div className="space-y-4">
                                    <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 font-bold text-xs">
                                            {wizardPatient?.firstName.charAt(0)}{wizardPatient?.lastName.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                Patient : {wizardPatient?.firstName} {wizardPatient?.lastName}
                                            </p>
                                            <p className="text-[10px] text-slate-400">Dossier : {wizardPatient?.dossierNumber}</p>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setWizardPatient(null);
                                                setWizardStep('patient');
                                            }}
                                            className="ml-auto text-[10px] font-bold text-primary-500 hover:underline"
                                        >
                                            Modifier
                                        </button>
                                    </div>

                                    {consultLoading ? (
                                        <div className="flex justify-center py-8">
                                            <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                                        </div>
                                    ) : (patientConsultations ?? []).length === 0 ? (
                                        <div className="p-6 text-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                                            <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-3" />
                                            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-350 mb-1">
                                                Aucune consultation trouvée
                                            </h4>
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-4 max-w-xs mx-auto">
                                                Une ordonnance doit être liée à une consultation. Veuillez d'abord enregistrer une consultation pour ce patient.
                                            </p>
                                            <button
                                                onClick={() => {
                                                    closeWizard();
                                                    navigate('/consultations/new');
                                                }}
                                                className="btn-primary btn-sm mx-auto"
                                            >
                                                Créer une consultation
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                                                Sélectionnez la consultation :
                                            </p>
                                            {(patientConsultations ?? []).map(c => (
                                                <button
                                                    key={c._id}
                                                    onClick={() => {
                                                        setWizardConsultationId(c._id);
                                                        setWizardStep('write');
                                                    }}
                                                    className="w-full text-left p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-primary-300 hover:bg-primary-50/10 dark:hover:bg-primary-950/10 transition-all flex justify-between items-center group"
                                                >
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                                            {format(new Date(c.createdAt || c.date), 'dd MMMM yyyy HH:mm', { locale: fr })}
                                                        </p>
                                                        <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">
                                                            {c.reason || 'Consultation générale'}
                                                        </p>
                                                    </div>
                                                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-slate-100 dark:border-slate-700 flex-shrink-0 bg-slate-50/50 dark:bg-slate-800/50 rounded-b-2xl">
                            <button onClick={closeWizard} className="btn-secondary btn-sm px-4">
                                Annuler
                            </button>
                            {wizardStep === 'consultation' && (
                                <button
                                    onClick={() => setWizardStep('patient')}
                                    className="btn-primary btn-sm px-4"
                                >
                                    Retour
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── PRESCRIPTION MODAL (WRITE STEP) ── */}
            {wizardOpen && wizardStep === 'write' && wizardPatient && wizardConsultationId && (
                <PrescriptionModal
                    isOpen={true}
                    onClose={closeWizard}
                    onSubmit={(data) => {
                        createMutation.mutate(data);
                    }}
                    isSubmitting={createMutation.isPending}
                    patientId={wizardPatient._id}
                    consultationId={wizardConsultationId}
                    patientName={`${wizardPatient.firstName} ${wizardPatient.lastName}`}
                    initialMedications={[]}
                    initialNotes=""
                    isEdit={false}
                />
            )}

            {/* ── EDIT ORDONNANCE MODAL ── */}
            {isModalOpen && editingOrdonnance && (
                <PrescriptionModal
                    isOpen={isModalOpen}
                    onClose={() => {
                        setIsModalOpen(false);
                        setEditingOrdonnance(null);
                    }}
                    onSubmit={(data) => {
                        updateMutation.mutate({ id: editingOrdonnance._id, data });
                    }}
                    isSubmitting={updateMutation.isPending}
                    patientId={(editingOrdonnance.patient as any)?._id || (editingOrdonnance.patient as any)}
                    consultationId={(editingOrdonnance.consultation as any)?._id || (editingOrdonnance.consultation as any)}
                    patientName={`${(editingOrdonnance.patient as any)?.firstName} ${(editingOrdonnance.patient as any)?.lastName}`}
                    initialMedications={editingOrdonnance.medications}
                    initialNotes={editingOrdonnance.notes}
                    isEdit={true}
                />
            )}
        </div>
    );
};

export default PrescriptionsPage;
