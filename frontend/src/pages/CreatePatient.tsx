import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Save, Loader2, AlertCircle } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { patientApi } from '../services/api';
import { CreatePatientDto } from '../types';
import { AxiosError } from 'axios';

const CreatePatientPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data: CreatePatientDto) => patientApi.create(data as unknown as Record<string, unknown>),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      navigate(`/patients/${response.data.patient._id}`);
    },
    onError: (err: AxiosError<{ message: string }>) => {
      setError(err.response?.data?.message || 'Erreur lors de la création du patient');
    },
  });

  const { register, handleSubmit, formState: { errors } } = useForm<CreatePatientDto>();

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <button onClick={() => navigate('/patients')} className="btn-ghost px-0 text-gray-500">
        <ChevronLeft className="w-4 h-4" /> Retour aux patients
      </button>

      <div className="card">
        <h2 className="section-title mb-6">Nouveau patient</h2>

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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Prénom *</label>
              <input
                className={`input-field ${errors.firstName ? 'input-error' : ''}`}
                placeholder="Jean"
                {...register('firstName', { required: 'Prénom requis', minLength: { value: 2, message: 'Trop court' } })}
              />
              {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName.message}</p>}
            </div>
            <div>
              <label className="label">Nom *</label>
              <input
                className={`input-field ${errors.lastName ? 'input-error' : ''}`}
                placeholder="Dupont"
                {...register('lastName', { required: 'Nom requis', minLength: { value: 2, message: 'Trop court' } })}
              />
              {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Date de naissance *</label>
              <input
                type="date"
                className={`input-field ${errors.birthDate ? 'input-error' : ''}`}
                {...register('birthDate', { required: 'Date de naissance requise' })}
              />
              {errors.birthDate && <p className="text-red-500 text-xs mt-1">{errors.birthDate.message}</p>}
            </div>
            <div>
              <label className="label">Genre *</label>
              <select
                className={`input-field ${errors.gender ? 'input-error' : ''}`}
                {...register('gender', { required: 'Genre requis' })}
              >
                <option value="">Sélectionner...</option>
                <option value="M">Homme</option>
                <option value="F">Femme</option>
              </select>
              {errors.gender && <p className="text-red-500 text-xs mt-1">{errors.gender.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Téléphone *</label>
              <input
                type="tel"
                className={`input-field ${errors.phone ? 'input-error' : ''}`}
                placeholder="+33 6 12 34 56 78"
                {...register('phone', { required: 'Téléphone requis' })}
              />
              {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
            </div>
            <div>
              <label className="label">Groupe sanguin</label>
              <select className="input-field" {...register('bloodGroup')}>
                <option value="">Non renseigné</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Email</label>
            <input
              type="email"
              className={`input-field ${errors.email ? 'input-error' : ''}`}
              placeholder="patient@email.fr"
              {...register('email', { pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Email invalide' } })}
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="label">Adresse</label>
            <input
              className="input-field"
              placeholder="12 Rue de la Paix, 75001 Paris"
              {...register('address')}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate('/patients')} className="btn-secondary flex-1">
              Annuler
            </button>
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

export default CreatePatientPage;
