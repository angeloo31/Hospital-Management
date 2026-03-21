import React, { useState } from 'react';
import { Cross, Eye, EyeOff, Loader2 } from 'lucide-react';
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-teal-800 flex items-center justify-center p-4">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}
      />

      <div className="w-full max-w-md relative">
        {/* Card */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-primary-600 to-teal-600 p-8 text-center">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Cross className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">Hospital RDV</h1>
            <p className="text-white/80 text-sm mt-1">{t('login.system_desc')}</p>
          </div>

          {/* Form */}
          <div className="p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">{t('login.title')}</h2>
            <p className="text-gray-500 text-sm mb-6">{t('login.subtitle')}</p>

            {apiError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex items-start gap-2">
                <span className="text-red-500 text-lg leading-none">⚠</span>
                <p className="text-red-600 text-sm">{apiError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* Email */}
              <div>
                <label className="label" htmlFor="email">{t('login.email_label')}</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="votre@email.fr"
                  className={`input-field ${errors.email ? 'input-error' : ''}`}
                  {...register('email', {
                    required: t('login.email_label'),
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('common.invalid_email') },
                  })}
                />
                {errors.email && (
                  <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="label" htmlFor="password">{t('login.password_label')}</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className={`input-field pr-12 ${errors.password ? 'input-error' : ''}`}
                    {...register('password', { required: t('login.password_label') })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary w-full justify-center py-3 text-base"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t('login.logging_in')}
                  </>
                ) : (
                  t('login.login_button')
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500">
                {t('login.no_account') || 'Nouveau personnel ?'}{' '}
                <Link to="/signup" className="text-primary-600 font-semibold hover:underline">
                  {t('login.create_account') || 'Demander un accès'}
                </Link>
              </p>
            </div>

            {/* Demo credentials */}
            <div className="mt-6 pt-6 border-t border-gray-100">
              <p className="text-xs text-gray-400 text-center mb-3 font-medium uppercase tracking-wide">{t('login.demo_accounts')}</p>
              <div className="space-y-2 text-xs">
                {[
                  { role: t('roles.admin'), email: 'admin@hospital.fr', color: 'bg-red-50 border-red-200 text-red-700' },
                  { role: t('roles.senior'), email: 'senior@hospital.fr', color: 'bg-purple-50 border-purple-200 text-purple-700' },
                  { role: t('roles.junior'), email: 'junior@hospital.fr', color: 'bg-blue-50 border-blue-200 text-blue-700' },
                  { role: t('roles.secretaire'), email: 'secretaire@hospital.fr', color: 'bg-orange-50 border-orange-200 text-orange-700' },
                ].map((demo) => (
                  <div key={demo.email} className={`flex justify-between items-center p-2.5 rounded-lg border ${demo.color}`}>
                    <span className="font-semibold">{demo.role}</span>
                    <span className="font-mono">{demo.email}</span>
                  </div>
                ))}
                <p className="text-center text-gray-400 mt-1">{t('login.password_tip')}: <code className="bg-gray-100 px-1.5 py-0.5 rounded">Password123!</code></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
