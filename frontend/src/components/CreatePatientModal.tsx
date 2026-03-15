import React, { useState } from 'react';
import { Save, Loader2, AlertCircle, X } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { patientApi } from '../services/api';
import { CreatePatientDto } from '../types';
import { AxiosError } from 'axios';

interface Props {
  onClose: () => void;
  onSuccess: (patientId: string) => void;
}

export const CreatePatientModal: React.FC<Props> = ({ onClose, onSuccess }) => {
  const queryClient = useQueryClient();
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data: CreatePatientDto) => patientApi.create(data as unknown as Record<string, unknown>),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['patients-list'] });
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      onSuccess(response.data.patient._id);
    },
    onError: (err: AxiosError<{ message: string }>) => {
      setError(err.response?.data?.message || 'Erreur lors de la création du patient');
    },
  });

  const { register, handleSubmit, formState: { errors } } = useForm<CreatePatientDto>();

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h3 className="section-title">Nouveau patient</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit((data) => { setError(''); mutation.mutate(data); })} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Prénom *</label>
              <input className={`input-field ${errors.firstName ? 'input-error' : ''}`} placeholder="Jean" {...register('firstName', { required: 'Prénom requis', minLength: 2 })} />
              {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName.message}</p>}
            </div>
            <div>
              <label className="label">Nom *</label>
              <input className={`input-field ${errors.lastName ? 'input-error' : ''}`} placeholder="Dupont" {...register('lastName', { required: 'Nom requis', minLength: 2 })} />
              {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Date de naissance *</label>
              <input type="date" className={`input-field ${errors.birthDate ? 'input-error' : ''}`} {...register('birthDate', { required: 'Date requise' })} />
            </div>
            <div>
              <label className="label">Genre *</label>
              <select className={`input-field ${errors.gender ? 'input-error' : ''}`} {...register('gender', { required: 'Genre requis' })}>
                <option value="">Sélectionner...</option>
                <option value="M">Homme</option>
                <option value="F">Femme</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Téléphone *</label>
              <input type="tel" className={`input-field ${errors.phone ? 'input-error' : ''}`} placeholder="+33 6 12 34 56 78" {...register('phone', { required: 'Téléphone requis' })} />
            </div>
            <div>
              <label className="label">Groupe sanguin</label>
              <select className="input-field" {...register('bloodGroup')}>
                <option value="">Non renseigné</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" className={`input-field ${errors.email ? 'input-error' : ''}`} placeholder="patient@email.fr" {...register('email', { pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Email invalide' } })} />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="label">Adresse</label>
            <input className="input-field" placeholder="12 Rue de la Paix, 75001 Paris" {...register('address')} />
          </div>
          <div className="flex gap-3 pt-4 border-t mt-4">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Annuler</button>
            <button type="submit" className="btn-primary flex-1" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Créer le patient
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
