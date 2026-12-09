import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Search } from 'lucide-react';
import {
  Customer,
  PaymentMethod,
  PaymentRecord,
  Project,
  ProjectPart,
} from '../../types/wwec';
import {
  formatDate,
  formatLKR,
  getPartRemainingAmount,
  getSortedParts,
  isPartPaymentLocked,
} from '../../utils/projectHelpers';
import { RecordPaymentPayload } from '../modals/RecordPaymentModal';

interface PaymentsPageProps {
  customers: Customer[];
  projects: Project[];
  parts: ProjectPart[];
  payments: PaymentRecord[];
  onConfirmPayment: (payload: RecordPaymentPayload) => Promise<void> | void;
}

export function PaymentsPage({
  customers,
  projects,
  parts,
  payments,
  onConfirmPayment,
}: PaymentsPageProps) {
  const initialCustomerId = customers[0]?.id ?? '';
  const initialProjects = projects.filter((p) => p.customerId === initialCustomerId);
  const initialProjectId = initialProjects[0]?.id ?? '';
  const initialParts = getSortedParts(
    parts.filter((pt) => pt.projectId === initialProjectId)
  );
  const initialUnlockedPart = initialParts.find(
    (pt) => !isPartPaymentLocked(pt, initialParts) && getPartRemainingAmount(pt) > 0
  );

  const [customerId, setCustomerId] = useState<string>(initialCustomerId);
  const [projectId, setProjectId] = useState<string>(initialProjectId);
  const [partId, setPartId] = useState<string>(initialUnlockedPart?.id ?? '');
  const [amount, setAmount] = useState<string>(
    initialUnlockedPart ? String(getPartRemainingAmount(initialUnlockedPart)) : ''
  );
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.BankTransfer);
  const [date, setDate] = useState<string>('2026-11-30');
  const [reference, setReference] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [formSuccess, setFormSuccess] = useState<string>('');

  const [historySearch, setHistorySearch] = useState<string>('');
  const [historyCustomerFilter, setHistoryCustomerFilter] = useState<string>('all');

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

  const remaining = selectedPart ? getPartRemainingAmount(selectedPart) : 0;
  const isAlreadyPaid = selectedPart
    ? isPartPaymentLocked(selectedPart, sortedProjectParts) || remaining <= 0
    : false;

  const handleCustomerChange = (newCustomerId: string) => {
    setCustomerId(newCustomerId);
    const nextProjs = projects.filter((p) => p.customerId === newCustomerId);
    const nextProjId = nextProjs[0]?.id ?? '';
    setProjectId(nextProjId);
    const projParts = getSortedParts(parts.filter((pt) => pt.projectId === nextProjId));
    const unlocked = projParts.find(
      (pt) => !isPartPaymentLocked(pt, projParts) && getPartRemainingAmount(pt) > 0
    );
    setPartId(unlocked?.id ?? '');
    setAmount(unlocked ? String(getPartRemainingAmount(unlocked)) : '');
    setFormError('');
    setFormSuccess('');
  };

  const handleProjectChange = (newProjectId: string) => {
    setProjectId(newProjectId);
    const projParts = getSortedParts(parts.filter((pt) => pt.projectId === newProjectId));
    const unlocked = projParts.find(
      (pt) => !isPartPaymentLocked(pt, projParts) && getPartRemainingAmount(pt) > 0
    );
    setPartId(unlocked?.id ?? '');
    setAmount(unlocked ? String(getPartRemainingAmount(unlocked)) : '');
    setFormError('');
    setFormSuccess('');
  };

  const handlePartChange = (newPartId: string) => {
    setPartId(newPartId);
    const pt = sortedProjectParts.find((p) => p.id === newPartId);
    setAmount(pt ? String(getPartRemainingAmount(pt)) : '');
    setFormError('');
    setFormSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError('');
    setFormSuccess('');

    if (!customerId || !projectId || !partId || !selectedPart) {
      setFormError('Please select a customer, project, and an unpaid project part.');
      return;
    }
    if (isAlreadyPaid || remaining <= 0) {
      setFormError('Selected part is already paid and locked.');
      return;
    }
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError('Amount received must be greater than 0.');
      return;
    }
    if (numericAmount > remaining) {
      setFormError(`Amount cannot exceed the remaining balance of ${formatLKR(remaining)}.`);
      return;
    }
    if (!reference.trim()) {
      setFormError('Please enter a payment reference or receipt number.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onConfirmPayment({
        customerId,
        projectId,
        partId,
        amount: numericAmount,
        method,
        date,
        reference: reference.trim(),
      });

      const partName = selectedPart.name;
      setFormSuccess(
        `Payment of ${formatLKR(numericAmount)} confirmed for ${partName}.`
      );
      setReference('');
      const newRemaining = Math.max(0, remaining - numericAmount);
      setAmount(newRemaining > 0 ? String(newRemaining) : '');
      if (newRemaining === 0) {
        const nextUnpaid = sortedProjectParts.find(
          (pt) => pt.id !== partId && getPartRemainingAmount(pt) > 0
        );
        setPartId(nextUnpaid?.id ?? '');
        setAmount(nextUnpaid ? String(getPartRemainingAmount(nextUnpaid)) : '');
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to record payment. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredPayments = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return [...payments]
      .reverse()
      .filter((pay) => {
        const customer = customers.find((c) => c.id === pay.customerId);
        const project = projects.find((p) => p.id === pay.projectId);
        const part = parts.find((pt) => pt.id === pay.partId);

        const matchesCust =
          historyCustomerFilter === 'all' || pay.customerId === historyCustomerFilter;
        const matchesQuery =
          !q ||
          pay.id.toLowerCase().includes(q) ||
          pay.reference.toLowerCase().includes(q) ||
          (customer?.name.toLowerCase().includes(q) ?? false) ||
          (project?.name.toLowerCase().includes(q) ?? false) ||
          (part?.name.toLowerCase().includes(q) ?? false);

        return matchesCust && matchesQuery;
      });
  }, [payments, customers, projects, parts, historySearch, historyCustomerFilter]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          Payment Management
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Confirm received customer payments for unpaid project parts (including upfront payments) and review full payment history.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Record Payment Form */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Record New Payment
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All unpaid parts are unlocked for upfront payment; only paid parts are locked.
            </p>
          </div>

          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {formError}
            </div>
          )}

          {formSuccess && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{formSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="pay-page-customer" className="block text-xs font-medium text-slate-700 mb-1.5">
                Select Customer *
              </label>
              <select
                id="pay-page-customer"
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
              <label htmlFor="pay-page-project" className="block text-xs font-medium text-slate-700 mb-1.5">
                Select Project *
              </label>
              <select
                id="pay-page-project"
                value={projectId}
                onChange={(e) => handleProjectChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              >
                {customerProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pay-page-part" className="block text-xs font-medium text-slate-700 mb-1.5">
                Select Project Part *
              </label>
              <select
                id="pay-page-part"
                value={partId}
                onChange={(e) => handlePartChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              >
                <option value="">Choose an unpaid project part</option>
                {sortedProjectParts.map((pt) => {
                  const rem = getPartRemainingAmount(pt);
                  const isPaidLocked = isPartPaymentLocked(pt, sortedProjectParts) || rem <= 0;
                  const label = isPaidLocked
                    ? 'Paid (Locked)'
                    : `Remaining ${formatLKR(rem)}`;
                  return (
                    <option key={pt.id} value={pt.id} disabled={isPaidLocked}>
                      Part {pt.order}: {pt.name} — {label}
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedPart && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-600">Agreed Cost:</span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatLKR(selectedPart.agreedCost)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Already Paid:</span>
                  <span className="font-mono font-medium text-emerald-700 tabular-nums">
                    {formatLKR(selectedPart.paidAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1">
                  <span className="font-medium text-slate-700">Remaining:</span>
                  <span className="font-mono font-semibold text-[#0F2942] tabular-nums">
                    {formatLKR(remaining)}
                  </span>
                </div>
                {isAlreadyPaid && (
                  <p className="flex items-center gap-1 text-emerald-700 pt-1">
                    <Lock className="h-3.5 w-3.5" />
                    <span>This part is already paid and locked.</span>
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="pay-page-amount" className="text-xs font-medium text-slate-700">
                    Amount Received (LKR) *
                  </label>
                  {remaining > 0 && !isAlreadyPaid && (
                    <button
                      type="button"
                      onClick={() => setAmount(String(remaining))}
                      className="text-[11px] font-medium text-[#0F2942] hover:underline"
                    >
                      Fill full
                    </button>
                  )}
                </div>
                <input
                  id="pay-page-amount"
                  type="number"
                  min={1}
                  max={remaining || undefined}
                  disabled={!selectedPart || isAlreadyPaid || remaining <= 0 || isSubmitting}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 disabled:bg-slate-100 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div>
                <label htmlFor="pay-page-method" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Payment Method *
                </label>
                <select
                  id="pay-page-method"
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
                <label htmlFor="pay-page-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Payment Date *
                </label>
                <input
                  id="pay-page-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div>
                <label htmlFor="pay-page-ref" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Payment Reference *
                </label>
                <input
                  id="pay-page-ref"
                  type="text"
                  required
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Receipt / Bank slip / Cheque #"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!selectedPart || isAlreadyPaid || remaining <= 0 || isSubmitting}
              className="w-full rounded-lg bg-[#0F2942] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#173A5E] transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Confirm Payment'}
            </button>
          </form>
        </section>

        {/* Payment History Table */}
        <section className="xl:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Payment History ({filteredPayments.length})
              </h2>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search ID, customer, project, or reference..."
                  aria-label="Search payment history"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <select
                value={historyCustomerFilter}
                onChange={(e) => setHistoryCustomerFilter(e.target.value)}
                aria-label="Filter payments by customer"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              >
                <option value="all">All Customers</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Payment ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Project / Part</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                      No payment records match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((pay) => {
                    const customer = customers.find((c) => c.id === pay.customerId);
                    const project = projects.find((p) => p.id === pay.projectId);
                    const part = parts.find((pt) => pt.id === pay.partId);
                    return (
                      <tr key={pay.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          <div>{pay.id}</div>
                          <div className="text-[11px] text-slate-400">{pay.method}</div>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                          {customer?.name ?? '-'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800">{project?.name ?? '-'}</div>
                          <div className="text-xs text-slate-500">
                            {part?.name ?? '-'} · <span className="font-mono">{pay.reference}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatLKR(pay.amount)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {formatDate(pay.date)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            <span>Paid</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}