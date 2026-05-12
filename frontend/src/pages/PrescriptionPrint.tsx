import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ordonnanceApi } from '../services/api';
import { Ordonnance, Patient, User } from '../types';
import { differenceInYears, format } from 'date-fns';
import { Printer, ChevronLeft, Loader2, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const DEFAULT_SERVICE_NAME = 'Chirurgie Generale et Cancerogene';

const PrescriptionPrint: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { data: ordonnance, isLoading, error } = useQuery({
    queryKey: ['ordonnance', id],
    queryFn: () => ordonnanceApi.getById(id!).then((r) => r.data.ordonnance as Ordonnance),
    enabled: !!id,
  });

  useEffect(() => {
    if (ordonnance) {
      document.title = `Ordonnance_${(ordonnance.patient as Patient).lastName}_${format(new Date(ordonnance.date), 'ddMMyyyy')}`;
    }
  }, [ordonnance]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <Loader2 className="w-10 h-10 text-primary-500 animate-spin mb-4" />
        <p className="text-gray-500 font-medium">{t('common.loading')}</p>
      </div>
    );
  }

  if (error || !ordonnance) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center p-6">
        <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-6">
          <FileText className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('ordonnance.not_found', { defaultValue: 'Ordonnance introuvable' })}</h2>
        <p className="text-gray-500 mb-8 max-w-md">{t('ordonnance.not_found_desc', { defaultValue: "L'ordonnance que vous recherchez n'existe pas ou vous n'avez pas l'autorisation de la consulter." })}</p>
        <button onClick={() => navigate(-1)} className="btn-primary">
          {t('common.back')}
        </button>
      </div>
    );
  }

  const patient = ordonnance.patient as Patient;
  const medecin = ordonnance.medecin as User;
  const age = patient.birthDate ? differenceInYears(new Date(), new Date(patient.birthDate)) : undefined;
  const printDate = format(new Date(ordonnance.date), 'dd/MM/yyyy');
  const serviceName = ordonnance.serviceName || DEFAULT_SERVICE_NAME;

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto mb-8 flex items-center justify-between print:hidden">
        <button onClick={() => navigate(-1)} className="btn-ghost flex items-center gap-2">
          <ChevronLeft className="w-4 h-4" /> {t('common.back')}
        </button>
        <button onClick={() => window.print()} className="btn-primary flex items-center gap-2 shadow-lg">
          <Printer className="w-4 h-4" /> {t('common.print', { defaultValue: 'Imprimer' })}
        </button>
      </div>

      <div className="mx-auto w-full max-w-[794px] bg-white shadow-2xl print:shadow-none print:max-w-none">
        <div className="px-10 pt-10 pb-8 text-[#1f5f99]">
          <div className="text-center">
            <p className="text-[28px] font-semibold leading-tight tracking-tight">Centre Hospitalo Universitaire d'Oran</p>
            <p className="text-[18px] font-bold uppercase tracking-[0.08em] mt-1">Ordonnance Medicale</p>
            <p className="text-[15px] font-semibold mt-2">Tel : 041.41.39.26/28/38</p>
          </div>

          <div className="mt-5 flex items-end justify-between gap-8 text-[18px] font-semibold text-slate-800">
            <div className="min-w-[160px]">No <span className="tracking-[0.18em]">{patient.dossierNumber || '214461'}</span></div>
            <div className="flex-1 text-right text-[16px]">
              <span className="font-semibold text-[#1f5f99]">Oran le :</span>
              <span className="ml-2 inline-block w-48 border-b border-dotted border-[#1f5f99] text-slate-700 text-left">{printDate}</span>
            </div>
          </div>

          <div className="mt-6 space-y-4 text-[18px] text-slate-800">
            <div className="flex items-end gap-3">
              <span className="min-w-[170px] font-semibold text-[#1f5f99]">Nom du Medecin :</span>
              <span className="flex-1 border-b border-dotted border-[#1f5f99] px-1">{medecin.firstName} {medecin.lastName}</span>
            </div>

            <div className="flex items-end gap-3">
              <span className="min-w-[90px] font-semibold text-[#1f5f99]">Service :</span>
              <span className="flex-1 border-b border-dotted border-[#1f5f99] px-1">{serviceName}</span>
              <span className="min-w-[80px] font-semibold text-[#1f5f99]">Visa No :</span>
              <span className="w-44 border-b border-dotted border-[#1f5f99] px-1">{medecin.numeroOrdre || ''}</span>
            </div>

            <div className="flex items-end gap-3 flex-wrap">
              <span className="font-semibold text-[#1f5f99]">Nom et Prenom :</span>
              <span className="min-w-[240px] flex-1 border-b border-dotted border-[#1f5f99] px-1 text-slate-900">{patient.firstName} {patient.lastName}</span>
              <span className="font-semibold text-[#1f5f99]">Age :</span>
              <span className="w-20 border-b border-dotted border-[#1f5f99] px-1 text-slate-900">{age ?? ''}</span>
              <span className="font-semibold text-[#1f5f99]">Mlle :</span>
              <span className="w-24 border-b border-dotted border-[#1f5f99] px-1 text-slate-900">{patient.gender === 'F' ? 'Oui' : ''}</span>
            </div>

            <div className="flex items-end gap-3">
              <span className="min-w-[120px] font-semibold text-[#1f5f99]">Pathologie :</span>
              <span className="flex-1 border-b border-dotted border-[#1f5f99] px-1 text-slate-900">{ordonnance.pathologie || ''}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[15px]">
              <div className={`rounded-xl border px-3 py-2 ${ordonnance.isUrgent ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-slate-200 bg-slate-50 text-slate-700'}`}>
                <span className="font-semibold">Priorite :</span> {ordonnance.isUrgent ? 'Urgente' : 'Normale'}
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
                <span className="font-semibold">Repos :</span> {ordonnance.reposDays !== undefined ? `${ordonnance.reposDays} jour(x)` : '-'}
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
                <span className="font-semibold">Controle :</span> {ordonnance.nextVisitDate ? format(new Date(ordonnance.nextVisitDate), 'dd/MM/yyyy') : '-'}
              </div>
            </div>
          </div>
        </div>

        <div className="px-10 pb-10">
          <div className="min-h-[540px] rounded-sm bg-white text-slate-900">
            <div className="pt-3">
              <div className="space-y-6">
                {ordonnance.medications.map((medication, index) => (
                  <div key={`${medication.name}-${index}`} className="border-b border-slate-100 pb-4">
                    <div className="flex gap-3">
                      <span className="w-7 text-lg font-semibold text-[#1f5f99]">{index + 1}.</span>
                      <div className="flex-1">
                        <p className="text-[20px] font-semibold">{medication.name}</p>
                        <p className="mt-1 text-[16px]"><span className="font-semibold">Posologie :</span> {medication.dosage}</p>
                        <p className="mt-1 text-[16px]"><span className="font-semibold">Duree :</span> {medication.duration}</p>
                        {medication.instructions && (
                          <p className="mt-1 text-[15px] italic text-slate-700">{medication.instructions}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {ordonnance.notes && (
                <div className="mt-10">
                  <p className="text-[16px] font-semibold text-[#1f5f99] mb-2">Consignes :</p>
                  <div className="border border-slate-200 rounded-xl p-4 whitespace-pre-wrap leading-7 text-[15px]">
                    {ordonnance.notes}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-14 flex justify-end">
            <div className="w-64 text-center">
              <div className="h-24 border-b border-dotted border-slate-400" />
              <p className="mt-3 text-sm font-semibold text-slate-700">Cachet et Signature</p>
            </div>
          </div>
        </div>

        <div className="px-10 pb-8 text-center text-[#1f5f99] font-bold uppercase tracking-wide text-[18px]">
          Par le don de votre sang, offrez la vie
        </div>
      </div>

      <style>{`
        @page {
          size: A4;
          margin: 12mm;
        }
        @media print {
          body {
            background: white !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
};

export default PrescriptionPrint;
