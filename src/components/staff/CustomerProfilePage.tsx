import { ArrowLeft, ArrowRight, FolderPlus, Mail, MapPin, Pencil, Phone } from 'lucide-react';
import { Customer, Project, ProjectPart } from '../../types/wwec';
import {
  formatDate,
  formatLKR,
  getCustomerSummary,
  getProjectSummary,
} from '../../utils/projectHelpers';
import { ProjectStatusBadge } from '../StatusIndicator';

interface CustomerProfilePageProps {
  customer: Customer;
  projects: Project[];
  parts: ProjectPart[];
  onBack: () => void;
  onEditCustomer: (customer: Customer) => void;
  onAddNewProject: (customerId: string) => void;
  onViewProject: (projectId: string) => void;
}

export function CustomerProfilePage({
  customer,
  projects,
  parts,
  onBack,
  onEditCustomer,
  onAddNewProject,
  onViewProject,
}: CustomerProfilePageProps) {
  const customerProjects = projects.filter((p) => p.customerId === customer.id);
  const customerSummary = getCustomerSummary(customer.id, projects, parts);

  return (
    <div className="space-y-6">
      {/* Top Action / Back Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
            aria-label="Back to customers"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                {customer.name}
              </h1>
              <span className="font-mono text-xs text-slate-500">{customer.id}</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Registered on {formatDate(customer.registrationDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onEditCustomer(customer)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Pencil className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <span>Edit Customer</span>
          </button>

          <button
            type="button"
            onClick={() => onAddNewProject(customer.id)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0"
          >
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            <span>Add New Project</span>
          </button>
        </div>
      </div>

      {/* Customer Details & Financial Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2.5">
            Contact & Residential Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-2.5">
              <Phone className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-slate-500">Contact Number</p>
                <p className="font-mono text-slate-900 mt-0.5">{customer.contactNumber}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-slate-500">Email Address</p>
                <p className="text-slate-900 mt-0.5 break-all">{customer.email}</p>
              </div>
            </div>
            <div className="sm:col-span-2 flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-slate-500">Residential Address</p>
                <p className="text-slate-900 mt-0.5">{customer.address}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="font-display text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2.5">
            Customer Account Summary
          </h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Total Projects</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {customerSummary.projectCount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Total Agreed Value</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatLKR(customerSummary.totalCost)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Total Paid</span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                {formatLKR(customerSummary.totalPaid)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-2">
              <span className="font-medium text-slate-700">Total Pending</span>
              <span className="font-mono font-semibold text-amber-700 tabular-nums">
                {formatLKR(customerSummary.totalPending)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer's Projects */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Customer Projects ({customerProjects.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a project to manage its construction parts, progress, and stage payments.
            </p>
          </div>
        </div>

        {customerProjects.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-500">
              No construction projects registered under this customer yet.
            </p>
            <button
              type="button"
              onClick={() => onAddNewProject(customer.id)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#173A5E]"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Add First Project</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {customerProjects.map((project, index) => {
              const summary = getProjectSummary(project, parts);
              return (
                <div
                  key={project.id}
                  className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-slate-500">
                        Project {String(index + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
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
                        {formatLKR(summary.totalPaid)} / {formatLKR(summary.totalCost)} paid
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewProject(project.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap"
                    >
                      <span>Open Project Details</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
