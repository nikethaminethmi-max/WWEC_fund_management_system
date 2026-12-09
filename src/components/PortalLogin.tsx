import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  User,
  UserCheck,
} from 'lucide-react';
import { ADMIN_CREDENTIALS } from '../data/mockData';
import { apiRequest } from '../lib/api';
import { setToken } from '../lib/token';
import { Customer } from '../types/wwec';

interface StaffLoginInfo {
  staffName?: string;
  staffTitle?: string;
}

interface PortalLoginProps {
  customers: Customer[];
  requiresSetup?: boolean;
  onLoginStaff: (info?: StaffLoginInfo) => void;
  onLoginCustomer: (customerId: string) => void;
  onResetCustomerPassword: (
    customerId: string,
    newPassword: string,
    options?: { email?: string; code?: string }
  ) => Promise<void> | void;
}

interface AuthResponse {
  token?: string;
  jwt?: string;
  accessToken?: string;
  staffName?: string;
  staffTitle?: string;
  customerId?: string;
  message?: string;
}

interface ForgotPasswordResponse {
  message?: string;
  emailSent?: boolean;
  previewCode?: string;
  code?: string;
  expiresInSeconds?: number;
}

function extractJwt(res: AuthResponse): string | null {
  return res.token || res.jwt || res.accessToken || null;
}

function isNetworkFailure(err: unknown): boolean {
  return (
    err instanceof TypeError ||
    (err instanceof Error &&
      (err.message.includes('Failed to fetch') ||
        err.message.includes('NetworkError') ||
        err.message.includes('Load failed')))
  );
}

function extractReadableError(err: unknown, fallback: string): string {
  if (!(err instanceof Error) || !err.message) return fallback;
  const raw = err.message.trim();
  try {
    const parsed = JSON.parse(raw) as { message?: string; error?: string };
    if (parsed.message) return parsed.message;
    if (parsed.error) return parsed.error;
  } catch {
    // Plain text error body
  }
  return raw;
}

export function PortalLogin({
  customers,
  requiresSetup = false,
  onLoginStaff,
  onLoginCustomer,
  onResetCustomerPassword,
}: PortalLoginProps) {
  const [activeTab, setActiveTab] = useState<'staff' | 'customer'>('staff');
  const [imgError, setImgError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // Staff / Admin login or initial setup state
  const [staffName, setStaffName] = useState('');
  const [staffTitle, setStaffTitle] = useState('Project Coordinator');
  const [staffUsername, setStaffUsername] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [staffError, setStaffError] = useState('');
  const [setupDoneNotice, setSetupDoneNotice] = useState('');
  const [submittingStaff, setSubmittingStaff] = useState(false);

  // Customer login state
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPassword, setCustomerPassword] = useState('');
  const [showCustomerPassword, setShowCustomerPassword] = useState(false);
  const [customerError, setCustomerError] = useState('');
  const [resetSuccessMessage, setResetSuccessMessage] = useState('');
  const [submittingCustomer, setSubmittingCustomer] = useState(false);

  // Customer Forgot Password state
  const [customerView, setCustomerView] = useState<
    'login' | 'forgot-email' | 'forgot-verify'
  >('login');
  const [resetEmailInput, setResetEmailInput] = useState('');
  const [resetError, setResetError] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyingReset, setVerifyingReset] = useState(false);
  const [verificationState, setVerificationState] = useState<{
    customerId: string;
    email: string;
    code?: string;
    emailSent: boolean;
    expiresAt: number;
  } | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const generateSixDigitCode = () =>
    Math.floor(100000 + Math.random() * 900000).toString();

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError('');
    setSetupDoneNotice('');
    setSubmittingStaff(true);

    try {
      if (requiresSetup) {
        const res = await apiRequest<AuthResponse>('/auth/staff/setup', {
          method: 'POST',
          body: JSON.stringify({
            username: staffUsername.trim(),
            password: staffPassword,
            staffName: staffName.trim() || staffUsername.trim(),
            staffTitle: staffTitle.trim() || 'Project Coordinator',
          }),
        });
        const jwt = extractJwt(res);
        if (jwt) {
          setToken(jwt);
          onLoginStaff({
            staffName: res.staffName || staffName.trim() || staffUsername.trim(),
            staffTitle:
              res.staffTitle || staffTitle.trim() || 'Project Coordinator',
          });
        } else {
          setSetupDoneNotice(
            res.message || 'Initial staff account created. You can now sign in.'
          );
          setStaffPassword('');
        }
        return;
      }

      const res = await apiRequest<AuthResponse>('/auth/staff/login', {
        method: 'POST',
        body: JSON.stringify({
          username: staffUsername.trim(),
          password: staffPassword,
        }),
      });
      const jwt = extractJwt(res);
      if (jwt) {
        setToken(jwt);
      }
      onLoginStaff({
        staffName: res.staffName,
        staffTitle: res.staffTitle,
      });
    } catch (err) {
      if (
        isNetworkFailure(err) &&
        !requiresSetup &&
        staffUsername.trim().toLowerCase() === ADMIN_CREDENTIALS.username &&
        staffPassword === ADMIN_CREDENTIALS.password
      ) {
        onLoginStaff();
        return;
      }

      setStaffError(
        extractReadableError(err, 'Invalid admin username or password.')
      );
    } finally {
      setSubmittingStaff(false);
    }
  };

  const handleCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerError('');
    setResetSuccessMessage('');
    setSubmittingCustomer(true);

    const normalizedEmail = customerEmail.trim().toLowerCase();

    try {
      const res = await apiRequest<AuthResponse>('/auth/customer/login', {
        method: 'POST',
        body: JSON.stringify({
          email: normalizedEmail,
          password: customerPassword,
        }),
      });
      const jwt = extractJwt(res);
      if (jwt) {
        setToken(jwt);
      }
      const matched = customers.find(
        (c) => c.email.toLowerCase() === normalizedEmail
      );
      onLoginCustomer(
        res.customerId || matched?.id || customers[0]?.id || 'CUST-001'
      );
    } catch (err) {
      if (isNetworkFailure(err)) {
        const matched = customers.find(
          (c) =>
            c.email.toLowerCase() === normalizedEmail &&
            c.password === customerPassword
        );
        if (matched) {
          onLoginCustomer(matched.id);
          return;
        }
      }

      setCustomerError(
        extractReadableError(err, 'Invalid customer email or password.')
      );
    } finally {
      setSubmittingCustomer(false);
    }
  };

  const requestResetCodeForEmail = async (normalizedEmail: string) => {
    const matched = customers.find(
      (c) => c.email.toLowerCase() === normalizedEmail
    );
    const expiresInMs = 10 * 60 * 1000;

    try {
      const res = await apiRequest<ForgotPasswordResponse>(
        '/auth/customer/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email: normalizedEmail }),
        }
      );

      const expiry = res.expiresInSeconds
        ? Date.now() + res.expiresInSeconds * 1000
        : Date.now() + expiresInMs;

      setVerificationState({
        customerId: matched?.id || '',
        email: normalizedEmail,
        code: res.previewCode || res.code,
        emailSent: Boolean(res.emailSent),
        expiresAt: expiry,
      });
      setCodeInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setResendCooldown(30);
      setCustomerView('forgot-verify');
    } catch (err) {
      if (isNetworkFailure(err)) {
        if (!matched) {
          throw new Error(
            'No registered customer account found with that email address.'
          );
        }
        setVerificationState({
          customerId: matched.id,
          email: matched.email,
          code: generateSixDigitCode(),
          emailSent: false,
          expiresAt: Date.now() + expiresInMs,
        });
        setCodeInput('');
        setNewPasswordInput('');
        setConfirmPasswordInput('');
        setResendCooldown(30);
        setCustomerView('forgot-verify');
        return;
      }

      throw new Error(
        extractReadableError(
          err,
          'Unable to send verification code. Please check the email address.'
        )
      );
    }
  };

  const handleSendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    const normalizedEmail = resetEmailInput.trim().toLowerCase();
    if (!normalizedEmail) {
      setResetError('Please enter your registered email address.');
      return;
    }

    setSendingCode(true);
    try {
      await requestResetCodeForEmail(normalizedEmail);
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : 'Failed to send verification code.'
      );
    } finally {
      setSendingCode(false);
    }
  };

  const handleResendCode = async () => {
    if (!verificationState || resendCooldown > 0 || sendingCode) return;
    setResetError('');
    setSendingCode(true);
    try {
      await requestResetCodeForEmail(verificationState.email);
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : 'Failed to resend verification code.'
      );
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyAndResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    if (!verificationState) {
      setResetError('Verification session expired. Please request a new code.');
      return;
    }

    if (Date.now() > verificationState.expiresAt) {
      setResetError(
        'This verification code has expired. Please request a new code.'
      );
      return;
    }

    const trimmedCode = codeInput.trim();
    if (trimmedCode.length !== 6) {
      setResetError('Please enter the 6-digit verification code.');
      return;
    }

    // When a local preview code was generated (offline fallback), validate it client-side too
    if (verificationState.code && trimmedCode !== verificationState.code) {
      setResetError(
        'Incorrect verification code. Please check the 6-digit code and try again.'
      );
      return;
    }

    const trimmedPassword = newPasswordInput.trim();
    if (trimmedPassword.length < 4) {
      setResetError('New password must be at least 4 characters.');
      return;
    }

    if (newPasswordInput !== confirmPasswordInput) {
      setResetError('New password and confirmation do not match.');
      return;
    }

    setVerifyingReset(true);
    try {
      await onResetCustomerPassword(verificationState.customerId, trimmedPassword, {
        email: verificationState.email,
        code: trimmedCode,
      });

      setCustomerEmail(verificationState.email);
      setCustomerPassword('');
      setVerificationState(null);
      setCustomerView('login');
      setCustomerError('');
      setResetSuccessMessage(
        'Password updated successfully. You can now sign in with your new password.'
      );
    } catch (err) {
      setResetError(
        extractReadableError(
          err,
          'Could not verify code or reset password. Please try again.'
        )
      );
    } finally {
      setVerifyingReset(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200/80 blueprint-grid flex flex-col justify-center p-4 sm:p-6 lg:p-10">
      <div className="mx-auto w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-lg shadow-slate-900/5 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Visual Column */}
        <div className="relative lg:col-span-5 bg-[#0A1D30] min-h-[260px] lg:min-h-[580px] flex flex-col justify-between overflow-hidden">
          {!imgError ? (
            <img
              src="/src/assets/images/wwec_twilight_architecture_1796104823271.jpg"
              alt="World Wide Engineering & Constructions illuminated modern architectural building"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#0F2942] via-[#173A5E] to-[#0A1D30]" />
          )}

          {/* Measured architectural twilight scrim */}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#071524]/95 via-[#0F2942]/35 to-[#071524]/70"
            aria-hidden="true"
          />

          {/* Minimal architectural label */}
          <div className="relative z-10 p-6 sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200/90">
              WWEC Construction Portal
            </p>
          </div>

          <div className="relative z-10 p-6 sm:p-8 space-y-2.5">
            <h1
              className="font-display text-2xl sm:text-[28px] font-bold text-white leading-tight tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Project, Progress & Payment Portal
            </h1>
            <p className="text-sm text-slate-200/95 leading-relaxed max-w-sm">
              Track construction stages, manage customer projects, and verify
              milestone payments in one unified system.
            </p>
          </div>
        </div>

        {/* Right Login Column */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="mx-auto w-full max-w-md space-y-7">
            <div className="space-y-4 text-center">
              {!logoError ? (
                <div className="flex justify-center pb-1">
                  <img
                    src="/assets/aistudio/logo_1ab7d765.png"
                    alt="World Wide Engineering & Constructions"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="h-16 sm:h-20 w-auto object-contain"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2.5 pb-1 text-left">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F2942] text-white">
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900 tracking-tight">
                      WWEC
                    </p>
                    <p className="text-xs text-slate-500">
                      World Wide Engineering & Constructions
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                  {activeTab === 'staff' && requiresSetup
                    ? 'Initial Staff Setup'
                    : 'Sign In'}
                </h2>
                <p className="text-sm text-slate-500">
                  {activeTab === 'staff' && requiresSetup
                    ? 'Create the initial staff/admin account for this system.'
                    : 'Select your account type and enter your credentials.'}
                </p>
              </div>
            </div>

            {/* Portal Tab Switcher */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200/60">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('staff');
                  setStaffError('');
                  setCustomerView('login');
                  setResetError('');
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all whitespace-nowrap ${
                  activeTab === 'staff'
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <HardHat className="h-4 w-4" aria-hidden="true" />
                <span>Admin / Staff</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('customer');
                  setCustomerError('');
                  setResetError('');
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all whitespace-nowrap ${
                  activeTab === 'customer'
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>Customer Login</span>
              </button>
            </div>

            {activeTab === 'staff' ? (
              <form onSubmit={handleStaffSubmit} className="space-y-5">
                {setupDoneNotice && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    {setupDoneNotice}
                  </div>
                )}

                {staffError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {staffError}
                  </div>
                )}

                {requiresSetup && (
                  <>
                    <div>
                      <label
                        htmlFor="staff-fullname"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Staff Full Name
                      </label>
                      <input
                        id="staff-fullname"
                        type="text"
                        required
                        value={staffName}
                        onChange={(e) => setStaffName(e.target.value)}
                        placeholder="Enter full name"
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="staff-title"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Staff Title
                      </label>
                      <input
                        id="staff-title"
                        type="text"
                        required
                        value={staffTitle}
                        onChange={(e) => setStaffTitle(e.target.value)}
                        placeholder="e.g. Project Coordinator"
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="staff-username"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Admin Username
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="staff-username"
                      type="text"
                      required
                      value={staffUsername}
                      onChange={(e) => setStaffUsername(e.target.value)}
                      placeholder="Enter admin username"
                      autoComplete="username"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="staff-password"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="staff-password"
                      type={showStaffPassword ? 'text' : 'password'}
                      required
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowStaffPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
                      aria-label={
                        showStaffPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showStaffPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingStaff}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-4 py-3 text-sm font-semibold text-white hover:bg-[#173A5E] disabled:opacity-60 transition-colors shadow-sm"
                >
                  <span>
                    {submittingStaff
                      ? 'Please wait...'
                      : requiresSetup
                      ? 'Complete Initial Setup'
                      : 'Sign In to Staff Portal'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            ) : customerView === 'login' ? (
              <form onSubmit={handleCustomerSubmit} className="space-y-5">
                {resetSuccessMessage && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{resetSuccessMessage}</span>
                  </div>
                )}

                {customerError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {customerError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="customer-email"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="customer-email"
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="name@example.com"
                      autoComplete="email"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="customer-password"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmailInput(customerEmail);
                        setResetError('');
                        setCustomerError('');
                        setResetSuccessMessage('');
                        setCustomerView('forgot-email');
                      }}
                      className="text-xs font-medium text-[#0F2942] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="customer-password"
                      type={showCustomerPassword ? 'text' : 'password'}
                      required
                      value={customerPassword}
                      onChange={(e) => setCustomerPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCustomerPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
                      aria-label={
                        showCustomerPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showCustomerPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingCustomer}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-4 py-3 text-sm font-semibold text-white hover:bg-[#173A5E] disabled:opacity-60 transition-colors shadow-sm"
                >
                  <span>
                    {submittingCustomer
                      ? 'Signing In...'
                      : 'Sign In to Customer Portal'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            ) : customerView === 'forgot-email' ? (
              <form onSubmit={handleSendResetCode} className="space-y-5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setResetError('');
                      setCustomerView('login');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back to Sign In</span>
                  </button>
                  <span className="text-xs font-medium text-slate-500">
                    Step 1 of 2
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Reset Your Password
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Enter your registered customer email address to receive a
                    6-digit verification code.
                  </p>
                </div>

                {resetError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {resetError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reset-customer-email"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Registered Email Address
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="reset-customer-email"
                      type="email"
                      required
                      value={resetEmailInput}
                      onChange={(e) => setResetEmailInput(e.target.value)}
                      placeholder="name@example.com"
                      autoComplete="email"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={sendingCode}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-4 py-3 text-sm font-semibold text-white hover:bg-[#173A5E] disabled:opacity-60 transition-colors shadow-sm"
                >
                  <span>
                    {sendingCode ? 'Sending Code...' : 'Send Verification Code'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleVerifyAndResetPassword}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setResetError('');
                      setCustomerView('forgot-email');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Change Email</span>
                  </button>
                  <span className="text-xs font-medium text-slate-500">
                    Step 2 of 2
                  </span>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-700 space-y-1.5">
                  {verificationState?.emailSent ? (
                    <p>
                      A 6-digit verification code has been emailed to{' '}
                      <span className="font-semibold text-slate-900">
                        {verificationState.email}
                      </span>{' '}
                      (valid for 10 minutes). Check your inbox or spam folder.
                    </p>
                  ) : (
                    <>
                      <p>
                        Verification code prepared for{' '}
                        <span className="font-semibold text-slate-900">
                          {verificationState?.email}
                        </span>{' '}
                        (expires in 10 minutes).
                      </p>
                      {verificationState?.code && (
                        <p className="text-slate-600">
                          SMTP mail not configured — preview code:{' '}
                          <span className="font-mono font-bold text-[#0F2942] tracking-wider">
                            {verificationState.code}
                          </span>
                        </p>
                      )}
                    </>
                  )}
                </div>

                {resetError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {resetError}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="reset-code-input"
                      className="block text-xs font-medium text-slate-700"
                    >
                      6-Digit Verification Code
                    </label>
                    <button
                      type="button"
                      disabled={resendCooldown > 0 || sendingCode}
                      onClick={() => void handleResendCode()}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0F2942] hover:underline disabled:text-slate-400 disabled:no-underline"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${sendingCode ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>
                        {sendingCode
                          ? 'Sending...'
                          : resendCooldown > 0
                          ? `Resend in ${resendCooldown}s`
                          : 'Resend Code'}
                      </span>
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="reset-code-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={codeInput}
                      onChange={(e) =>
                        setCodeInput(
                          e.target.value.replace(/\D/g, '').slice(0, 6)
                        )
                      }
                      placeholder="Enter 6-digit code"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 font-mono text-sm tracking-[0.2em] text-slate-900 placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-new-password"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="reset-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={4}
                      value={newPasswordInput}
                      onChange={(e) => setNewPasswordInput(e.target.value)}
                      placeholder="Minimum 4 characters"
                      autoComplete="new-password"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
                      aria-label={
                        showNewPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="reset-confirm-password"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={4}
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Re-enter new password"
                      autoComplete="new-password"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={verifyingReset}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-4 py-3 text-sm font-semibold text-white hover:bg-[#173A5E] disabled:opacity-60 transition-colors shadow-sm"
                >
                  <span>
                    {verifyingReset
                      ? 'Updating Password...'
                      : 'Verify Code & Set New Password'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            )}

            <p className="pt-2 border-t border-slate-100 text-xs text-slate-400">
              World Wide Engineering & Constructions (Pvt) Ltd
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}