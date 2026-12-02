import React, { useState, useEffect } from 'react';
import {
  Store,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Database,
  ShieldCheck,
  User,
  Moon,
  Sun,
  Globe,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { CURRENT_TERMS_VERSION } from '../../services/cloudSyncService';
import { detectCurrencyFromIp } from '../../services/geoCurrencyService';
import { TermsModal } from './TermsModal';
import { useLanguage } from '../../i18n/LanguageContext';
import type { SupportedLanguage } from '../../types';

interface AuthScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isPasswordRecovery?: boolean;
  onRecoveryComplete?: () => void;
}

type AuthMode = 'login' | 'signup' | 'forgot';

const PRODUCTION_APP_URL = 'https://retail-s-gm.vercel.app';
const DEMO_LOGIN_EMAIL = 'demo@retailsgm.app';

function getAuthRedirectUrl(): string {
  if (typeof window === 'undefined') return PRODUCTION_APP_URL;
  const origin = window.location.origin;
  if (!origin || origin === 'null') return PRODUCTION_APP_URL;
  if (origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')) {
    return PRODUCTION_APP_URL;
  }
  return origin;
}

function resolveLoginEmail(identifier: string): string {
  const trimmed = identifier.trim();
  if (!trimmed.includes('@') && trimmed.toLowerCase() === 'demo') {
    return DEMO_LOGIN_EMAIL;
  }
  return trimmed;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  theme,
  onToggleTheme,
  isPasswordRecovery = false,
  onRecoveryComplete,
}) => {
  const { language, setLanguage, supportedLanguages } = useLanguage();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(null);
  const [needsEmailResend, setNeedsEmailResend] = useState(false);

  useEffect(() => {
    void detectCurrencyFromIp();
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search);
    const errorCode = hashParams.get('error_code') || searchParams.get('error_code');
    const errorDesc = hashParams.get('error_description') || searchParams.get('error_description');
    const authError = hashParams.get('error') || searchParams.get('error');

    if (authError || errorDesc || errorCode) {
      if (errorCode === 'otp_expired') {
        setInfoMessage(
          'Your confirmation link was already used or expired. If you clicked it, please Log In directly below.'
        );
      } else {
        setErrorMessage(
          errorDesc
            ? decodeURIComponent(errorDesc.replace(/\+/g, ' '))
            : 'Authentication redirect error. Please try signing in.'
        );
      }
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const resetFeedback = () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setNeedsEmailResend(false);
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setPendingConfirmationEmail(null);
    resetFeedback();
  };

  const handleResendConfirmation = async () => {
    const targetEmail = resolveLoginEmail(pendingConfirmationEmail || email);
    if (!targetEmail) return;
    setIsSubmitting(true);
    resetFeedback();
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: { emailRedirectTo: getAuthRedirectUrl() },
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setInfoMessage(`Verification link re-sent to ${targetEmail}. Please check your inbox.`);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to resend verification email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    const cleanEmail = resolveLoginEmail(email);
    if (!cleanEmail || !password) {
      setErrorMessage('Please enter both your email or username and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          setNeedsEmailResend(true);
          setErrorMessage(
            'Your email address has not been confirmed yet. Check your inbox or click below to resend the link.'
          );
        } else {
          setErrorMessage(error.message);
        }
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    const cleanStoreName = storeName.trim();
    const cleanOwnerName = ownerName.trim();
    const cleanEmail = email.trim();

    if (!cleanStoreName) {
      setErrorMessage('Please enter your Store Name.');
      return;
    }
    if (!cleanOwnerName) {
      setErrorMessage('Please enter the Owner Name.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMessage(
        'Please read and check the Terms & Conditions (including login and storage disclosure) to create an account.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      const detectedCurrency = await detectCurrencyFromIp();
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: getAuthRedirectUrl(),
          data: {
            store_name: cleanStoreName,
            owner_name: cleanOwnerName,
            currency: detectedCurrency,
            terms_accepted_at: nowIso,
            terms_version: CURRENT_TERMS_VERSION,
          },
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setErrorMessage('An account with this email already exists. Please Log In instead.');
        return;
      }

      if (!data.session) {
        setPendingConfirmationEmail(cleanEmail);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to create account right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    const cleanEmail = resolveLoginEmail(email);
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Enter your registered email address to receive a reset link.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: getAuthRedirectUrl(),
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setInfoMessage(`Password reset instructions sent to ${cleanEmail}. Check your inbox.`);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    if (newPassword.length < 6) {
      setErrorMessage('New password must be at least 6 characters.');
      return;
    }
    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setInfoMessage('Password updated successfully! Opening your store...');
        onRecoveryComplete?.();
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#f4f6f8] dark:bg-[#0b1117] text-slate-900 dark:text-slate-100">
      {/* Top Minimal Utility Bar */}
      <header className="w-full max-w-5xl mx-auto px-4 pt-4 pt-safe flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm">
            <Store className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="font-display font-extrabold text-sm sm:text-base leading-none">
              Retail&apos;s GM
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Store Cloud Account
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex items-center">
            <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" aria-hidden="true" />
            <select
              aria-label="Select Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="pl-7 pr-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131b24] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {supportedLanguages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.nativeName}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Light/Dark Mode"
            className="touch-target flex items-center justify-center rounded-xl bg-white dark:bg-[#131b24] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-md space-y-4">
          <div className="bg-white dark:bg-[#131b24] rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xl overflow-hidden">
            {/* Brand Header Banner */}
            <div className="bg-gradient-to-br from-brand-700 via-brand-600 to-emerald-600 px-6 py-6 text-white">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold mb-2">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Supabase Cloud Sync</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
                {isPasswordRecovery
                  ? 'Set a New Password'
                  : pendingConfirmationEmail
                  ? 'Confirm Your Email'
                  : mode === 'login'
                  ? 'Welcome Back to Your Store'
                  : mode === 'signup'
                  ? 'Create Your Store Account'
                  : 'Reset Your Password'}
              </h1>
              <p className="text-xs text-emerald-100/90 mt-1">
                {isPasswordRecovery
                  ? 'Choose a strong password for your Retail’s GM account.'
                  : pendingConfirmationEmail
                  ? 'One quick step to activate cloud inventory & sales sync.'
                  : mode === 'login'
                  ? 'Sign in to access your synced inventory, expiries, and POS billing.'
                  : 'Back up your catalog, batch expiry alerts, and sales reports securely.'}
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Password Recovery Mode */}
              {isPasswordRecovery ? (
                <form onSubmit={handleUpdatePassword} className="space-y-4">
                  {errorMessage && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{errorMessage}</span>
                    </div>
                  )}
                  {infoMessage && (
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{infoMessage}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[48px] bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <span>{isSubmitting ? 'Updating...' : 'Save New Password'}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </form>
              ) : pendingConfirmationEmail ? (
                /* Email Confirmation Screen */
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2 text-center">
                    <div className="w-11 h-11 rounded-full bg-brand-600 text-white flex items-center justify-center mx-auto">
                      <Mail className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      Verification Link Sent
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      We sent a confirmation link to{' '}
                      <strong className="text-slate-900 dark:text-white break-all">
                        {pendingConfirmationEmail}
                      </strong>
                      . Open the link in your email to activate your account, then return here to
                      Log In.
                    </p>
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                      Already clicked the confirmation link? Come back to this tab and click{' '}
                      <strong>Back to Log In</strong> below.
                    </p>
                  </div>

                  {errorMessage && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{errorMessage}</span>
                    </div>
                  )}
                  {infoMessage && (
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{infoMessage}</span>
                    </div>
                  )}

                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleResendConfirmation}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSubmitting ? 'animate-spin' : ''}`} aria-hidden="true" />
                      <span>Resend Verification Email</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm"
                    >
                      <span>Back to Log In</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Mode Tabs (Log In / Create Account) */}
                  {mode !== 'forgot' && (
                    <div
                      role="tablist"
                      aria-label="Account Authentication Mode"
                      className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'login'}
                        onClick={() => switchMode('login')}
                        className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold transition-all ${
                          mode === 'login'
                            ? 'bg-white dark:bg-slate-800 text-brand-700 dark:text-emerald-300 shadow-xs'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Log In
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'signup'}
                        onClick={() => switchMode('signup')}
                        className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold transition-all ${
                          mode === 'signup'
                            ? 'bg-white dark:bg-slate-800 text-brand-700 dark:text-emerald-300 shadow-xs'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Create Account
                      </button>
                    </div>
                  )}

                  {/* Alerts */}
                  {errorMessage && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 space-y-2">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{errorMessage}</span>
                      </div>
                      {needsEmailResend && (
                        <button
                          type="button"
                          onClick={handleResendConfirmation}
                          disabled={isSubmitting}
                          className="text-xs font-bold underline text-red-800 dark:text-red-200 hover:opacity-80"
                        >
                          Resend confirmation link
                        </button>
                      )}
                    </div>
                  )}

                  {infoMessage && (
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{infoMessage}</span>
                    </div>
                  )}

                  {/* LOGIN FORM */}
                  {mode === 'login' && (
                    <form onSubmit={handleLogin} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                          Email or Username
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                          <input
                            type="text"
                            required
                            autoComplete="username"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="owner@yourstore.com or Demo"
                            className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-brand-500"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Password
                          </label>
                          <button
                            type="button"
                            onClick={() => switchMode('forgot')}
                            className="text-[11px] font-semibold text-brand-700 dark:text-emerald-400 hover:underline"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="w-full min-h-[46px] pl-10 pr-11 py-2.5 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-brand-500"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full min-h-[48px] px-4 py-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        <span>{isSubmitting ? 'Signing In...' : 'Log In to Store'}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/60 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-emerald-900 dark:text-emerald-200">
                            Review Demo Store Account
                          </div>
                          <div className="text-[11px] text-emerald-800/90 dark:text-emerald-300/90 font-mono">
                            Name: Demo &nbsp;•&nbsp; Pass: Demo1
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            resetFeedback();
                            setEmail('Demo');
                            setPassword('Demo1');
                          }}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-brand-700 dark:text-emerald-300 font-bold text-[11px] hover:bg-emerald-100/60 shrink-0"
                        >
                          Fill Demo
                        </button>
                      </div>
                    </form>
                  )}

                  {/* SIGNUP FORM */}
                  {mode === 'signup' && (
                    <form onSubmit={handleSignup} className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Store Name <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <Store className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                            <input
                              type="text"
                              required
                              value={storeName}
                              onChange={(e) => setStoreName(e.target.value)}
                              placeholder="A-One General Store"
                              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-brand-500"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Owner Name <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                            <input
                              type="text"
                              required
                              value={ownerName}
                              onChange={(e) => setOwnerName(e.target.value)}
                              placeholder="Rajesh Kumar"
                              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-brand-500"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Email Address <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                          <input
                            type="email"
                            required
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="owner@yourstore.com"
                            className="w-full min-h-[46px] pl-10 pr-3.5 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-brand-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Password <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                            <input
                              type={showPassword ? 'text' : 'password'}
                              required
                              minLength={6}
                              autoComplete="new-password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Min 6 chars"
                              className="w-full min-h-[44px] pl-9 pr-9 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-brand-500"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                <Eye className="w-4 h-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Confirm Password <span className="text-red-500">*</span>
                          </label>
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter password"
                            className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-brand-500"
                          />
                        </div>
                      </div>

                      {/* Data Destination & Database Disclosure Notice */}
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-200">
                          <Database className="w-3.5 h-3.5 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                          <span>Login &amp; Storage Transparency</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                          Your login credentials are verified by <strong>Supabase Auth</strong> (
                          <span className="font-mono">xxtakzthofhryoaykhga.supabase.co</span>). Your
                          products, batches, and sales records are saved privately to our{' '}
                          <strong>Supabase PostgreSQL cloud database</strong> (with Row-Level
                          Security) plus local offline cache in your browser.
                        </p>
                      </div>

                      {/* Required Terms & Conditions Checkbox */}
                      <div
                        className={`p-3 rounded-xl border transition-colors ${
                          acceptedTerms
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                            : errorMessage && !acceptedTerms
                            ? 'bg-red-50/70 dark:bg-red-950/30 border-red-400 dark:border-red-800'
                            : 'bg-white dark:bg-slate-900/40 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <label className="flex items-start gap-2.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={acceptedTerms}
                            onChange={(e) => setAcceptedTerms(e.target.checked)}
                            className="mt-0.5 w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 shrink-0 cursor-pointer"
                          />
                          <span className="text-xs text-slate-700 dark:text-slate-200 leading-snug">
                            I agree to the{' '}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setIsTermsOpen(true);
                              }}
                              className="font-bold text-brand-700 dark:text-emerald-400 underline hover:opacity-80"
                            >
                              Terms &amp; Conditions and Login/Storage Policy
                            </button>{' '}
                            <span className="text-red-500 font-bold">*</span>
                          </span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full min-h-[48px] px-4 py-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        <span>{isSubmitting ? 'Creating Account...' : 'Create Store Account'}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </form>
                  )}

                  {/* FORGOT PASSWORD FORM */}
                  {mode === 'forgot' && (
                    <form onSubmit={handleForgotPassword} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                          Registered Email Address
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="owner@yourstore.com"
                            className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-brand-500"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full min-h-[48px] px-4 py-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        <span>{isSubmitting ? 'Sending Link...' : 'Send Password Reset Link'}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="w-full min-h-[40px] text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                      >
                        Back to Log In
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Subtle Footer Terms Quick Link */}
          <div className="text-center text-[11px] text-slate-500 dark:text-slate-400 px-2">
            Secured via Supabase Auth &amp; PostgreSQL Cloud Database.{' '}
            <button
              type="button"
              onClick={() => setIsTermsOpen(true)}
              className="font-semibold underline hover:text-slate-800 dark:hover:text-slate-200"
            >
              Read Terms &amp; Data Policy
            </button>
          </div>
        </div>
      </main>

      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        onAccept={() => setAcceptedTerms(true)}
        readOnly={mode !== 'signup'}
      />
    </div>
  );
};
