import { ArrowRight } from 'lucide-react';
import { Customer, Project, ProjectPart } from '../../types/wwec';
import { formatDate, formatLKR, getProjectSummary } from '../../utils/projectHelpers';
import { ProjectStatusBadge } from '../StatusIndicator';

interface CustomerProjectsPageProps {
  customer: Customer;
  projects: Project[];
  parts: ProjectPart[];
  onOpenProject: (projectId: string) => void;
}

export function CustomerProjectsPage({
  customer,
  projects,
  parts,
  onOpenProject,
}: CustomerProjectsPageProps) {
  const myProjects = projects.filter((p) => p.customerId === customer.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          My Projects
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Select any project to view its agreed parts, payment eligibility, and construction progress.
        </p>
      </div>

      {myProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No projects are currently registered under your account.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {myProjects.map((project) => {
            const summary = getProjectSummary(project, parts);
            return (
              <div
                key={project.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono">{project.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.location}</span>
                      </div>
                      <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                        {project.name}
                      </h2>
                    </div>
                    <ProjectStatusBadge status={summary.overallStatus} />
                  </div>

                  {project.description && (
                    <p className="text-sm text-slate-600">{project.description}</p>
                  )}

                  <div className="grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3.5 text-xs border border-slate-100">
                    <div>
                      <p className="text-slate-500">Total Cost</p>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                        {formatLKR(summary.totalCost)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Paid</p>
                      <p className="mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums">
                        {formatLKR(summary.totalPaid)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Pending</p>
                      <p className="mt-0.5 font-mono font-semibold text-amber-700 tabular-nums">
                        {formatLKR(summary.totalPending)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">Construction Progress</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {summary.constructionPercent}% ({summary.completedParts}/{summary.totalParts} parts)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${summary.constructionPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-500 tabular-nums">
                    Target: {formatDate(project.expectedCompletionDate)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap"
                  >
                    <span>Open Project</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
