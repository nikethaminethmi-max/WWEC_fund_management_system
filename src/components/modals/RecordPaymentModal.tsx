import React, { useEffect, useMemo, useState } from 'react';
import { Lock, X } from 'lucide-react';
import {
  Customer,
  PaymentMethod,
  Project,
  ProjectPart,
} from '../../types/wwec';
import {
  formatLKR,
  getPartRemainingAmount,
  getSortedParts,
  isPartPaymentLocked,
} from '../../utils/projectHelpers';

export interface RecordPaymentPayload {
  customerId: string;
  projectId: string;
  partId: string;
  amount: number;
  method: PaymentMethod;
  date: string;
  reference: string;
}

interface RecordPaymentModalProps {
  isOpen: boolean;
  customers: Customer[];
  projects: Project[];
  parts: ProjectPart[];
  initialCustomerId?: string;
  initialProjectId?: string;
  initialPartId?: string;
  onClose: () => void;
  onSubmit: (payload: RecordPaymentPayload) => Promise<void> | void;
}

export function RecordPaymentModal({
  isOpen,
  customers,
  projects,
  parts,
  initialCustomerId,
  initialProjectId,
  initialPartId,
  onClose,
  onSubmit,
}: RecordPaymentModalProps) {
  const [customerId, setCustomerId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [partId, setPartId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.BankTransfer);
  const [date, setDate] = useState('2026-11-30');
  const [reference, setReference] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const customerProjects = useMemo(
    () => projects.filter((p) => p.customerId === customerId),
    [projects, customerId]
  );

  const sortedProjectParts = useMemo(
    () => getSortedParts(parts.filter((pt) => pt.projectId === projectId)),
    [parts, projectId]
  );

  const selectedPart = useMemo(
    () => sortedProjectParts.find((pt) => pt.id === partId) || null,
    [sortedProjectParts, partId]
  );

  useEffect(() => {
    if (!isOpen) return;
    const defaultCust = initialCustomerId || customers[0]?.id || '';
    setCustomerId(defaultCust);

    const custProjs = projects.filter((p) => p.customerId === defaultCust);
    const defaultProj = initialProjectId || custProjs[0]?.id || '';
    setProjectId(defaultProj);

    const projParts = getSortedParts(parts.filter((pt) => pt.projectId === defaultProj));
    const unlockedUnpaid = projParts.find(
      (pt) => !isPartPaymentLocked(pt, projParts) && getPartRemainingAmount(pt) > 0
    );
    const defaultPart = initialPartId || unlockedUnpaid?.id || '';
    setPartId(defaultPart);

    const targetPart = projParts.find((pt) => pt.id === defaultPart);
    setAmount(targetPart ? String(getPartRemainingAmount(targetPart)) : '');
    setMethod(PaymentMethod.BankTransfer);
    setDate('2026-11-30');
    setReference('');
    setIsSubmitting(false);
    setError('');
  }, [isOpen, initialCustomerId, initialProjectId, initialPartId, customers, projects, parts]);

  if (!isOpen) return null;

  const handleCustomerChange = (newCustomerId: string) => {
    setCustomerId(newCustomerId);
    const nextProjects = projects.filter((p) => p.customerId === newCustomerId);
    const nextProjId = nextProjects[0]?.id || '';
    setProjectId(nextProjId);

    const projParts = getSortedParts(parts.filter((pt) => pt.projectId === nextProjId));
    const unlocked = projParts.find(
      (pt) => !isPartPaymentLocked(pt, projParts) && getPartRemainingAmount(pt) > 0
    );
    setPartId(unlocked?.id || '');
    setAmount(unlocked ? String(getPartRemainingAmount(unlocked)) : '');
    setError('');
  };

  const handleProjectChange = (newProjectId: string) => {
    setProjectId(newProjectId);
    const projParts = getSortedParts(parts.filter((pt) => pt.projectId === newProjectId));
    const unlocked = projParts.find(
      (pt) => !isPartPaymentLocked(pt, projParts) && getPartRemainingAmount(pt) > 0
    );
    setPartId(unlocked?.id || '');
    setAmount(unlocked ? String(getPartRemainingAmount(unlocked)) : '');
    setError('');
  };

  const handlePartChange = (newPartId: string) => {
    setPartId(newPartId);
    const part = sortedProjectParts.find((pt) => pt.id === newPartId);
    setAmount(part ? String(getPartRemainingAmount(part)) : '');
    setError('');
  };

  const remaining = selectedPart ? getPartRemainingAmount(selectedPart) : 0;
  const isAlreadyPaid = selectedPart
    ? isPartPaymentLocked(selectedPart, sortedProjectParts) || remaining <= 0
    : false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!customerId || !projectId || !partId || !selectedPart) {
      setError('Please select a customer, project, and an unpaid project part.');
      return;
    }
    if (isAlreadyPaid || remaining <= 0) {
      setError('This project part is already paid and locked.');
      return;
    }
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid payment amount greater than 0.');
      return;
    }
    if (numericAmount > remaining) {
      setError(`Amount cannot exceed the remaining balance of ${formatLKR(remaining)}.`);
      return;
    }
    if (!reference.trim()) {
      setError('Please enter a payment reference or receipt number.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await onSubmit({
        customerId,
        projectId,
        partId,
        amount: numericAmount,
        method,
        date,
        reference: reference.trim(),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save payment. Please try again.'
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-payment-title"
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="record-payment-title" className="font-display text-lg font-bold text-slate-900">
              Record Customer Payment
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Only authorized WWEC staff can confirm received payments.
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="modal-pay-customer" className="block text-xs font-medium text-slate-700 mb-1.5">
              Customer *
            </label>
            <select
              id="modal-pay-customer"
              value={customerId}
              onChange={(e) => handleCustomerChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="modal-pay-project" className="block text-xs font-medium text-slate-700 mb-1.5">
              Project *
            </label>
            <select
              id="modal-pay-project"
              value={projectId}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            >
              {customerProjects.length === 0 ? (
                <option value="">No projects found for customer</option>
              ) : (
                customerProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="modal-pay-part" className="block text-xs font-medium text-slate-700 mb-1.5">
              Project Part *
            </label>
            <select
              id="modal-pay-part"
              value={partId}
              onChange={(e) => handlePartChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            >
              <option value="">Select an unpaid project part</option>
              {sortedProjectParts.map((pt) => {
                const rem = getPartRemainingAmount(pt);
                const isPaidLocked = isPartPaymentLocked(pt, sortedProjectParts) || rem <= 0;
                const suffix = isPaidLocked
                  ? ' — Paid (Locked)'
                  : ` — Remaining: ${formatLKR(rem)}`;
                return (
                  <option key={pt.id} value={pt.id} disabled={isPaidLocked}>
                    Part {pt.order}: {pt.name}
                    {suffix}
                  </option>
                );
              })}
            </select>
          </div>

          {selectedPart && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-600">Agreed Cost:</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatLKR(selectedPart.agreedCost)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Paid So Far:</span>
                <span className="font-mono tabular-nums font-medium text-emerald-700">
                  {formatLKR(selectedPart.paidAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1">
                <span className="font-medium text-slate-700">Remaining Balance:</span>
                <span className="font-mono tabular-nums font-semibold text-[#0F2942]">
                  {formatLKR(remaining)}
                </span>
              </div>
              {isAlreadyPaid && (
                <div className="flex items-center gap-1.5 text-emerald-700 pt-1">
                  <Lock className="h-3.5 w-3.5" />
                  <span>This part is already paid and locked.</span>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="modal-pay-amount" className="block text-xs font-medium text-slate-700 mb-1.5">
                Amount Received (LKR) *
              </label>
              <input
                id="modal-pay-amount"
                type="number"
                min={1}
                max={remaining || undefined}
                required
                disabled={!selectedPart || isAlreadyPaid || remaining <= 0 || isSubmitting}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 disabled:bg-slate-100 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>

            <div>
              <label htmlFor="modal-pay-method" className="block text-xs font-medium text-slate-700 mb-1.5">
                Payment Method *
              </label>
              <select
                id="modal-pay-method"
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              >
                <option value={PaymentMethod.Cash}>Cash</option>
                <option value={PaymentMethod.BankTransfer}>Bank Transfer</option>
                <option value={PaymentMethod.Cheque}>Cheque</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="modal-pay-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                Payment Date *
              </label>
              <input
                id="modal-pay-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>

            <div>
              <label htmlFor="modal-pay-ref" className="block text-xs font-medium text-slate-700 mb-1.5">
                Payment Reference *
              </label>
              <input
                id="modal-pay-ref"
                type="text"
                required
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. BOC-TRF-90211 or Receipt #"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedPart || isAlreadyPaid || remaining <= 0 || isSubmitting}
              className="rounded-lg bg-[#0F2942] px-5 py-2 text-sm font-medium text-white hover:bg-[#173A5E] transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}