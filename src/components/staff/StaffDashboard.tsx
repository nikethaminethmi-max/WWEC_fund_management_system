import {
  AlertCircle,
  ArrowRight,
  CreditCard,
  FolderPlus,
  UserPlus,
} from 'lucide-react';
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
  getProjectSummary,
} from '../../utils/projectHelpers';
import { ProjectStatusBadge } from '../StatusIndicator';

interface StaffDashboardProps {
  customers: Customer[];
  projects: Project[];
  parts: ProjectPart[];
  payments: PaymentRecord[];
  onAddCustomer: () => void;
  onAddProject: () => void;
  onRecordPayment: (preset?: {
    customerId?: string;
    projectId?: string;
    partId?: string;
  }) => void;
  onViewCustomer: (customerId: string) => void;
  onViewProject: (projectId: string) => void;
  onGoToCustomers: () => void;
  onGoToProjects: () => void;
  onGoToPayments: () => void;
}

export function StaffDashboard({
  customers,
  projects,
  parts,
  payments,
  onAddCustomer,
  onAddProject,
  onRecordPayment,
  onViewCustomer,
  onViewProject,
  onGoToCustomers,
  onGoToProjects,
  onGoToPayments,
}: StaffDashboardProps) {
  const projectSummaries = projects.map((project) => ({
    project,
    customer: customers.find((c) => c.id === project.customerId),
    summary: getProjectSummary(project, parts),
  }));

  const totalCustomers = customers.length;
  const totalProjects = projects.length;
  const activeProjects = projectSummaries.filter(
    (item) => item.summary.overallStatus !== 'Completed'
  ).length;

  const totalPendingAmount = projectSummaries.reduce(
    (sum, item) => sum + item.summary.totalPending,
    0
  );
  const totalReceivedAmount = parts.reduce((sum, p) => sum + p.paidAmount, 0);

  const attentionProjects = projectSummaries.filter(
    (item) => item.summary.attentionMessage !== null
  );

  const recentCustomers = [...customers].slice(-4).reverse();
  const recentProjects = [...projectSummaries].slice(-4).reverse();
  const recentPayments = [...payments].slice(-5).reverse();

  return (
    <div className="space-y-8">
      {/* Header + Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Staff Operations Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Overview of customers, active construction projects, stage progress, and payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onAddCustomer}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>+ Add Customer</span>
          </button>

          <button
            type="button"
            onClick={onAddProject}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <FolderPlus className="h-4 w-4 text-[#0F2942]" aria-hidden="true" />
            <span>+ Add Project</span>
          </button>

          <button
            type="button"
            onClick={() => onRecordPayment()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <CreditCard className="h-4 w-4 text-[#0F2942]" aria-hidden="true" />
            <span>+ Record Payment</span>
          </button>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Customers</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {totalCustomers}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Projects</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {totalProjects}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Active Projects</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#0F2942] tabular-nums">
            {activeProjects}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Pending Payments</p>
          <p className="mt-2 font-mono text-xl font-semibold text-amber-700 tabular-nums">
            {formatLKR(totalPendingAmount)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Payments Received</p>
          <p className="mt-2 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
            {formatLKR(totalReceivedAmount)}
          </p>
        </div>
      </div>

      {/* Projects Requiring Attention */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Projects Requiring Attention
            </h2>
          </div>
          <button
            type="button"
            onClick={onGoToProjects}
            className="text-xs font-medium text-[#0F2942] hover:underline whitespace-nowrap"
          >
            View All Projects
          </button>
        </div>

        {attentionProjects.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            All active projects are up to date with no immediate blockers.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {attentionProjects.map(({ project, customer, summary }) => (
              <div
                key={project.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">{project.id}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <button
                      type="button"
                      onClick={() => onViewProject(project.id)}
                      className="font-display text-sm font-semibold text-slate-900 hover:text-[#0F2942] hover:underline text-left"
                    >
                      {project.name}
                    </button>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-xs text-slate-600">
                      {customer?.name ?? 'Unknown Customer'}
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 font-medium">
                    {summary.attentionMessage}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {summary.unlockedUnpaidPart && !summary.paidReadyToStartPart && (
                    <button
                      type="button"
                      onClick={() =>
                        onRecordPayment({
                          customerId: project.customerId,
                          projectId: project.id,
                          partId: summary.unlockedUnpaidPart?.id,
                        })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      Record Payment
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onViewProject(project.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0F2942] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap"
                  >
                    <span>Open Project</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Customers & Recent Projects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Customers */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Customers
            </h2>
            <button
              type="button"
              onClick={onGoToCustomers}
              className="text-xs font-medium text-[#0F2942] hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentCustomers.map((customer) => {
              const summary = getCustomerSummary(customer.id, projects, parts);
              return (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => onViewCustomer(customer.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {customer.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="font-mono">{customer.id}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{customer.contactNumber}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-medium text-slate-800 tabular-nums">
                      {summary.projectCount}{' '}
                      {summary.projectCount === 1 ? 'Project' : 'Projects'}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {formatDate(customer.registrationDate)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recent Projects */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Projects
            </h2>
            <button
              type="button"
              onClick={onGoToProjects}
              className="text-xs font-medium text-[#0F2942] hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentProjects.map(({ project, customer, summary }) => (
              <button
                key={project.id}
                type="button"
                onClick={() => onViewProject(project.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {project.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    <span>{customer?.name ?? 'Customer'}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{project.location}</span>
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <ProjectStatusBadge status={summary.overallStatus} />
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {formatLKR(summary.totalCost)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Payments */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Recent Payments
          </h2>
          <button
            type="button"
            onClick={onGoToPayments}
            className="text-xs font-medium text-[#0F2942] hover:underline whitespace-nowrap"
          >
            Payment History
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3">Payment ID</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Project</th>
                <th className="px-5 py-3">Project Part</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentPayments.map((payment) => {
                const customer = customers.find((c) => c.id === payment.customerId);
                const project = projects.find((p) => p.id === payment.projectId);
                const part = parts.find((pt) => pt.id === payment.partId);
                return (
                  <tr key={payment.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {payment.id}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {customer?.name ?? '-'}
                    </td>
                    <td className="px-5 py-3 text-slate-700 whitespace-nowrap">
                      {project?.name ?? '-'}
                    </td>
                    <td className="px-5 py-3 text-slate-700 whitespace-nowrap">
                      {part?.name ?? '-'}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatLKR(payment.amount)}
                    </td>
                    <td className="px-5 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDate(payment.date)}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        Paid
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
