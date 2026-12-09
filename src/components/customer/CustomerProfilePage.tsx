import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import { Customer } from '../../types/wwec';
import { formatDate } from '../../utils/projectHelpers';

interface CustomerProfilePageProps {
  customer: Customer;
  onChangePassword: (newPassword: string) => Promise<void> | void;
}

export function CustomerProfileView({
  customer,
  onChangePassword,
}: CustomerProfilePageProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (currentPassword !== customer.password) {
      setError('Your current password is incorrect.');
      return;
    }
    if (newPassword.trim().length < 4) {
      setError('New password must be at least 4 characters.');
      return;
    }
    if (newPassword.trim() === customer.password) {
      setError('New password must be different from your current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      await onChangePassword(newPassword.trim());
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Your portal password has been updated.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update password.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          My Profile
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Your registered contact details and portal security settings.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F2942] text-white">
            <User className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {customer.name}
            </h2>
            <p className="font-mono text-xs text-slate-500">{customer.id}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 text-sm">
          <div className="flex items-start gap-3">
            <Phone
              className="h-4 w-4 text-slate-400 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-slate-500">Contact Number</p>
              <p className="font-mono text-slate-900 mt-0.5">
                {customer.contactNumber}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Mail
              className="h-4 w-4 text-slate-400 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-slate-500">Email Address</p>
              <p className="text-slate-900 mt-0.5">{customer.email}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 sm:col-span-2">
            <MapPin
              className="h-4 w-4 text-slate-400 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-slate-500">Residential Address</p>
              <p className="text-slate-900 mt-0.5">{customer.address}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar
              className="h-4 w-4 text-slate-400 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs text-slate-500">Registration Date</p>
              <p className="text-slate-900 mt-0.5 tabular-nums">
                {formatDate(customer.registrationDate)}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 text-xs text-slate-500">
          Need to update your phone number or address? Please contact your WWEC
          project coordinator.
        </div>
      </div>

      {/* Security & Change Password */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Change Portal Password
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Update the password you use to sign in to the WWEC Customer Portal.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 shrink-0"
          >
            {showPasswords ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show</span>
              </>
            )}
          </button>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2
                className="h-4 w-4 text-emerald-600 shrink-0"
                aria-hidden="true"
              />
              <span>{success}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="profile-current-password"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Current Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="profile-current-password"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-new-password"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                New Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="profile-new-password"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 4 characters"
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-confirm-password"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="profile-confirm-password"
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={4}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#173A5E] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}