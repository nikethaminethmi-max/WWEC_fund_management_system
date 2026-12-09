import { useMemo, useState } from 'react';
import { ArrowRight, FolderPlus, LayoutGrid, Search, Table2 } from 'lucide-react';
import { Customer, Project, ProjectPart } from '../../types/wwec';
import { formatLKR, getProjectSummary } from '../../utils/projectHelpers';
import { ProjectStatusBadge } from '../StatusIndicator';

interface ProjectsPageProps {
  customers: Customer[];
  projects: Project[];
  parts: ProjectPart[];
  onAddProject: () => void;
  onViewProject: (projectId: string) => void;
}

export function ProjectsPage({
  customers,
  projects,
  parts,
  onAddProject,
  onViewProject,
}: ProjectsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [customerFilter, setCustomerFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const enrichedProjects = useMemo(() => {
    return projects.map((project) => ({
      project,
      customer: customers.find((c) => c.id === project.customerId),
      summary: getProjectSummary(project, parts),
    }));
  }, [projects, customers, parts]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedProjects.filter(({ project, customer }) => {
      const matchesCustomer =
        customerFilter === 'all' || project.customerId === customerFilter;
      const matchesSearch =
        !q ||
        project.id.toLowerCase().includes(q) ||
        project.name.toLowerCase().includes(q) ||
        project.location.toLowerCase().includes(q) ||
        (customer?.name.toLowerCase().includes(q) ?? false);
      return matchesCustomer && matchesSearch;
    });
  }, [enrichedProjects, searchQuery, customerFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Project Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor all construction projects, parts, construction progress, and payment collection.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddProject}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0"
        >
          <FolderPlus className="h-4 w-4" aria-hidden="true" />
          <span>+ Add Project</span>
        </button>
      </div>

      {/* Filters & View Mode Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Project ID, project name, customer, or location..."
              aria-label="Search projects"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <div className="sm:w-64">
            <label htmlFor="filter-project-customer" className="sr-only">
              Filter by customer
            </label>
            <select
              id="filter-project-customer"
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            >
              <option value="all">All Customers</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1 self-start sm:self-auto rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'cards'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cards</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'table'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            No projects match your current search or customer filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCustomerFilter('all');
            }}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        /* Card Grid Layout */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map(({ project, customer, summary }) => (
            <div
              key={project.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 hover:border-[#0F2942]/40 transition-colors"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums">{project.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{project.location}</span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-semibold text-slate-900 truncate">
                      {project.name}
                    </h2>
                    <p className="text-sm text-slate-600">
                      Customer: <span className="font-medium text-slate-800">{customer?.name ?? '-'}</span>
                    </p>
                  </div>
                  <ProjectStatusBadge status={summary.overallStatus} />
                </div>

                {/* Cost & Parts */}
                <div className="grid grid-cols-2 gap-3 border-y border-slate-100 py-3 text-xs">
                  <div>
                    <p className="text-slate-500">Total Project Cost</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatLKR(summary.totalCost)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Project Parts</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {summary.totalParts} {summary.totalParts === 1 ? 'Part' : 'Parts'}
                    </p>
                  </div>
                </div>

                {/* Progress Bars */}
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-600">Construction Progress</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {summary.constructionPercent}% ({summary.completedParts}/{summary.totalParts})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all"
                        style={{ width: `${summary.constructionPercent}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-600">Payment Progress</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {summary.paymentPercent}% ({formatLKR(summary.totalPaid)})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#0F2942] transition-all"
                        style={{ width: `${summary.paymentPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 truncate">
                  {summary.attentionMessage ?? 'All active parts on track'}
                </span>
                <button
                  type="button"
                  onClick={() => onViewProject(project.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Details</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Table Layout */
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">Project ID</th>
                  <th className="px-5 py-3.5">Project Name</th>
                  <th className="px-5 py-3.5">Customer Name</th>
                  <th className="px-5 py-3.5 text-right">Total Cost</th>
                  <th className="px-5 py-3.5 text-center">Parts</th>
                  <th className="px-5 py-3.5">Construction</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProjects.map(({ project, customer, summary }) => (
                  <tr
                    key={project.id}
                    onClick={() => onViewProject(project.id)}
                    className="cursor-pointer hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {project.id}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#0F2942] whitespace-nowrap">
                      {project.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                      {customer?.name ?? '-'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatLKR(summary.totalCost)}
                    </td>
                    <td className="px-5 py-3.5 text-center font-mono text-slate-700 tabular-nums">
                      {summary.totalParts}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {summary.constructionPercent}% ({summary.completedParts}/{summary.totalParts})
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {summary.paymentPercent}%
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <ProjectStatusBadge status={summary.overallStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
