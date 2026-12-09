import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Hammer,
  Image as ImageIcon,
  MapPin,
  PauseCircle,
  X,
} from 'lucide-react';
import {
  ConstructionStatus,
  Customer,
  PartPhoto,
  PaymentStatus,
  Project,
  ProjectPart,
} from '../../types/wwec';
import {
  formatDate,
  formatLKR,
  getPartPaymentStatus,
  getPartRemainingAmount,
  getProjectSummary,
  getSortedParts,
} from '../../utils/projectHelpers';
import {
  ConstructionStatusBadge,
  PaymentStatusBadge,
  ProjectStatusBadge,
} from '../StatusIndicator';

interface CustomerProjectDetailsProps {
  project: Project;
  customer?: Customer | undefined;
  allParts: ProjectPart[];
  onBack: () => void;
}

export function CustomerProjectDetails({
  project,
  customer,
  allParts,
  onBack,
}: CustomerProjectDetailsProps) {
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    photo: PartPhoto;
    partName: string;
  } | null>(null);

  const sortedParts = useMemo(
    () =>
      getSortedParts(allParts.filter((pt) => pt.projectId === project.id)),
    [allParts, project.id]
  );

  const summary = useMemo(
    () => getProjectSummary(project, allParts),
    [project, allParts]
  );

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
          aria-label="Back to my projects"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              {project.name}
            </h1>
            <ProjectStatusBadge status={summary.overallStatus} />
          </div>
          <p className="text-xs text-slate-500 mt-0.5 font-mono">
            {project.id}
          </p>
        </div>
      </div>

      {/* Project Overview Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Project Overview
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {project.description || 'No description provided.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="h-4 w-4 text-slate-400 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-slate-500">Site Location</p>
                  <p className="font-medium text-slate-900">
                    {project.location}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar
                  className="h-4 w-4 text-slate-400 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-slate-500">Start Date</p>
                  <p className="font-medium text-slate-900 tabular-nums">
                    {formatDate(project.startDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar
                  className="h-4 w-4 text-slate-400 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-slate-500">Expected Completion</p>
                  <p className="font-medium text-slate-900 tabular-nums">
                    {formatDate(project.expectedCompletionDate)}
                  </p>
                </div>
              </div>

              {customer && (
                <div className="flex items-start gap-2.5">
                  <div>
                    <p className="text-xs text-slate-500">Account Holder</p>
                    <p className="font-medium text-slate-900">
                      {customer.name}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Financial & Progress Summary */}
          <div className="lg:col-span-5 rounded-lg bg-slate-50 p-5 space-y-4 border border-slate-200/80">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Financial & Progress Summary
            </h3>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Total Agreed Cost</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {formatLKR(summary.totalCost)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Total Paid</span>
                <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                  {formatLKR(summary.totalPaid)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                <span className="font-medium text-slate-700">
                  Remaining Balance
                </span>
                <span className="font-mono font-semibold text-amber-700 tabular-nums">
                  {formatLKR(summary.totalPending)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">Construction Progress</span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {summary.constructionPercent}% ({summary.completedParts}/
                    {summary.totalParts} parts)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${summary.constructionPercent}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">Payment Progress</span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {summary.paymentPercent}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0F2942] transition-all"
                    style={{ width: `${summary.paymentPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Notice Banner */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-xs text-slate-600 flex items-start gap-2.5">
        <Clock
          className="h-4 w-4 text-slate-500 mt-0.5 shrink-0"
          aria-hidden="true"
        />
        <span>
          Once a stage is finished, the next stage requires payment before
          work begins and is highlighted in red if not paid yet. Payment
          confirmations are recorded by authorized WWEC staff upon receiving
          funds.
        </span>
      </div>

      {/* Project Parts List */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Project Parts & Status ({sortedParts.length})
          </h2>
          {sortedParts.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
              <span className="text-emerald-700">
                {
                  sortedParts.filter(
                    (p) => getPartPaymentStatus(p) === PaymentStatus.Paid
                  ).length
                }{' '}
                Paid
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-amber-800">
                {
                  sortedParts.filter(
                    (p) => getPartPaymentStatus(p) === PaymentStatus.Pending
                  ).length
                }{' '}
                Pending
              </span>
            </div>
          )}
        </div>

        {sortedParts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No project parts have been configured for this project yet.
          </div>
        ) : (
          <div className="space-y-4">
            {sortedParts.map((part, idx) => {
              const paymentStatus = getPartPaymentStatus(part);
              const remaining = getPartRemainingAmount(part);
              const isPaid = paymentStatus === PaymentStatus.Paid;
              const isUnpaid = !isPaid && remaining > 0;

              const previousPart = idx > 0 ? sortedParts[idx - 1] : null;
              const previousPartFinished =
                previousPart?.constructionStatus ===
                ConstructionStatus.Completed;

              // Red ONLY when previous stage is finished (Completed) and this stage is not paid yet
              const needsPaymentToStart = previousPartFinished && isUnpaid;
              const photos = part.photos ?? [];

              return (
                <div
                  key={part.id}
                  className={`rounded-xl border p-5 sm:p-6 transition-colors ${
                    needsPaymentToStart
                      ? 'border-red-300 bg-red-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-2.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex h-7 items-center rounded-md bg-[#0F2942] px-2.5 font-mono text-xs font-semibold text-white tabular-nums">
                          {part.order}.
                        </span>
                        <h3 className="font-display text-lg font-semibold text-slate-900">
                          {part.name}
                        </h3>
                        <span className="font-mono text-sm font-semibold text-slate-700 tabular-nums">
                          — {formatLKR(part.agreedCost)}
                        </span>
                      </div>

                      <p className="text-sm text-slate-600">
                        {part.description || 'No stage description provided.'}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-slate-500">
                            Payment:
                          </span>
                          {needsPaymentToStart ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-100/80 px-2 py-0.5 text-xs font-semibold text-red-700">
                              <AlertCircle
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              <span>Not Paid (Pay to Start)</span>
                            </span>
                          ) : (
                            <PaymentStatusBadge
                              status={paymentStatus}
                              locked={false}
                            />
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-slate-500">
                            Construction:
                          </span>
                          {part.constructionStatus ===
                          ConstructionStatus.InProgress ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                              <Hammer className="h-3 w-3" aria-hidden="true" />
                              <span>In Progress</span>
                            </span>
                          ) : part.constructionStatus ===
                            ConstructionStatus.Completed ? (
                            <ConstructionStatusBadge
                              status={part.constructionStatus}
                            />
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                              <PauseCircle
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              <span>Not Started</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Side Payment Status */}
                    <div className="lg:text-right shrink-0 space-y-1">
                      {isPaid ? (
                        <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                          <CheckCircle2
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                          <span>
                            Fully Paid ({formatLKR(part.agreedCost)})
                          </span>
                        </div>
                      ) : needsPaymentToStart ? (
                        <>
                          <div className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">
                            <AlertCircle
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Please pay to start this part</span>
                          </div>
                          <p className="text-xs font-mono font-semibold text-red-700 tabular-nums">
                            Remaining: {formatLKR(remaining)}
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Pending Payment</span>
                          </div>
                          <p className="text-xs text-slate-500 tabular-nums">
                            Remaining: {formatLKR(remaining)}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Stage Progress Photos Gallery */}
                  {photos.length > 0 && (
                    <div className="mt-4 border-t border-slate-200/80 pt-4 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <ImageIcon
                          className="h-3.5 w-3.5 text-slate-500"
                          aria-hidden="true"
                        />
                        <span>Stage Progress Photos ({photos.length})</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                        {photos.map((photo) => (
                          <button
                            key={photo.id || photo.url}
                            type="button"
                            onClick={() =>
                              setLightboxPhoto({ photo, partName: part.name })
                            }
                            className="group rounded-lg border border-slate-200 bg-white overflow-hidden text-left hover:border-[#0F2942] transition-colors"
                          >
                            <div className="aspect-square w-full overflow-hidden bg-slate-100">
                              <img
                                src={photo.url}
                                alt={photo.caption || photo.name || part.name}
                                loading="lazy"
                                className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                            </div>
                            {photo.caption && (
                              <p className="px-2 py-1 text-[11px] text-slate-600 truncate border-t border-slate-100">
                                {photo.caption}
                              </p>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-xl bg-white p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {lightboxPhoto.partName}
                </p>
                {lightboxPhoto.photo.caption && (
                  <p className="text-xs text-slate-600">
                    {lightboxPhoto.photo.caption}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close photo preview"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-hidden rounded-lg bg-slate-100 flex items-center justify-center">
              <img
                src={lightboxPhoto.photo.url}
                alt={lightboxPhoto.photo.caption || lightboxPhoto.partName}
                className="max-h-[72vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}