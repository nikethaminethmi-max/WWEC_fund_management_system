import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, FolderPlus, Pencil, Search, UserPlus, X } from 'lucide-react';
import { Customer, Project, ProjectPart } from '../../types/wwec';
import { formatDate, getCustomerSummary } from '../../utils/projectHelpers';

interface CustomersPageProps {
  customers: Customer[];
  projects: Project[];
  parts: ProjectPart[];
  onOpenAddCustomer: () => void;
  onViewCustomer: (customerId: string) => void;
  onEditCustomer: (customer: Customer) => void;
  onAddProjectForCustomer: (customerId: string) => void;
  lastCreatedCustomerCount?: number;
}

export function CustomersPage({
  customers,
  projects,
  parts,
  onOpenAddCustomer,
  onViewCustomer,
  onEditCustomer,
  onAddProjectForCustomer,
}: CustomersPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [prevCount, setPrevCount] = useState(customers.length);

  useEffect(() => {
    if (customers.length > prevCount) {
      setSuccessMessage('Customer saved successfully');
    }
    setPrevCount(customers.length);
  }, [customers.length, prevCount]);

  useEffect(() => {
    if (!successMessage) return;
    const timer = window.setTimeout(() => setSuccessMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.id.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.contactNumber.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  return (
    <div className="space-y-6">
      {successMessage && (
        <div
          role="status"
          className="fixed top-5 right-5 z-50 flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-600 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="ml-1 rounded p-0.5 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Customer Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            View registered customers, update contact details, and add multiple projects to an existing customer.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddCustomer}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>+ Add Customer</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer ID, name, contact number, or email..."
            aria-label="Search customers"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filteredCustomers.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              No customers match your search.
            </p>
            {customers.length === 0 && (
              <button
                type="button"
                onClick={onOpenAddCustomer}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#173A5E]"
              >
                <UserPlus className="h-4 w-4" />
                <span>Register First Customer</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">Customer ID</th>
                  <th className="px-5 py-3.5">Customer Name</th>
                  <th className="px-5 py-3.5">Contact Number</th>
                  <th className="px-5 py-3.5 text-center">Number of Projects</th>
                  <th className="px-5 py-3.5">Registration Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.map((customer) => {
                  const summary = getCustomerSummary(customer.id, projects, parts);
                  return (
                    <tr key={customer.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {customer.id}
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => onViewCustomer(customer.id)}
                          className="font-semibold text-slate-900 hover:text-[#0F2942] hover:underline text-left"
                        >
                          {customer.name}
                        </button>
                        <div className="text-xs text-slate-500">{customer.email}</div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {customer.contactNumber}
                      </td>
                      <td className="px-5 py-3.5 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {summary.projectCount}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDate(customer.registrationDate)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onViewCustomer(customer.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2942] transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>View</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onEditCustomer(customer)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2942] transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onAddProjectForCustomer(customer.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#173A5E] transition-colors"
                          >
                            <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Add Project</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}