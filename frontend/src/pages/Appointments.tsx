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
import { rdvApi, patientApi, authApi } from '../services/api';
import { RendezVous, RdvStatus, RdvStatusLabels, RdvStatusColors, Patient, User as UserType } from '../types';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';

const statusOptions: { value: RdvStatus | ''; label: string }[] = [
  { value: '', label: 'Tous les statuts' },
  { value: 'PLANIFIE', label: 'Planifié' },
  { value: 'CONFIRME', label: 'Confirmé' },
  { value: 'EN_COURS', label: 'En cours' },
  { value: 'TERMINE', label: 'Terminé' },
  { value: 'ANNULE', label: 'Annulé' },
];

const AppointmentsPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isSenior } = usePermissions();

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
            placeholder="Date de début"
          />
          <input
            type="date"
            className="input-field py-2.5 text-sm w-40"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            placeholder="Date de fin"
          />

          {(statusFilter || dateFrom || dateTo) && (
            <button
              onClick={() => { setStatusFilter(''); setDateFrom(''); setDateTo(''); }}
              className="btn-ghost text-xs py-2"
            >
              <X className="w-3 h-3" /> Réinitialiser
            </button>
          )}
        </div>

        <button onClick={() => navigate('/appointments/new')} className="btn-primary flex-shrink-0">
          <Plus className="w-4 h-4" />
          Nouveau RDV
        </button>
      </div>

      {/* List */}
      <div className="card p-0 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="section-title">Rendez-vous ({rdvs.length})</h3>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
          </div>
        ) : rdvs.length === 0 ? (
          <div className="text-center py-16">
            <Calendar className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">Aucun rendez-vous trouvé</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {rdvs.map((rdv) => {
              const patient = rdv.patient as Patient;
              const medecin = rdv.medecin as UserType;
              const isActive = ['PLANIFIE', 'CONFIRME'].includes(rdv.status);
              return (
                <div
                  key={rdv._id}
                  className="px-6 py-4 flex items-center gap-4 hover:bg-gray-50/60 transition-colors group"
                >
                  {/* Date/Time */}
                  <div className="min-w-[5rem] text-center">
                    <p className="text-xs text-gray-400 font-medium">
                      {format(new Date(rdv.dateTime), 'dd MMM', { locale: fr })}
                    </p>
                    <p className="text-base font-bold text-primary-600">
                      {format(new Date(rdv.dateTime), 'HH:mm')}
                    </p>
                  </div>

                  {/* Patient info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">
                      {patient?.firstName} {patient?.lastName}
                    </p>
                    <p className="text-sm text-gray-500 truncate">{rdv.motif}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        Dr. {medecin?.firstName} {medecin?.lastName}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {rdv.duration} min
                      </span>
                    </div>
                  </div>

                  {/* Status */}
                  <span className={`badge ${RdvStatusColors[rdv.status]}`}>
                    {RdvStatusLabels[rdv.status]}
                  </span>

                  {/* Actions */}
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {isActive && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setCancelId(rdv._id); }}
                        className="text-red-400 hover:text-red-600 text-xs px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
                      >
                        Annuler
                      </button>
                    )}
                    <button
                      onClick={() => navigate(`/appointments/${rdv._id}`)}
                      className="btn-ghost py-1.5 px-2 text-xs"
                    >
                      <ChevronRight className="w-4 h-4" />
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
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Annuler le rendez-vous</h3>
            <p className="text-gray-500 text-sm mb-4">
              Veuillez indiquer la raison de l'annulation.
            </p>
            <textarea
              className="input-field resize-none"
              rows={3}
              placeholder="Raison de l'annulation..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => { setCancelId(null); setCancelReason(''); }}
                className="btn-secondary flex-1"
              >
                Retour
              </button>
              <button
                onClick={() => cancelMutation.mutate({ id: cancelId, reason: cancelReason })}
                disabled={cancelMutation.isPending}
                className="btn-danger flex-1"
              >
                {cancelMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Confirmer l'annulation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentsPage;
