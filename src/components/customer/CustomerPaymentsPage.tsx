import { CheckCircle2 } from 'lucide-react';
import { Customer, PaymentRecord, Project, ProjectPart } from '../../types/wwec';
import { formatDate, formatLKR, getCustomerSummary } from '../../utils/projectHelpers';

interface CustomerPaymentsPageProps {
  customer: Customer;
  projects: Project[];
  parts: ProjectPart[];
  payments: PaymentRecord[];
}

export function CustomerPaymentsPage({
  customer,
  projects,
  parts,
  payments,
}: CustomerPaymentsPageProps) {
  const myPayments = [...payments]
    .filter((pay) => pay.customerId === customer.id)
    .reverse();
  const summary = getCustomerSummary(customer.id, projects, parts);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          My Payment History
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Verified payments recorded by World Wide Engineering & Constructions for your projects.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Agreed Cost</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {formatLKR(summary.totalCost)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Amount Paid</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
            {formatLKR(summary.totalPaid)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Pending Amount</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-amber-700 tabular-nums">
            {formatLKR(summary.totalPending)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3.5">Payment ID</th>
                <th className="px-5 py-3.5">Project</th>
                <th className="px-5 py-3.5">Project Part</th>
                <th className="px-5 py-3.5">Method & Reference</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-slate-500">
                    No payment records found for your account yet.
                  </td>
                </tr>
              ) : (
                myPayments.map((pay) => {
                  const project = projects.find((p) => p.id === pay.projectId);
                  const part = parts.find((pt) => pt.id === pay.partId);
                  return (
                    <tr key={pay.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {pay.id}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                        {project?.name ?? '-'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                        {part?.name ?? '-'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        <span>{pay.method}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono">{pay.reference}</span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatLKR(pay.amount)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDate(pay.date)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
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
      </div>
    </div>
  );
}
