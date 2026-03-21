import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Plus, Search, ChevronLeft, Loader2, Edit2, Trash2, User } from 'lucide-react';
import { patientApi } from '../services/api';
import { Patient } from '../types';
import { format, differenceInYears } from 'date-fns';
import { fr, enUS, arSA } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '../hooks/usePermissions';

const dateLocales: Record<string, any> = { fr, en: enUS, ar: arSA };

const PatientsPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { canDeletePatient } = usePermissions();
  const { t, i18n } = useTranslation();
  const currentLocale = dateLocales[i18n.language] || fr;
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['patients', search, page],
    queryFn: () =>
      patientApi.getAll({ ...(search && { search }), page, limit: 20 }).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => patientApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      setDeleteId(null);
    },
  });

  const patients: Patient[] = data?.patients || [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder={t('patients.search_placeholder')}
            className="input-field pl-9 py-2.5 text-sm"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700">
          <h3 className="section-title">
            {t('patients.title')} {pagination ? `(${pagination.total})` : ''}
          </h3>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
          </div>
        ) : patients.length === 0 ? (
          <div className="text-center py-16">
            <User className="w-12 h-12 text-gray-200 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-gray-400 dark:text-slate-500">{t('patients.no_patient_found')}</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-700">
                  <tr>
                    {[
                      t('patients.dossier_number'),
                      t('common.patient'),
                      t('patients.age'),
                      t('patients.phone'),
                      t('patients.gender'),
                      t('patients.blood_group'),
                      t('common.created_by', { defaultValue: 'Créateur' }),
                      t('common.actions')
                    ].map((h) => (
                      <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-slate-700/50">
                  {patients.map((patient) => (
                    <tr key={patient._id} className="hover:bg-gray-50/60 dark:hover:bg-slate-700/50 transition-colors group">
                      <td className="px-6 py-4">
                        <span className="text-xs font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                          {patient.dossierNumber}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-primary-700 text-xs font-bold">
                              {patient.firstName.charAt(0)}{patient.lastName.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                              {patient.firstName} {patient.lastName}
                            </p>
                            {patient.email && (
                              <p className="text-xs text-gray-400">{patient.email}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        {differenceInYears(new Date(), new Date(patient.birthDate))} {t('patients.years')}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">{patient.phone}</td>
                      <td className="px-6 py-4">
                        <span className={`badge ${patient.gender === 'M' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                          {patient.gender === 'M' ? t('patients.male') : t('patients.female')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {patient.bloodGroup || '—'}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500 dark:text-slate-400 whitespace-nowrap">
                        {patient.createdBy && typeof patient.createdBy !== 'string' ? (
                          <span className="flex items-center gap-1.5 bg-gray-100 dark:bg-slate-700/50 px-2 py-1 rounded-md w-max">
                            <User className="w-3 h-3 text-gray-400 dark:text-slate-500" />
                            {patient.createdBy.firstName} {patient.createdBy.lastName}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => navigate(`/patients/${patient._id}`)}
                            className="btn-ghost p-1.5 text-xs"
                            title={t('common.edit')}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {canDeletePatient() && (
                            <button
                              onClick={() => setDeleteId(patient._id)}
                              className="text-red-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                              title={t('common.delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <div className="px-6 py-4 border-t border-gray-100 dark:border-slate-700 flex items-center justify-between">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t('patients.page_info', { page: pagination.page, pages: pagination.pages, total: pagination.total })}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-40"
                  >
                    {t('patients.prev')}
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                    disabled={page === pagination.pages}
                    className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-40"
                  >
                    {t('patients.next')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Delete modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl max-w-sm w-full p-6 text-center border border-gray-100 dark:border-slate-700">
            <div className="w-14 h-14 bg-red-100 dark:bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-500 dark:text-red-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('patients.delete_title')}</h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-5">
              {t('patients.delete_msg')}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="btn-secondary flex-1">{t('common.cancel')}</button>
              <button
                onClick={() => deleteMutation.mutate(deleteId)}
                disabled={deleteMutation.isPending}
                className="btn-danger flex-1"
              >
                {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientsPage;
