import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import {
  Customer,
  PaymentRecord,
  Project,
  ProjectPart,
} from '../../types/wwec';
import {
  formatDate,
  formatLKR,
  getCustomerSummary,
  getPartRemainingAmount,
  getProjectSummary,
} from '../../utils/projectHelpers';
import { ProjectStatusBadge } from '../StatusIndicator';

interface CustomerDashboardProps {
  customer: Customer;
  projects: Project[];
  parts: ProjectPart[];
  payments: PaymentRecord[];
  onOpenProject: (projectId: string) => void;
  onGoToProjects: () => void;
  onGoToPayments: () => void;
}

export function CustomerDashboard({
  customer,
  projects,
  parts,
  payments,
  onOpenProject,
  onGoToProjects,
  onGoToPayments,
}: CustomerDashboardProps) {
  const myProjects = projects.filter((p) => p.customerId === customer.id);
  const myPayments = [...payments]
    .filter((pay) => pay.customerId === customer.id)
    .reverse()
    .slice(0, 5);
  const customerSummary = getCustomerSummary(customer.id, projects, parts);

  const projectDetails = myProjects.map((project) => ({
    project,
    summary: getProjectSummary(project, parts),
  }));

  const readyToPayList = projectDetails.filter(
    (item) => item.summary.unlockedUnpaidPart !== null
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          Welcome, {customer.name}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Track construction progress, stage payments, and upcoming unlocked parts for your WWEC projects.
        </p>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Projects</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {customerSummary.projectCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Project Cost</p>
          <p className="mt-2 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {formatLKR(customerSummary.totalCost)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Amount Paid</p>
          <p className="mt-2 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
            {formatLKR(customerSummary.totalPaid)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Pending Amount</p>
          <p className="mt-2 font-mono text-xl font-semibold text-amber-700 tabular-nums">
            {formatLKR(customerSummary.totalPending)}
          </p>
        </div>
      </div>

      {/* Available Payment Notice */}
      {readyToPayList.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-amber-700 mt-0.5 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="font-display text-sm font-semibold text-amber-950">
                Stage Payments Available
              </h2>
              <p className="text-xs text-amber-900">
                The following project parts are unlocked for payment. Please submit payment to WWEC Accounts; authorized WWEC staff will confirm your receipt and update the status.
              </p>
            </div>
          </div>

          <div className="divide-y divide-amber-200/70 rounded-lg border border-amber-200 bg-white">
            {readyToPayList.map(({ project, summary }) => {
              const part = summary.unlockedUnpaidPart!;
              const remaining = getPartRemainingAmount(part);
              return (
                <div
                  key={part.id}
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {project.name} — Part {part.order}: {part.name}
                    </p>
                    <p className="text-xs text-slate-600">
                      Amount due:{' '}
                      <span className="font-mono font-semibold text-amber-800 tabular-nums">
                        {formatLKR(remaining)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2942] hover:underline self-start sm:self-auto"
                  >
                    <span>View Project Parts</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* My Projects List */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            My Construction Projects
          </h2>
          <button
            type="button"
            onClick={onGoToProjects}
            className="text-xs font-medium text-[#0F2942] hover:underline whitespace-nowrap"
          >
            View All Projects
          </button>
        </div>

        {projectDetails.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No projects are assigned to your account yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {projectDetails.map(({ project, summary }) => (
              <div
                key={project.id}
                className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">{project.id}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <ProjectStatusBadge status={summary.overallStatus} />
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {project.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {project.location}
                    <span aria-hidden="true"> · </span>
                    <span>
                      {summary.completedParts}/{summary.totalParts} parts completed
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">
                      Total: {formatLKR(summary.totalCost)}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenProject(project.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  <span>View Parts & Progress</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Payments */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Recent Verified Payments
          </h2>
          <button
            type="button"
            onClick={onGoToPayments}
            className="text-xs font-medium text-[#0F2942] hover:underline whitespace-nowrap"
          >
            All Payments
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3">Payment ID</th>
                <th className="px-5 py-3">Project</th>
                <th className="px-5 py-3">Project Part</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-6 text-center text-sm text-slate-500">
                    No payments recorded yet.
                  </td>
                </tr>
              ) : (
                myPayments.map((pay) => {
                  const proj = projects.find((p) => p.id === pay.projectId);
                  const part = parts.find((pt) => pt.id === pay.partId);
                  return (
                    <tr key={pay.id}>
                      <td className="px-5 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {pay.id}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {proj?.name ?? '-'}
                      </td>
                      <td className="px-5 py-3 text-slate-700 whitespace-nowrap">
                        {part?.name ?? '-'}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatLKR(pay.amount)}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDate(pay.date)}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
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
  );
}
