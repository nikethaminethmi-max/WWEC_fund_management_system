import { CheckCircle2, Clock, Hammer, Lock, PauseCircle } from 'lucide-react';
import { ConstructionStatus, PaymentStatus } from '../types/wwec';
import { OverallProjectStatus } from '../utils/projectHelpers';

interface PaymentBadgeProps {
  status: PaymentStatus;
  locked?: boolean;
}

export function PaymentStatusBadge({ status, locked = false }: PaymentBadgeProps) {
  if (locked) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
        <Lock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
        <span>Locked</span>
      </span>
    );
  }

  if (status === PaymentStatus.Paid) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>Paid</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 whitespace-nowrap shrink-0">
      <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
      <span>Pending</span>
    </span>
  );
}

interface ConstructionBadgeProps {
  status: ConstructionStatus;
}

export function ConstructionStatusBadge({ status }: ConstructionBadgeProps) {
  if (status === ConstructionStatus.Completed) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>Completed</span>
      </span>
    );
  }

  if (status === ConstructionStatus.InProgress) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 whitespace-nowrap shrink-0">
        <Hammer className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
        <span>In Progress</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
      <PauseCircle className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
      <span>Not Started</span>
    </span>
  );
}

interface ProjectStatusBadgeProps {
  status: OverallProjectStatus;
}

export function ProjectStatusBadge({ status }: ProjectStatusBadgeProps) {
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>Completed</span>
      </span>
    );
  }

  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 whitespace-nowrap shrink-0">
        <Hammer className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
        <span>In Progress</span>
      </span>
    );
  }

  if (status === 'Awaiting Payment') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 whitespace-nowrap shrink-0">
        <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
        <span>Awaiting Payment</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
      <PauseCircle className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
      <span>Planning</span>
    </span>
  );
}
