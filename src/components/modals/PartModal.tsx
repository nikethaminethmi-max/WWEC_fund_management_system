import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ConstructionStatus,
  PaymentStatus,
  ProjectPart,
} from '../../types/wwec';
import { formatLKR } from '../../utils/projectHelpers';

export interface PartFormPayload {
  name: string;
  description: string;
  agreedCost: number;
  order: number;
  paymentStatus?: PaymentStatus;
  constructionStatus?: ConstructionStatus;
}

interface DraftPartRow {
  localId: string;
  order: string;
  name: string;
  agreedCost: string;
  description: string;
  paymentStatus: PaymentStatus;
  constructionStatus: ConstructionStatus;
}

type SubmitPhase = 'idle' | 'saving' | 'saved';

interface PartModalProps {
  isOpen: boolean;
  projectName: string;
  defaultOrder: number;
  previousPartCompleted?: boolean;
  editingPart?: ProjectPart | null;
  onClose: () => void;
  onSubmitSingle: (
    payload: PartFormPayload,
    editingPartId?: string
  ) => Promise<void> | void;
  onSubmitMultiple?: (
    payloads: PartFormPayload[]
  ) => Promise<void> | void;
}

function createEmptyRow(orderNum: number): DraftPartRow {
  return {
    localId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    order: String(orderNum),
    name: '',
    agreedCost: '',
    description: '',
    paymentStatus: PaymentStatus.Pending,
    constructionStatus: ConstructionStatus.NotStarted,
  };
}

export function PartModal({
  isOpen,
  projectName,
  defaultOrder,
  previousPartCompleted = true,
  editingPart,
  onClose,
  onSubmitSingle,
  onSubmitMultiple,
}: PartModalProps) {
  // Single-part edit state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [agreedCost, setAgreedCost] = useState('');
  const [order, setOrder] = useState(String(defaultOrder));
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>(
    PaymentStatus.Pending
  );
  const [editConstructionStatus, setEditConstructionStatus] =
    useState<ConstructionStatus>(ConstructionStatus.NotStarted);

  // Multi-part add state
  const [draftRows, setDraftRows] = useState<DraftPartRow[]>([
    createEmptyRow(defaultOrder),
  ]);

  const [submitPhase, setSubmitPhase] = useState<SubmitPhase>('idle');
  const [error, setError] = useState('');
  const closeTimeoutRef = useRef<number | null>(null);

  const clearScheduledClose = () => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearScheduledClose();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    clearScheduledClose();
    setSubmitPhase('idle');
    setError('');

    if (editingPart) {
      setName(editingPart.name);
      setDescription(editingPart.description);
      setAgreedCost(String(editingPart.agreedCost));
      setOrder(String(editingPart.order));
      setEditPaymentStatus(
        editingPart.agreedCost > 0 &&
          editingPart.paidAmount >= editingPart.agreedCost
          ? PaymentStatus.Paid
          : PaymentStatus.Pending
      );
      setEditConstructionStatus(editingPart.constructionStatus);
    } else {
      setDraftRows([createEmptyRow(defaultOrder)]);
    }
  }, [isOpen, editingPart, defaultOrder]);

  // Compute effective status per draft row without locking (customers may pay multiple parts upfront)
  const rowStates = useMemo(() => {
    return draftRows.map((row) => ({
      effectivePayment: row.paymentStatus,
      effectiveConstruction: row.constructionStatus,
    }));
  }, [draftRows]);

  if (!isOpen) return null;

  const isBusy = submitPhase === 'saving' || submitPhase === 'saved';

  const completeSaveAndClose = () => {
    setSubmitPhase('saved');
    clearScheduledClose();
    closeTimeoutRef.current = window.setTimeout(() => {
      setSubmitPhase('idle');
      onClose();
    }, 900);
  };

  const handleCloseAttempt = () => {
    if (submitPhase === 'saving') return;
    clearScheduledClose();
    setSubmitPhase('idle');
    onClose();
  };

  // Edit single existing part
  if (editingPart) {
    const handleEditSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (isBusy) return;

      const numericCost = Number(agreedCost);
      const numericOrder = Number(order);

      if (!name.trim()) {
        setError('Part name is required.');
        return;
      }
      if (!Number.isFinite(numericCost) || numericCost <= 0) {
        setError('Agreed cost must be greater than LKR 0.');
        return;
      }
      if (numericCost < editingPart.paidAmount) {
        setError(
          `Agreed cost cannot be lower than the already paid amount (${formatLKR(editingPart.paidAmount)}).`
        );
        return;
      }
      if (!Number.isInteger(numericOrder) || numericOrder < 1) {
        setError('Part order must be 1 or greater.');
        return;
      }

      setError('');
      setSubmitPhase('saving');
      try {
        await onSubmitSingle(
          {
            name: name.trim(),
            description: description.trim(),
            agreedCost: numericCost,
            order: numericOrder,
            paymentStatus: editPaymentStatus,
            constructionStatus: editConstructionStatus,
          },
          editingPart.id
        );
        completeSaveAndClose();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to save part. Please try again.'
        );
        setSubmitPhase('idle');
      }
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="part-modal-title"
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2
                id="part-modal-title"
                className="font-display text-lg font-bold text-slate-900"
              >
                Edit Project Part
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{projectName}</p>
            </div>
            <button
              type="button"
              onClick={handleCloseAttempt}
              disabled={isBusy}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="part-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Part Name *
                </label>
                <input
                  id="part-name"
                  type="text"
                  required
                  disabled={isBusy}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Foundation, Structure, Finishing"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="part-order"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Order *
                </label>
                <input
                  id="part-order"
                  type="number"
                  min={1}
                  step={1}
                  required
                  disabled={isBusy}
                  value={order}
                  onChange={(e) => setOrder(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="part-cost"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Agreed Cost (LKR) *
              </label>
              <input
                id="part-cost"
                type="number"
                min={1}
                step={1}
                required
                disabled={isBusy}
                value={agreedCost}
                onChange={(e) => setAgreedCost(e.target.value)}
                placeholder="e.g. 500000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-part-payment"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Payment Status
                </label>
                <select
                  id="edit-part-payment"
                  disabled={isBusy}
                  value={editPaymentStatus}
                  onChange={(e) =>
                    setEditPaymentStatus(e.target.value as PaymentStatus)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                >
                  <option value={PaymentStatus.Pending}>Pending</option>
                  <option value={PaymentStatus.Paid}>Paid</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="edit-part-construction"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Construction Status
                </label>
                <select
                  id="edit-part-construction"
                  disabled={isBusy}
                  value={editConstructionStatus}
                  onChange={(e) =>
                    setEditConstructionStatus(
                      e.target.value as ConstructionStatus
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                >
                  <option value={ConstructionStatus.NotStarted}>
                    Not Started
                  </option>
                  <option value={ConstructionStatus.InProgress}>
                    In Progress
                  </option>
                  <option value={ConstructionStatus.Completed}>
                    Completed
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="part-desc"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Description
              </label>
              <textarea
                id="part-desc"
                rows={2}
                disabled={isBusy}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deliverables and work included in this construction stage"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleCloseAttempt}
                disabled={isBusy}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex min-w-[120px] items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-5 py-2 text-sm font-medium text-white hover:bg-[#173A5E] disabled:cursor-not-allowed disabled:opacity-80 transition-colors"
              >
                {submitPhase === 'saving' && (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                )}
                {submitPhase === 'saved' && (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Saved</span>
                  </>
                )}
                {submitPhase === 'idle' && <span>Save Part</span>}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Multi-part Add Mode (add one or all parts of a project together)
  const updateRow = (localId: string, patch: Partial<DraftPartRow>) => {
    setDraftRows((prev) =>
      prev.map((row) => (row.localId === localId ? { ...row, ...patch } : row))
    );
    setError('');
  };

  const handleAddRow = () => {
    const nextOrder = defaultOrder + draftRows.length;
    setDraftRows((prev) => [...prev, createEmptyRow(nextOrder)]);
  };

  const handleRemoveRow = (localId: string) => {
    if (draftRows.length <= 1) return;
    setDraftRows((prev) =>
      prev
        .filter((r) => r.localId !== localId)
        .map((r, idx) => ({ ...r, order: String(defaultOrder + idx) }))
    );
  };

  const totalBatchCost = draftRows.reduce((sum, r) => {
    const val = Number(r.agreedCost);
    return sum + (Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);

  const paidCount = rowStates.filter(
    (s) => s.effectivePayment === PaymentStatus.Paid
  ).length;
  const pendingCount = rowStates.filter(
    (s) => s.effectivePayment === PaymentStatus.Pending
  ).length;

  const handleMultiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;

    const payloads: PartFormPayload[] = [];

    for (let i = 0; i < draftRows.length; i++) {
      const row = draftRows[i];
      const state = rowStates[i];
      const numericCost = Number(row.agreedCost);
      const numericOrder = Number(row.order);

      if (!row.name.trim()) {
        setError(`Part ${i + 1}: Please enter a part name.`);
        return;
      }
      if (!Number.isFinite(numericCost) || numericCost <= 0) {
        setError(
          `Part ${i + 1} (${row.name.trim()}): Agreed cost must be greater than LKR 0.`
        );
        return;
      }
      if (!Number.isInteger(numericOrder) || numericOrder < 1) {
        setError(`Part ${i + 1}: Order must be 1 or greater.`);
        return;
      }

      payloads.push({
        name: row.name.trim(),
        description: row.description.trim(),
        agreedCost: numericCost,
        order: numericOrder,
        paymentStatus: state.effectivePayment,
        constructionStatus: state.effectiveConstruction,
      });
    }

    setError('');
    setSubmitPhase('saving');
    try {
      if (onSubmitMultiple) {
        await onSubmitMultiple(payloads);
      } else if (payloads[0]) {
        await onSubmitSingle(payloads[0]);
      }
      completeSaveAndClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save part. Please try again.'
      );
      setSubmitPhase('idle');
    }
  };

  const idleAddLabel =
    draftRows.length === 1
      ? 'Add Part'
      : `Save All ${draftRows.length} Parts`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="part-modal-title"
        className="w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 shrink-0">
          <div>
            <h2
              id="part-modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              Add Project Parts
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {projectName} — Add all project stages in order and review payment / construction status.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseAttempt}
            disabled={isBusy}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleMultiSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-5"
        >
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {draftRows.map((row, idx) => {
              const state = rowStates[idx];
              return (
                <div
                  key={row.localId}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-4"
                >
                  {/* Row Header with live status */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex h-6 items-center rounded-md bg-[#0F2942] px-2 font-mono text-xs font-semibold text-white tabular-nums">
                        Part {idx + 1}
                      </span>

                      {state.effectivePayment === PaymentStatus.Paid ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>Paid</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span>Pending</span>
                        </span>
                      )}
                    </div>

                    {draftRows.length > 1 && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRemoveRow(row.localId)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  {/* Inputs Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`part-order-${idx}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Order *
                      </label>
                      <input
                        id={`part-order-${idx}`}
                        type="number"
                        min={1}
                        step={1}
                        required
                        disabled={isBusy}
                        value={row.order}
                        onChange={(e) =>
                          updateRow(row.localId, { order: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <label
                        htmlFor={`part-name-${idx}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Part Name *
                      </label>
                      <input
                        id={`part-name-${idx}`}
                        type="text"
                        required
                        disabled={isBusy}
                        value={row.name}
                        onChange={(e) =>
                          updateRow(row.localId, { name: e.target.value })
                        }
                        placeholder="e.g. Foundation, Structure, Finishing"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor={idx === 0 ? 'part-cost' : `part-cost-${idx}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Agreed Cost (LKR) *
                      </label>
                      <input
                        id={idx === 0 ? 'part-cost' : `part-cost-${idx}`}
                        type="number"
                        min={1}
                        step={1}
                        required
                        disabled={isBusy}
                        value={row.agreedCost}
                        onChange={(e) =>
                          updateRow(row.localId, { agreedCost: e.target.value })
                        }
                        placeholder="e.g. 500000"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <label
                        htmlFor={`part-desc-${idx}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Description
                      </label>
                      <input
                        id={`part-desc-${idx}`}
                        type="text"
                        disabled={isBusy}
                        value={row.description}
                        onChange={(e) =>
                          updateRow(row.localId, { description: e.target.value })
                        }
                        placeholder="Deliverables included in this stage"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`part-pay-status-${idx}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Payment Status
                      </label>
                      <select
                        id={`part-pay-status-${idx}`}
                        disabled={isBusy}
                        value={state.effectivePayment}
                        onChange={(e) => {
                          const nextPay = e.target.value as PaymentStatus;
                          updateRow(row.localId, {
                            paymentStatus: nextPay,
                          });
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                      >
                        <option value={PaymentStatus.Pending}>Pending</option>
                        <option value={PaymentStatus.Paid}>Paid</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`part-con-status-${idx}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Construction Status
                      </label>
                      <select
                        id={`part-con-status-${idx}`}
                        disabled={isBusy}
                        value={state.effectiveConstruction}
                        onChange={(e) =>
                          updateRow(row.localId, {
                            constructionStatus: e.target.value as ConstructionStatus,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 disabled:bg-slate-50 disabled:opacity-70 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                      >
                        <option value={ConstructionStatus.NotStarted}>
                          Not Started
                        </option>
                        <option value={ConstructionStatus.InProgress}>
                          In Progress
                        </option>
                        <option value={ConstructionStatus.Completed}>
                          Completed
                        </option>
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleAddRow}
            className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[#0F2942]/40 bg-slate-50 px-4 py-2.5 text-sm font-medium text-[#0F2942] hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 transition-colors w-full justify-center"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>+ Add Another Part</span>
          </button>

          {/* Summary Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-slate-700">
              <span className="font-medium">
                {draftRows.length} {draftRows.length === 1 ? 'Part' : 'Parts'}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-emerald-700 font-medium">{paidCount} Paid</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-amber-800 font-medium">{pendingCount} Pending</span>
            </div>
            <div className="font-mono text-sm font-bold text-[#0F2942] tabular-nums">
              Total: {formatLKR(totalBatchCost)}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={handleCloseAttempt}
              disabled={isBusy}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex min-w-[130px] items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-5 py-2 text-sm font-medium text-white hover:bg-[#173A5E] disabled:cursor-not-allowed disabled:opacity-80 transition-colors"
            >
              {submitPhase === 'saving' && (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              )}
              {submitPhase === 'saved' && (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Saved</span>
                </>
              )}
              {submitPhase === 'idle' && <span>{idleAddLabel}</span>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}