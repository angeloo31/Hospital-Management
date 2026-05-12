import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, Mail, Lock, HeartPulse, Sparkles, ArrowRight } from 'lucide-react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../hooks/useAuth';
import { AxiosError } from 'axios';
import { useTranslation } from 'react-i18next';

interface LoginForm {
  email: string;
  password: string;
}

const LoginPage: React.FC = () => {
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginForm>();

  if (isAuthenticated && !isLoading) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (data: LoginForm) => {
    setApiError('');
    setIsSubmitting(true);
    try {
      await login(data.email, data.password);
      navigate('/dashboard');
    } catch (err) {
      const error = err as AxiosError<{ message: string }>;
      setApiError(error.response?.data?.message || t('login.invalid_credentials'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoClick = (email: string) => {
    setValue('email', email);
    setValue('password', 'Password123!');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4 selection:bg-primary-500 selection:text-white">

      {/* Main Container - Split Screen */}
      <div className="w-full max-w-[1200px] bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col md:flex-row shadow-primary-900/10 dark:shadow-black/40 border border-slate-100 dark:border-slate-700/50">

        {/* Left Side: Branding & Visuals (Hidden on small screens) */}
        <div className="hidden md:flex md:w-5/12 lg:w-1/2 relative bg-primary-600 overflow-hidden flex-col justify-between p-8 lg:p-12 text-white">
          {/* Animated Background Mesh/Gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary-600 via-teal-600 to-primary-900 opacity-90 z-0"></div>
          <div className="absolute inset-0 opacity-20 z-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
          <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-teal-400 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
          <div className="absolute top-32 -right-32 w-96 h-96 bg-primary-400 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>

          {/* Top Brand */}
          <div className="relative z-10 font-bold text-2xl flex items-center gap-3 tracking-tight">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-lg shadow-black/10 border border-white/20">
              <HeartPulse className="w-6 h-6 text-white" />
            </div>
            Hospital RDV
          </div>

          {/* Middle Content */}
          <div className="relative z-10 space-y-4">
            <h2 className="text-3xl lg:text-4xl font-black leading-[1.1] tracking-tight">
              Gérez vos <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-200 to-white">
                Rendez-vous
              </span> <br />
              intelligemment.
            </h2>
            <p className="text-primary-100/90 text-md lg:text-lg max-w-sm font-medium leading-relaxed">
              {t('login.system_desc') || "Une plateforme unifiée, pensée pour simplifier le quotidien des professionnels de santé."}
            </p>
          </div>

          {/* Bottom Footer */}
          <div className="relative z-10 text-xs font-medium text-primary-200/80 flex justify-between items-center pb-2 border-b border-white/10">
            <span>© 2026 CHU - Système de Gestion Intégré</span>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="w-full md:w-7/12 lg:w-1/2 p-6 sm:p-8 md:p-10 lg:p-12 flex flex-col justify-center relative bg-white dark:bg-slate-800">

          <div className="w-full max-w-md mx-auto relative z-10 py-4">
            {/* Mobile Header (Only visible on MD down) */}
            <div className="md:hidden flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-primary-600 rounded-2xl flex items-center justify-center shadow-lg shadow-primary-600/20">
                <HeartPulse className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Hospital RDV</h1>
            </div>

            <div className="mb-6 text-center md:text-left">
              <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-2">
                {t('login.title') || 'Bon retour !'} 👋
              </h2>
              <p className="text-slate-500 dark:text-slate-400 font-medium">
                {t('login.subtitle') || 'Veuillez entrer vos identifiants pour continuer.'}
              </p>
            </div>

            {apiError && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-2xl p-4 mb-4 flex items-start gap-3 animate-in slide-in-from-top-2">
                <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center shrink-0">
                  <span className="text-red-600 dark:text-red-400 font-bold">!</span>
                </div>
                <p className="text-red-700 dark:text-red-300 text-sm font-medium mt-1.5 leading-relaxed">{apiError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Email */}
              <div className="space-y-1.5 group">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300 block" htmlFor="email">
                  {t('login.email_label') || 'Adresse Email'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-primary-500 transition-colors">
                    <Mail className="w-5 h-5" />
                  </div>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="votre@email.dz"
                    className={`w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900/50 border ${errors.email ? 'border-red-400 focus:ring-red-400/20' : 'border-slate-200 dark:border-slate-700 focus:border-primary-500 focus:ring-primary-500/20'} rounded-2xl text-slate-900 dark:text-white font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-4 transition-all duration-200`}
                    {...register('email', {
                      required: t('login.email_label') as string,
                      pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('common.invalid_email') as string },
                    })}
                  />
                </div>
                {errors.email && (
                  <p className="text-red-500 text-xs font-medium ml-1 animate-in slide-in-from-top-1">{errors.email.message}</p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1.5 group">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-bold text-slate-700 dark:text-slate-300 block" htmlFor="password">
                    {t('login.password_label') || 'Mot de passe'}
                  </label>
                  <a href="#" className="text-sm font-bold text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 transition-colors">
                    Mot de passe oublié ?
                  </a>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-primary-500 transition-colors">
                    <Lock className="w-5 h-5" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className={`w-full pl-11 pr-12 py-3 bg-slate-50 dark:bg-slate-900/50 border ${errors.password ? 'border-red-400 focus:ring-red-400/20' : 'border-slate-200 dark:border-slate-700 focus:border-primary-500 focus:ring-primary-500/20'} rounded-2xl text-slate-900 dark:text-white font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-4 transition-all duration-200`}
                    {...register('password', { required: t('login.password_label') as string })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 text-xs font-medium ml-1 animate-in slide-in-from-top-1">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-2xl shadow-lg shadow-primary-600/30 hover:shadow-primary-600/40 active:scale-[0.98] transition-all flex justify-center items-center gap-2 group disabled:opacity-70 disabled:active:scale-100"
              >
                {isSubmitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    {t('login.login_button') || 'Se connecter'}
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">
                {t('login.no_account') || 'Nouveau personnel ?'}{' '}
                <Link to="/signup" className="text-primary-600 dark:text-primary-400 font-bold hover:underline">
                  {t('login.create_account') || 'Demander un accès'}
                </Link>
              </p>
            </div>

            {/* Interactive Demo Credentials - The "Magic" feature */}
            <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-700/50">
              <p className="text-xs text-slate-400 dark:text-slate-500 text-center mb-4 font-bold uppercase tracking-widest">
                👉 {t('login.demo_accounts') || 'Accès Démo Rapide'}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {[
                  { role: t('roles.admin'), email: 'admin@hospital.dz', color: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50 dark:hover:bg-red-900/40' },
                  { role: t('roles.senior'), email: 'senior@hospital.dz', color: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800/50 dark:hover:bg-purple-900/40' },
                  { role: t('roles.junior'), email: 'junior@hospital.dz', color: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800/50 dark:hover:bg-blue-900/40' },
                  { role: t('roles.secretaire'), email: 'secretaire@hospital.dz', color: 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800/50 dark:hover:bg-orange-900/40' },
                ].map((demo) => (
                  <button
                    type="button"
                    key={demo.email}
                    onClick={() => handleDemoClick(demo.email)}
                    className={`px-3 py-1 rounded-xl border font-bold text-xs transition-colors active:scale-95 ${demo.color}`}
                    title={`Auto-fill as ${demo.role}`}
                  >
                    {demo.role}
                  </button>
                ))}
              </div>
              <p className="text-center text-xs text-slate-400 dark:text-slate-500 mt-4 font-medium">
                {t('login.password_tip') || 'Mot de passe'}: <code className="bg-slate-100 dark:bg-slate-700/50 px-2 py-1 rounded-lg font-mono text-slate-700 dark:text-slate-300">Password123!</code>
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default LoginPage;
