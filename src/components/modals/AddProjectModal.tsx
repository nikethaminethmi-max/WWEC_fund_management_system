import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Customer, Project } from '../../types/wwec';

export interface ProjectFormPayload {
  customerId: string;
  name: string;
  location: string;
  description: string;
  startDate: string;
  expectedCompletionDate: string;
}

interface AddProjectModalProps {
  isOpen: boolean;
  customers: Customer[];
  preselectedCustomerId?: string;
  editingProject?: Project | null;
  onClose: () => void;
  onSubmit: (payload: ProjectFormPayload, editingProjectId?: string) => void;
}

export function AddProjectModal({
  isOpen,
  customers,
  preselectedCustomerId,
  editingProject,
  onClose,
  onSubmit,
}: AddProjectModalProps) {
  const today = '2026-11-30';
  const [customerId, setCustomerId] = useState('');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [expectedCompletionDate, setExpectedCompletionDate] = useState('2027-05-30');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingProject) {
      setCustomerId(editingProject.customerId);
      setName(editingProject.name);
      setLocation(editingProject.location);
      setDescription(editingProject.description);
      setStartDate(editingProject.startDate);
      setExpectedCompletionDate(editingProject.expectedCompletionDate);
    } else {
      setCustomerId(preselectedCustomerId || customers[0]?.id || '');
      setName('');
      setLocation('');
      setDescription('');
      setStartDate(today);
      setExpectedCompletionDate('2027-05-30');
    }
    setError('');
  }, [isOpen, preselectedCustomerId, editingProject, customers]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId || !name.trim() || !location.trim() || !startDate || !expectedCompletionDate) {
      setError('Please fill in all required project fields.');
      return;
    }
    if (expectedCompletionDate < startDate) {
      setError('Expected completion date must be on or after the start date.');
      return;
    }

    onSubmit(
      {
        customerId,
        name: name.trim(),
        location: location.trim(),
        description: description.trim(),
        startDate,
        expectedCompletionDate,
      },
      editingProject?.id
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-project-title"
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="add-project-title" className="font-display text-lg font-bold text-slate-900">
              {editingProject ? 'Edit Project Details' : 'Add Project to Existing Customer'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {editingProject
                ? `Updating ${editingProject.id}`
                : 'Attach a new construction project without creating a duplicate customer account.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="proj-customer" className="block text-xs font-medium text-slate-700 mb-1.5">
              Customer *
            </label>
            <select
              id="proj-customer"
              disabled={Boolean(editingProject)}
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="proj-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Project Name *
            </label>
            <input
              id="proj-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Boundary Wall"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <div>
            <label htmlFor="proj-location" className="block text-xs font-medium text-slate-700 mb-1.5">
              Location *
            </label>
            <input
              id="proj-location"
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Malabe, Colombo"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <div>
            <label htmlFor="proj-description" className="block text-xs font-medium text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              id="proj-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of construction scope"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="proj-start" className="block text-xs font-medium text-slate-700 mb-1.5">
                Start Date *
              </label>
              <input
                id="proj-start"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>

            <div>
              <label htmlFor="proj-end" className="block text-xs font-medium text-slate-700 mb-1.5">
                Expected Completion Date *
              </label>
              <input
                id="proj-end"
                type="date"
                required
                value={expectedCompletionDate}
                onChange={(e) => setExpectedCompletionDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0F2942] px-5 py-2 text-sm font-medium text-white hover:bg-[#173A5E] transition-colors"
            >
              {editingProject ? 'Save Project' : 'Add Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
