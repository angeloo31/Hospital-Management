import React, { useState } from 'react';
import { Cross, Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import axios, { AxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
import { CreatableOptionBox } from '../components/CreatableOptionBox';

import { Role, Grade } from '../types';

interface SignupForm {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: Role;
    phone?: string;
    // Role specific
    grade?: Grade;
    specialite?: string;
    numeroOrdre?: string;
    service?: string;
    codePoste?: string;
    matricule?: string;
}

const SignupPage: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [apiError, setApiError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const {
        control,
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<SignupForm>({
        defaultValues: {
            role: Role.MEDECIN,
            grade: Grade.JUNIOR,
        }
    });

    const selectedRole = watch('role');

    const onSubmit = async (data: SignupForm) => {
        setApiError('');
        setIsSubmitting(true);
        try {
            await axios.post('/api/auth/signup', data);
            setIsSuccess(true);
            // Wait a bit then redirect
            setTimeout(() => navigate('/login'), 5000);
        } catch (err) {
            const error = err as AxiosError<{ message: string }>;
            setApiError(error.response?.data?.message || t('common.error_occurred'));
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center animate-in fade-in zoom-in duration-300">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 className="w-10 h-10 text-green-600" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{t('signup.success_title') || 'Inscription Réussie'}</h1>
                    <p className="text-gray-600 dark:text-slate-400 mb-8">
                        {t('signup.success_message') || 'Votre compte a été créé avec succès. Il est maintenant en attente de validation par un administrateur (Super Senior). Vous recevrez un accès dès sa validation.'}
                    </p>
                    <Link to="/login" className="btn-primary w-full justify-center">
                        {t('login.title') || 'Retour à la connexion'}
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 py-12">
            <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl overflow-hidden">
                <div className="md:flex">
                    {/* Sidebar - Visual */}
                    <div className="hidden md:flex md:w-1/3 bg-primary-600 p-8 flex-col justify-between text-white">
                        <div>
                            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center mb-6">
                                <Cross className="w-6 h-6 text-white" />
                            </div>
                            <h2 className="text-2xl font-bold mb-4">{t('signup.join_us') || 'Rejoignez notre équipe'}</h2>
                            <p className="text-primary-100 text-sm leading-relaxed">
                                Connectez-vous à la plateforme de gestion hospitalière nouvelle génération.
                            </p>
                        </div>
                        <div className="text-xs text-primary-200">
                            © 2026 Hospital RDV. All rights reserved.
                        </div>
                    </div>

                    {/* Form Area */}
                    <div className="p-8 md:w-2/3">
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('signup.title') || 'Créer un compte'}</h1>
                                <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">{t('signup.subtitle') || 'Remplissez vos informations professionnelles'}</p>
                            </div>
                            <Link to="/login" className="text-primary-600 hover:text-primary-700 transition-colors p-2 rounded-full hover:bg-primary-50">
                                <ArrowLeft className="w-5 h-5" />
                            </Link>
                        </div>

                        {apiError && (
                            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl mb-6 text-sm flex items-center gap-3">
                                <span className="flex-shrink-0 text-lg">⚠</span>
                                {apiError}
                            </div>
                        )}

                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                            {/* Basic Info Row */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="label">{t('common.first_name') || 'Prénom'}</label>
                                    <input
                                        {...register('firstName', { required: true })}
                                        className={`input-field ${errors.firstName ? 'border-red-500' : ''}`}
                                        placeholder="Mohamed"
                                    />
                                </div>
                                <div>
                                    <label className="label">{t('common.last_name') || 'Nom'}</label>
                                    <input
                                        {...register('lastName', { required: true })}
                                        className={`input-field ${errors.lastName ? 'border-red-500' : ''}`}
                                        placeholder="Brahimi"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="label">{t('common.email') || 'Email'}</label>
                                <input
                                    type="email"
                                    {...register('email', { 
                                        required: t('common.required', { defaultValue: 'Email requis' }),
                                        pattern: {
                                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                            message: t('common.invalid_email')
                                        }
                                    })}
                                    className={`input-field ${errors.email ? 'border-red-500 shadow-[0_0_0_2px_rgba(239,68,68,0.1)]' : ''}`}
                                    placeholder="mohamed.brahimi@hospital.dz"
                                />
                                {errors.email && <p className="text-red-500 text-[10px] mt-1 font-medium">{errors.email.message}</p>}
                            </div>

                            <div>
                                <label className="label">{t('common.password') || 'Mot de passe'}</label>
                                <input
                                    type="password"
                                    {...register('password', { 
                                        required: t('common.required', { defaultValue: 'Mot de passe requis' }),
                                        minLength: { value: 8, message: t('profile.pw_min_chars') },
                                        pattern: {
                                            value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
                                            message: t('profile.password_complexity', { defaultValue: 'Doit contenir une majuscule, une minuscule et un chiffre' })
                                        }
                                    })}
                                    className={`input-field ${errors.password ? 'border-red-500 shadow-[0_0_0_2px_rgba(239,68,68,0.1)]' : ''}`}
                                    placeholder="••••••••"
                                />
                                {errors.password ? (
                                    <p className="text-red-500 text-[10px] mt-1 font-medium">{errors.password.message}</p>
                                ) : (
                                    <p className="text-[10px] text-gray-400 mt-1">{t('profile.pw_min_chars')}</p>
                                )}
                            </div>

                            <div className="pt-2 border-t border-gray-100">
                                <label className="label text-primary-700 font-semibold">{t('signup.choose_role') || 'Séléctionnez votre rôle'}</label>
                                <div className="grid grid-cols-2 gap-3 mt-2">
                                    {[Role.MEDECIN, Role.SECRETAIRE, Role.INFIRMIER].map((role) => (
                                        <label key={role} className={`
                      flex items-center justify-center p-3 rounded-xl border-2 cursor-pointer transition-all
                      ${selectedRole === role ? 'border-primary-600 bg-primary-50 text-primary-700 ring-2 ring-primary-100' : 'border-gray-100 hover:border-gray-200 bg-gray-50 text-gray-600'}
                    `}>
                                            <input type="radio" {...register('role')} value={role} className="hidden" />
                                            <span className="text-sm font-medium">{role}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Role Specific Fields */}
                            <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                {selectedRole === Role.MEDECIN && (
                                    <>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="label">{t('common.grade') || 'Grade'}</label>
                                                <select {...register('grade')} className="input-field">
                                                    <option value={Grade.JUNIOR}>Junior</option>
                                                    <option value={Grade.SENIOR}>Senior</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="label">{t('common.specialite') || 'Spécialité'}</label>
                                                <Controller
                                                    name="specialite"
                                                    control={control}
                                                    rules={{ required: selectedRole === Role.MEDECIN ? (t('common.required', { defaultValue: 'Obligatoire' }) as string) : false }}
                                                    render={({ field }) => (
                                                        <CreatableOptionBox
                                                            category="SPECIALITE"
                                                            value={field.value || ''}
                                                            onChange={field.onChange}
                                                            error={errors.specialite?.message}
                                                        />
                                                    )}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="label">{t('common.order_number') || 'Numéro d\'ordre'}</label>
                                            <input {...register('numeroOrdre', { required: selectedRole === Role.MEDECIN })} className="input-field" placeholder="12345/16" />
                                        </div>
                                    </>
                                )}

                                {selectedRole === Role.SECRETAIRE && (
                                    <div>
                                        <label className="label">{t('common.code_poste') || 'Code Poste'}</label>
                                        <input {...register('codePoste', { required: selectedRole === Role.SECRETAIRE })} className="input-field" placeholder="SEC-001" />
                                    </div>
                                )}

                                {selectedRole === Role.INFIRMIER && (
                                    <div>
                                        <label className="label">{t('common.matricule') || 'Matricule'}</label>
                                        <input {...register('matricule', { required: selectedRole === Role.INFIRMIER })} className="input-field" placeholder="INF-8822" />
                                    </div>
                                )}

                                {(selectedRole === Role.MEDECIN || selectedRole === Role.SECRETAIRE) && (
                                    <div>
                                        <label className="label">{t('common.service') || 'Service (Optionnel)'}</label>
                                        <Controller
                                            name="service"
                                            control={control}
                                            render={({ field }) => (
                                                <CreatableOptionBox
                                                    category="SERVICE"
                                                    value={field.value || ''}
                                                    onChange={field.onChange}
                                                    error={errors.service?.message}
                                                />
                                            )}
                                        />
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="btn-primary w-full justify-center py-3 text-base shadow-lg shadow-primary-200 mt-4"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        {t('signup.submitting') || 'Traitement...'}
                                    </>
                                ) : (
                                    t('signup.submit') || 'Demander la création du compte'
                                )}
                            </button>

                            <p className="text-center text-gray-500 dark:text-slate-400 text-sm pt-2">
                                {t('signup.already_have_account') || 'Déjà un compte ?'}{' '}
                                <Link to="/login" className="text-primary-600 dark:text-primary-400 font-semibold hover:underline">
                                    {t('login.title') || 'Se connecter'}
                                </Link>
                            </p>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SignupPage;
