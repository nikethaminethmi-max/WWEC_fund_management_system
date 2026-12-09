import {
  ConstructionStatus,
  PaymentStatus,
  Project,
  ProjectPart,
} from '../types/wwec';

export function formatLKR(amount: number): string {
  return `LKR ${amount.toLocaleString('en-US')}`;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getSortedParts(parts: ProjectPart[]): ProjectPart[] {
  return [...parts].sort((a, b) => a.order - b.order);
}

export function getPartPaymentStatus(part: ProjectPart): PaymentStatus {
  if (part.agreedCost > 0 && part.paidAmount >= part.agreedCost) {
    return PaymentStatus.Paid;
  }
  return PaymentStatus.Pending;
}

export function getPartRemainingAmount(part: ProjectPart): number {
  return Math.max(0, part.agreedCost - part.paidAmount);
}

/**
 * Upfront payment rule:
 * All parts with a remaining balance are unlocked so clients can pay multiple/all parts upfront.
 * Only parts that are already paid (remaining <= 0 or Paid) are locked for new payments.
 */
export function isPartPaymentLocked(
  part: ProjectPart,
  _sortedProjectParts?: ProjectPart[]
): boolean {
  return (
    getPartPaymentStatus(part) === PaymentStatus.Paid ||
    getPartRemainingAmount(part) <= 0
  );
}

export function getUnlockBlockerName(
  _part: ProjectPart,
  _sortedProjectParts?: ProjectPart[]
): string | null {
  return null;
}

export type OverallProjectStatus =
  | 'Completed'
  | 'In Progress'
  | 'Awaiting Payment'
  | 'Planning';

export interface ProjectSummary {
  totalCost: number;
  totalPaid: number;
  totalPending: number;
  totalParts: number;
  completedParts: number;
  inProgressParts: number;
  constructionPercent: number;
  paymentPercent: number;
  overallStatus: OverallProjectStatus;
  unlockedUnpaidPart: ProjectPart | null;
  paidReadyToStartPart: ProjectPart | null;
  attentionMessage: string | null;
}

export function getProjectSummary(
  project: Project,
  allParts: ProjectPart[]
): ProjectSummary {
  const sortedParts = getSortedParts(
    allParts.filter((p) => p.projectId === project.id)
  );
  const totalParts = sortedParts.length;
  const totalCost = sortedParts.reduce((sum, p) => sum + p.agreedCost, 0);
  const totalPaid = sortedParts.reduce((sum, p) => sum + p.paidAmount, 0);
  const totalPending = Math.max(0, totalCost - totalPaid);

  const completedParts = sortedParts.filter(
    (p) => p.constructionStatus === ConstructionStatus.Completed
  ).length;
  const inProgressParts = sortedParts.filter(
    (p) => p.constructionStatus === ConstructionStatus.InProgress
  ).length;

  const constructionPercent =
    totalParts === 0 ? 0 : Math.round((completedParts / totalParts) * 100);
  const paymentPercent =
    totalCost === 0 ? 0 : Math.round((totalPaid / totalCost) * 100);

  const unlockedUnpaidPart =
    sortedParts.find(
      (part) =>
        !isPartPaymentLocked(part, sortedParts) &&
        getPartPaymentStatus(part) === PaymentStatus.Pending
    ) || null;

  const paidReadyToStartPart =
    sortedParts.find(
      (part) =>
        getPartPaymentStatus(part) === PaymentStatus.Paid &&
        part.constructionStatus === ConstructionStatus.NotStarted
    ) || null;

  let overallStatus: OverallProjectStatus = 'Planning';
  if (totalParts > 0 && completedParts === totalParts) {
    overallStatus = 'Completed';
  } else if (inProgressParts > 0) {
    overallStatus = 'In Progress';
  } else if (unlockedUnpaidPart) {
    overallStatus = 'Awaiting Payment';
  } else if (completedParts > 0 || totalPaid > 0) {
    overallStatus = 'In Progress';
  }

  let attentionMessage: string | null = null;
  if (totalParts === 0) {
    attentionMessage = 'No project parts added yet';
  } else if (paidReadyToStartPart) {
    attentionMessage = `${paidReadyToStartPart.name} is paid and ready to start construction`;
  } else if (unlockedUnpaidPart) {
    const remaining = getPartRemainingAmount(unlockedUnpaidPart);
    attentionMessage = `${unlockedUnpaidPart.name} unlocked — awaiting ${formatLKR(remaining)}`;
  }

  return {
    totalCost,
    totalPaid,
    totalPending,
    totalParts,
    completedParts,
    inProgressParts,
    constructionPercent,
    paymentPercent,
    overallStatus,
    unlockedUnpaidPart,
    paidReadyToStartPart,
    attentionMessage,
  };
}

export function getCustomerSummary(
  customerId: string,
  projects: Project[],
  parts: ProjectPart[]
) {
  const customerProjects = projects.filter((p) => p.customerId === customerId);
  const projectIds = new Set(customerProjects.map((p) => p.id));
  const customerParts = parts.filter((pt) => projectIds.has(pt.projectId));

  const totalCost = customerParts.reduce((sum, p) => sum + p.agreedCost, 0);
  const totalPaid = customerParts.reduce((sum, p) => sum + p.paidAmount, 0);
  const totalPending = Math.max(0, totalCost - totalPaid);

  return {
    projectCount: customerProjects.length,
    totalCost,
    totalPaid,
    totalPending,
  };
}