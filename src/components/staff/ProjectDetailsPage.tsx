import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Calendar,
  CheckCircle2,
  CreditCard,
  Hammer,
  ImagePlus,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  User,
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
  getUnlockBlockerName,
  isPartPaymentLocked,
} from '../../utils/projectHelpers';
import {
  ConstructionStatusBadge,
  PaymentStatusBadge,
  ProjectStatusBadge,
} from '../StatusIndicator';

interface ProjectDetailsPageProps {
  project: Project;
  customer: Customer | undefined;
  allParts: ProjectPart[];
  onBack: () => void;
  onViewCustomer: (customerId: string) => void;
  onEditProject: (project: Project) => void;
  onAddPart: () => void;
  onEditPart: (part: ProjectPart) => void;
  onDeletePart: (partId: string) => void;
  onReorderPart: (partId: string, direction: 'up' | 'down') => void;
  onRecordPayment: (partId: string) => void;
  onUpdateConstructionStatus: (
    partId: string,
    status: ConstructionStatus
  ) => void;
  onUploadPartPhotos: (
    partId: string,
    files: File[],
    caption: string
  ) => Promise<void> | void;
  onDeletePartPhoto: (
    partId: string,
    photoId: string
  ) => Promise<void> | void;
}

export function ProjectDetailsPage({
  project,
  customer,
  allParts,
  onBack,
  onViewCustomer,
  onEditProject,
  onAddPart,
  onEditPart,
  onDeletePart,
  onReorderPart,
  onRecordPayment,
  onUpdateConstructionStatus,
  onUploadPartPhotos,
  onDeletePartPhoto,
}: ProjectDetailsPageProps) {
  const sortedParts = getSortedParts(
    allParts.filter((pt) => pt.projectId === project.id)
  );
  const summary = getProjectSummary(project, allParts);

  const [uploadingPartId, setUploadingPartId] = useState<string | null>(null);
  const [captionByPartId, setCaptionByPartId] = useState<Record<string, string>>(
    {}
  );
  const [removingPhotoKey, setRemovingPhotoKey] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    photo: PartPhoto;
    partName: string;
  } | null>(null);

  const handlePhotoSelection = async (
    partId: string,
    fileList: FileList | null
  ) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setUploadingPartId(partId);
    try {
      await onUploadPartPhotos(partId, files, captionByPartId[partId] || '');
      setCaptionByPartId((prev) => ({ ...prev, [partId]: '' }));
    } finally {
      setUploadingPartId(null);
    }
  };

  const handlePhotoDelete = async (partId: string, photoId: string) => {
    const key = `${partId}:${photoId}`;
    setRemovingPhotoKey(key);
    try {
      await onDeletePartPhoto(partId, photoId);
    } finally {
      setRemovingPhotoKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
            aria-label="Back to projects"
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
            <p className="text-xs text-slate-500 mt-0.5 font-mono">{project.id}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onEditProject(project)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Pencil className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <span>Edit Project</span>
          </button>

          <button
            type="button"
            onClick={onAddPart}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>+ Add Project Parts</span>
          </button>
        </div>
      </div>

      {/* Project Information Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Project Information
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {project.description || 'No additional description provided.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-sm">
              <div className="flex items-start gap-2.5">
                <User className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-500">Customer</p>
                  {customer ? (
                    <button
                      type="button"
                      onClick={() => onViewCustomer(customer.id)}
                      className="font-semibold text-[#0F2942] hover:underline text-left"
                    >
                      {customer.name}
                    </button>
                  ) : (
                    <p className="text-slate-900">-</p>
                  )}
                  {customer && (
                    <p className="text-xs text-slate-500 font-mono">
                      {customer.contactNumber}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-500">Site Location</p>
                  <p className="font-medium text-slate-900">{project.location}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-500">Start Date</p>
                  <p className="font-medium text-slate-900 tabular-nums">
                    {formatDate(project.startDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-500">Expected Completion</p>
                  <p className="font-medium text-slate-900 tabular-nums">
                    {formatDate(project.expectedCompletionDate)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Financial & Progress Summary */}
          <div className="lg:col-span-5 rounded-lg bg-slate-50 p-5 space-y-4 border border-slate-200/80">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Project Cost & Completion Summary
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
                <span className="font-medium text-slate-700">Remaining Balance</span>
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
                    {summary.constructionPercent}% ({summary.completedParts}/{summary.totalParts} parts)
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

      {/* Project Parts Section */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Project Parts ({sortedParts.length})
            </h2>
            <p className="text-xs text-slate-600">
              Sequential rule: Part payment unlocks automatically once the previous part is marked as Completed.
            </p>
          </div>
          {sortedParts.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
              <span className="text-emerald-700">
                {sortedParts.filter((p) => getPartPaymentStatus(p) === PaymentStatus.Paid).length} Paid
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-amber-800">
                {sortedParts.filter((p) => !isPartPaymentLocked(p, sortedParts) && getPartPaymentStatus(p) === PaymentStatus.Pending).length} Pending
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-slate-600">
                {sortedParts.filter((p) => isPartPaymentLocked(p, sortedParts)).length} Locked
              </span>
            </div>
          )}
        </div>

        {sortedParts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              No parts have been added to this project yet.
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Divide the project into agreed stages (such as Foundation, Structure, and Finishing) to begin collecting stage payments and tracking progress.
            </p>
            <button
              type="button"
              onClick={onAddPart}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#173A5E]"
            >
              <Plus className="h-4 w-4" />
              <span>Add First Project Part</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedParts.map((part, idx) => {
              const paymentStatus = getPartPaymentStatus(part);
              const remaining = getPartRemainingAmount(part);
              const locked = isPartPaymentLocked(part, sortedParts);
              const blockerName = getUnlockBlockerName(part, sortedParts);
              const isCompleted =
                part.constructionStatus === ConstructionStatus.Completed;
              const photos = part.photos ?? [];
              const isUploading = uploadingPartId === part.id;
              const inputId = `part-photo-upload-${part.id}`;

              return (
                <div
                  key={part.id}
                  className={`rounded-xl border bg-white p-5 sm:p-6 transition-colors ${
                    locked ? 'border-slate-200 bg-slate-50/50' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    {/* Part Info */}
                    <div className="space-y-3 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex h-7 items-center rounded-md bg-[#0F2942] px-2.5 font-mono text-xs font-semibold text-white tabular-nums">
                          Part {idx + 1}
                        </span>
                        <h3 className="font-display text-lg font-semibold text-slate-900">
                          {part.name}
                        </h3>
                      </div>

                      <p className="text-sm text-slate-600">
                        {part.description || 'No description added for this part.'}
                      </p>

                      {/* Dual Status Row */}
                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-slate-500">
                            Payment:
                          </span>
                          <PaymentStatusBadge status={paymentStatus} locked={locked} />
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-slate-500">
                            Construction:
                          </span>
                          <ConstructionStatusBadge status={part.constructionStatus} />
                        </div>
                      </div>

                      {locked && blockerName && (
                        <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 pt-1">
                          <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                          <span>
                            Payment locked until <strong className="font-medium text-slate-800">{blockerName}</strong> is marked as Completed.
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Financial Numbers */}
                    <div className="grid grid-cols-3 gap-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:min-w-[330px] shrink-0">
                      <div>
                        <p className="text-slate-500">Agreed Cost</p>
                        <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {formatLKR(part.agreedCost)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Paid Amount</p>
                        <p className="mt-1 font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                          {formatLKR(part.paidAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Remaining</p>
                        <p className="mt-1 font-mono text-sm font-semibold text-amber-700 tabular-nums">
                          {formatLKR(remaining)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Customer Progress Photos (Google Drive) */}
                  <div className="mt-4 rounded-lg border border-slate-200/90 bg-slate-50/70 p-4 space-y-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold text-slate-800">
                          Customer Progress Photos ({photos.length})
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Uploaded photos are saved to Google Drive and visible to the customer for this part.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={captionByPartId[part.id] || ''}
                          onChange={(e) =>
                            setCaptionByPartId((prev) => ({
                              ...prev,
                              [part.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional photo caption..."
                          disabled={isUploading}
                          className="h-8 w-44 sm:w-52 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none"
                        />

                        <label
                          htmlFor={inputId}
                          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F2942] px-3 text-xs font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap ${
                            isUploading ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {isUploading ? 'Uploading...' : 'Upload Photos'}
                          </span>
                        </label>
                        <input
                          id={inputId}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          multiple
                          disabled={isUploading}
                          onChange={(e) => {
                            void handlePhotoSelection(part.id, e.target.files);
                            e.target.value = '';
                          }}
                          className="sr-only"
                        />
                      </div>
                    </div>

                    {photos.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-1">
                        {photos.map((photo) => {
                          const isRemoving =
                            removingPhotoKey === `${part.id}:${photo.id}`;
                          return (
                            <div
                              key={photo.id || photo.url}
                              className="group relative rounded-lg border border-slate-200 bg-white overflow-hidden"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxPhoto({
                                    photo,
                                    partName: part.name,
                                  })
                                }
                                className="block w-full aspect-square overflow-hidden bg-slate-100 text-left"
                              >
                                <img
                                  src={photo.url}
                                  alt={photo.caption || photo.name || part.name}
                                  loading="lazy"
                                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                                />
                              </button>

                              {photo.caption && (
                                <p className="px-2 py-1 text-[11px] text-slate-600 truncate border-t border-slate-100">
                                  {photo.caption}
                                </p>
                              )}

                              <button
                                type="button"
                                disabled={isRemoving}
                                onClick={() =>
                                  void handlePhotoDelete(part.id, photo.id)
                                }
                                aria-label="Remove photo"
                                title="Remove photo"
                                className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-900/75 text-white hover:bg-red-600 disabled:opacity-50 transition-colors"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        No photos uploaded for this part yet.
                      </p>
                    )}
                  </div>

                  {/* Staff Actions Footer */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    {/* Left: Order & Edit Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditPart(part)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit Part</span>
                      </button>

                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onReorderPart(part.id, 'up')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                        title="Move part earlier"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sr-only">Move up</span>
                      </button>

                      <button
                        type="button"
                        disabled={idx === sortedParts.length - 1}
                        onClick={() => onReorderPart(part.id, 'down')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                        title="Move part later"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sr-only">Move down</span>
                      </button>

                      {part.paidAmount === 0 && (
                        <button
                          type="button"
                          onClick={() => onDeletePart(part.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete unpaid part"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    {/* Right: Payment & Construction Workflow Actions */}
                    <div className="flex flex-wrap items-center gap-3">
                      {!locked && remaining > 0 && (
                        <button
                          type="button"
                          onClick={() => onRecordPayment(part.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap"
                        >
                          <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Record Payment</span>
                        </button>
                      )}

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-slate-500 mr-1">
                          Update Construction:
                        </span>
                        <div
                          role="group"
                          aria-label={`Construction status for ${part.name}`}
                          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateConstructionStatus(
                                part.id,
                                ConstructionStatus.NotStarted
                              )
                            }
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                              part.constructionStatus ===
                              ConstructionStatus.NotStarted
                                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Not Started
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onUpdateConstructionStatus(
                                part.id,
                                ConstructionStatus.InProgress
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                              part.constructionStatus ===
                              ConstructionStatus.InProgress
                                ? 'bg-amber-100 text-amber-900 shadow-sm border border-amber-200'
                                : 'text-slate-600 hover:text-amber-800'
                            }`}
                          >
                            <Hammer className="h-3 w-3" aria-hidden="true" />
                            <span>In Progress</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onUpdateConstructionStatus(
                                part.id,
                                ConstructionStatus.Completed
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                              isCompleted
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-emerald-700'
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            <span>Completed</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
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