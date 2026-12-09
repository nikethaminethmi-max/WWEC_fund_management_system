import React, { useState } from 'react';
import { X } from 'lucide-react';

export interface RegisterCustomerPayload {
  customerName: string;
  contactNumber: string;
  email: string;
  password: string;
  address: string;
  projectName: string;
  projectLocation: string;
  projectDescription: string;
  startDate: string;
  expectedCompletionDate: string;
}

interface RegisterCustomerModalProps {
  isOpen: boolean;
  existingEmails: string[];
  onClose: () => void;
  onSubmit: (payload: RegisterCustomerPayload) => Promise<void> | void;
}

export function RegisterCustomerModal({
  isOpen,
  existingEmails,
  onClose,
  onSubmit,
}: RegisterCustomerModalProps) {
  const today = '2026-11-30';
  const [customerName, setCustomerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');

  const [projectName, setProjectName] = useState('');
  const [projectLocation, setProjectLocation] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [expectedCompletionDate, setExpectedCompletionDate] = useState('2027-05-30');

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !contactNumber.trim() || !email.trim() || !password.trim() || !address.trim()) {
      setError('Please complete all customer details including portal password.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Customer portal password must be at least 4 characters.');
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (existingEmails.some((eItem) => eItem.toLowerCase() === normalizedEmail)) {
      setError('A customer account with this email already exists. Use Add Project on their profile instead.');
      return;
    }
    if (!projectName.trim() || !projectLocation.trim() || !startDate || !expectedCompletionDate) {
      setError('Please complete the first project details.');
      return;
    }
    if (expectedCompletionDate < startDate) {
      setError('Expected completion date must be on or after the start date.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await onSubmit({
        customerName: customerName.trim(),
        contactNumber: contactNumber.trim(),
        email: email.trim(),
        password: password.trim(),
        address: address.trim(),
        projectName: projectName.trim(),
        projectLocation: projectLocation.trim(),
        projectDescription: projectDescription.trim(),
        startDate,
        expectedCompletionDate,
      });

      setCustomerName('');
      setContactNumber('');
      setEmail('');
      setPassword('');
      setAddress('');
      setProjectName('');
      setProjectLocation('');
      setProjectDescription('');
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save customer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-customer-title"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 id="register-customer-title" className="font-display text-lg font-bold text-slate-900">
              Register Customer & First Project
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Create the customer profile and register their initial construction project in one step.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Section 1: Customer Details */}
          <div className="space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#0F2942] border-b border-slate-100 pb-2">
              1. Customer Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-cust-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Customer Name *
                </label>
                <input
                  id="reg-cust-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Kamal Silva"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div>
                <label htmlFor="reg-cust-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Contact Number *
                </label>
                <input
                  id="reg-cust-phone"
                  type="tel"
                  required
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="e.g. +94 77 123 4567"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div>
                <label htmlFor="reg-cust-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Unique Email Address (Login ID) *
                </label>
                <input
                  id="reg-cust-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. kamal@example.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div>
                <label htmlFor="reg-cust-password" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Customer Portal Password *
                </label>
                <input
                  id="reg-cust-password"
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter portal password"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="reg-cust-address" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Residential Address *
                </label>
                <input
                  id="reg-cust-address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 24, Temple Road, Maharagama"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>
            </div>
          </div>

          {/* Section 2: First Project Details */}
          <div className="space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#0F2942] border-b border-slate-100 pb-2">
              2. First Project Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-proj-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Project Name *
                </label>
                <input
                  id="reg-proj-name"
                  type="text"
                  required
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. House Construction"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div>
                <label htmlFor="reg-proj-loc" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Project Location *
                </label>
                <input
                  id="reg-proj-loc"
                  type="text"
                  required
                  value={projectLocation}
                  onChange={(e) => setProjectLocation(e.target.value)}
                  placeholder="e.g. Maharagama, Colombo"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="reg-proj-desc" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Project Description
                </label>
                <textarea
                  id="reg-proj-desc"
                  rows={2}
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Scope summary agreed with the customer"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div>
                <label htmlFor="reg-proj-start" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Start Date *
                </label>
                <input
                  id="reg-proj-start"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div>
                <label htmlFor="reg-proj-end" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Expected Completion Date *
                </label>
                <input
                  id="reg-proj-end"
                  type="date"
                  required
                  value={expectedCompletionDate}
                  onChange={(e) => setExpectedCompletionDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#0F2942] px-5 py-2 text-sm font-medium text-white hover:bg-[#173A5E] transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Register Customer & Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
