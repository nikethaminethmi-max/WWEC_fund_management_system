import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { apiRequest } from './lib/api';
import { setToken } from './lib/token';
import { AppShell, NavItem } from './components/AppShell';
import { PortalLogin } from './components/PortalLogin';
import { CustomerDashboard } from './components/customer/CustomerDashboard';
import { CustomerPaymentsPage } from './components/customer/CustomerPaymentsPage';
import { CustomerProfileView } from './components/customer/CustomerProfilePage';
import { CustomerProjectDetails } from './components/customer/CustomerProjectDetails';
import { CustomerProjectsPage } from './components/customer/CustomerProjectsPage';
import {
  AddProjectModal,
  ProjectFormPayload,
} from './components/modals/AddProjectModal';
import { EditCustomerModal } from './components/modals/EditCustomerModal';
import { PartFormPayload, PartModal } from './components/modals/PartModal';
import {
  RecordPaymentModal,
  RecordPaymentPayload,
} from './components/modals/RecordPaymentModal';
import {
  RegisterCustomerModal,
  RegisterCustomerPayload,
} from './components/modals/RegisterCustomerModal';
import { CustomerProfilePage } from './components/staff/CustomerProfilePage';
import { CustomersPage } from './components/staff/CustomersPage';
import { PaymentsPage } from './components/staff/PaymentsPage';
import { ProjectDetailsPage } from './components/staff/ProjectDetailsPage';
import { ProjectsPage } from './components/staff/ProjectsPage';
import { StaffDashboard } from './components/staff/StaffDashboard';
import {
  INITIAL_CUSTOMERS,
  INITIAL_PARTS,
  INITIAL_PAYMENTS,
  INITIAL_PROJECTS,
} from './data/mockData';
import {
  ConstructionStatus,
  Customer,
  CustomerRoute,
  PaymentRecord,
  PortalSession,
  Project,
  ProjectPart,
  StaffRoute,
} from './types/wwec';
import { formatLKR, getSortedParts } from './utils/projectHelpers';
import { compressImage } from './lib/image';

interface SetupStatusResponse {
  requiresSetup: boolean;
  envConfigured: boolean;
}

interface PortalBootstrapResponse {
  customers: Customer[];
  projects: Project[];
  parts: ProjectPart[];
  payments: PaymentRecord[];
}

interface RegisterCustomerApiResponse {
  customer: Customer;
  project: Project;
}

const STAFF_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'customers', label: 'Customers', icon: 'customers' },
  { id: 'projects', label: 'Projects', icon: 'projects' },
  { id: 'payments', label: 'Payments', icon: 'payments' },
];

const CUSTOMER_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'my-projects', label: 'My Projects', icon: 'projects' },
  { id: 'payments', label: 'Payments', icon: 'payments' },
  { id: 'profile', label: 'Profile', icon: 'profile' },
];

export default function App() {
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [parts, setParts] = useState<ProjectPart[]>(INITIAL_PARTS);
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);

  const [session, setSession] = useState<PortalSession>(null);
  const [requiresSetup, setRequiresSetup] = useState<boolean>(false);

  const [staffRoute, setStaffRoute] = useState<StaffRoute>({ page: 'dashboard' });
  const [customerRoute, setCustomerRoute] = useState<CustomerRoute>({
    page: 'dashboard',
  });

  // Modal states
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [projectModalState, setProjectModalState] = useState<{
    isOpen: boolean;
    preselectedCustomerId?: string;
    editingProject?: Project | null;
  }>({ isOpen: false });
  const [partModalState, setPartModalState] = useState<{
    isOpen: boolean;
    projectId: string;
    editingPart?: ProjectPart | null;
  }>({ isOpen: false, projectId: '' });
  const [paymentModalState, setPaymentModalState] = useState<{
    isOpen: boolean;
    customerId?: string;
    projectId?: string;
    partId?: string;
  }>({ isOpen: false });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const applyBootstrapData = (data: PortalBootstrapResponse) => {
    setCustomers(data.customers ?? []);
    setProjects(data.projects ?? []);
    setParts(data.parts ?? []);
    setPayments(data.payments ?? []);
  };

  const refreshBootstrap = async (activeSession: PortalSession) => {
    if (!activeSession) return;
    const endpoint =
      activeSession.role === 'staff'
        ? '/bootstrap/staff'
        : `/bootstrap/customer/${encodeURIComponent(activeSession.customerId)}`;
    const data = await apiRequest<PortalBootstrapResponse>(endpoint);
    applyBootstrapData(data);
  };

  // Check initial staff setup status from backend on load
  useEffect(() => {
    apiRequest<SetupStatusResponse>('/auth/staff/setup-status')
      .then((status) => {
        setRequiresSetup(Boolean(status.requiresSetup));
      })
      .catch((err) => {
        console.error('Setup status check failed:', err);
      });
  }, []);

  // Load real Google Sheets data once logged in
  useEffect(() => {
    if (!session) return;
    refreshBootstrap(session).catch((err) => {
      console.error('Failed to load data from backend:', err);
      showToast(err instanceof Error ? err.message : 'Failed to sync with Google Sheets.');
    });
  }, [session]);

  const handleLogoutOrSwitch = () => {
    setToken(null);
    setSession(null);
  };

  // Step 1: Register Customer + First Project in one form
  const handleRegisterCustomer = async (payload: RegisterCustomerPayload) => {
    try {
      const created = await apiRequest<RegisterCustomerApiResponse>(
        '/customers/register',
        {
          method: 'POST',
          body: JSON.stringify({
            customerName: payload.customerName,
            contactNumber: payload.contactNumber,
            email: payload.email,
            password: payload.password,
            address: payload.address,
            projectName: payload.projectName,
            projectLocation: payload.projectLocation,
            projectDescription: payload.projectDescription,
            startDate: payload.startDate,
            expectedCompletionDate: payload.expectedCompletionDate,
          }),
        }
      );

      setCustomers((prev) => [...prev, created.customer]);
      setProjects((prev) => [...prev, created.project]);
      setIsRegisterModalOpen(false);
      setStaffRoute({ page: 'project-details', projectId: created.project.id });
      showToast(
        `Registered ${created.customer.name} and created "${created.project.name}". Saved to Google Sheets.`
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to register customer.';
      showToast(message);
      throw new Error(message);
    }
  };

  const handleSaveCustomer = async (updated: Customer) => {
    try {
      const saved = await apiRequest<Customer>(
        `/customers/${encodeURIComponent(updated.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            name: updated.name,
            contactNumber: updated.contactNumber,
            email: updated.email,
            password: updated.password || undefined,
            address: updated.address,
          }),
        }
      );
      setCustomers((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
      setEditingCustomer(null);
      showToast(`Updated details for ${saved.name}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update customer.');
    }
  };

  const handleUpdateCustomerPassword = async (
    customerId: string,
    newPassword: string,
    options?: { email?: string; code?: string }
  ) => {
    const normalizedEmail = options?.email?.trim().toLowerCase();
    const targetCustomer =
      customers.find((c) => c.id === customerId) ||
      (normalizedEmail
        ? customers.find((c) => c.email.toLowerCase() === normalizedEmail)
        : undefined);

    try {
      if (options?.code && (normalizedEmail || targetCustomer?.email)) {
        await apiRequest<{ message?: string }>('/auth/customer/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            email: normalizedEmail || targetCustomer?.email.toLowerCase(),
            code: options.code,
            newPassword,
          }),
        });
      } else if (targetCustomer) {
        await apiRequest<Customer>(
          `/customers/${encodeURIComponent(targetCustomer.id)}`,
          {
            method: 'PUT',
            body: JSON.stringify({
              name: targetCustomer.name,
              contactNumber: targetCustomer.contactNumber,
              email: targetCustomer.email,
              password: newPassword,
              address: targetCustomer.address,
            }),
          }
        );
      }
    } catch (err) {
      const isNetworkFailure =
        err instanceof TypeError ||
        (err instanceof Error &&
          (err.message.includes('Failed to fetch') ||
            err.message.includes('NetworkError') ||
            err.message.includes('Load failed')));

      if (!isNetworkFailure) {
        throw err;
      }
    }

    setCustomers((prev) =>
      prev.map((c) => {
        const matchesId = customerId && c.id === customerId;
        const matchesEmail =
          normalizedEmail && c.email.toLowerCase() === normalizedEmail;
        return matchesId || matchesEmail ? { ...c, password: newPassword } : c;
      })
    );
    showToast('Customer portal password updated successfully.');
  };

  // Step 2: Add New Project to existing customer (or edit existing project)
  const handleSaveProject = async (
    payload: ProjectFormPayload,
    editingProjectId?: string
  ) => {
    try {
      if (editingProjectId) {
        const existing = projects.find((p) => p.id === editingProjectId);
        const updated = await apiRequest<Project>(
          `/projects/${encodeURIComponent(editingProjectId)}`,
          {
            method: 'PUT',
            body: JSON.stringify({
              customerId: existing?.customerId ?? payload.customerId,
              name: payload.name,
              location: payload.location,
              description: payload.description,
              startDate: payload.startDate,
              expectedCompletionDate: payload.expectedCompletionDate,
            }),
          }
        );
        setProjects((prev) =>
          prev.map((p) => (p.id === editingProjectId ? updated : p))
        );
        setProjectModalState({ isOpen: false });
        showToast(`Updated project "${updated.name}".`);
        return;
      }

      const created = await apiRequest<Project>('/projects', {
        method: 'POST',
        body: JSON.stringify({
          customerId: payload.customerId,
          name: payload.name,
          location: payload.location,
          description: payload.description,
          startDate: payload.startDate,
          expectedCompletionDate: payload.expectedCompletionDate,
        }),
      });
      setProjects((prev) => [...prev, created]);
      setProjectModalState({ isOpen: false });
      setStaffRoute({ page: 'project-details', projectId: created.id });
      showToast(`Added "${created.name}". Divide it into agreed parts below.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save project.');
    }
  };

  // Step 3: Add / Edit / Reorder / Delete Project Parts
  const handleSavePart = async (
    payload: PartFormPayload,
    editingPartId?: string
  ) => {
    try {
      if (editingPartId) {
        const updated = await apiRequest<ProjectPart>(
          `/parts/${encodeURIComponent(editingPartId)}`,
          {
            method: 'PUT',
            body: JSON.stringify({
              name: payload.name,
              description: payload.description,
              agreedCost: payload.agreedCost,
              order: payload.order,
              paymentStatus: payload.paymentStatus,
              constructionStatus: payload.constructionStatus,
            }),
          }
        );
        setParts((prev) => prev.map((pt) => (pt.id === editingPartId ? updated : pt)));
        setPartModalState({ isOpen: false, projectId: '' });
        showToast(`Updated part "${updated.name}".`);
        return;
      }

      const createdList = await apiRequest<ProjectPart[]>(
        `/projects/${encodeURIComponent(partModalState.projectId)}/parts`,
        {
          method: 'POST',
          body: JSON.stringify({
            parts: [
              {
                name: payload.name,
                description: payload.description,
                agreedCost: payload.agreedCost,
                order: payload.order,
                paymentStatus: payload.paymentStatus,
                constructionStatus:
                  payload.constructionStatus ?? ConstructionStatus.NotStarted,
              },
            ],
          }),
        }
      );

      if (createdList.length > 0) {
        setParts((prev) => [...prev, ...createdList]);
        showToast(
          `Added project part "${createdList[0].name}" (${formatLKR(createdList[0].agreedCost)}).`
        );
      }
      await refreshBootstrap(session);
      setPartModalState({ isOpen: false, projectId: '' });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save part.');
    }
  };

  const handleSaveMultipleParts = async (payloads: PartFormPayload[]) => {
    if (!partModalState.projectId || payloads.length === 0) return;

    try {
      const targetProject = projects.find((p) => p.id === partModalState.projectId);
      const createdParts = await apiRequest<ProjectPart[]>(
        `/projects/${encodeURIComponent(partModalState.projectId)}/parts`,
        {
          method: 'POST',
          body: JSON.stringify({
            parts: payloads.map((payload) => ({
              name: payload.name,
              description: payload.description,
              agreedCost: payload.agreedCost,
              order: payload.order,
              paymentStatus: payload.paymentStatus,
              constructionStatus:
                payload.constructionStatus ?? ConstructionStatus.NotStarted,
            })),
          }),
        }
      );

      setParts((prev) => [...prev, ...createdParts]);
      await refreshBootstrap(session);
      setPartModalState({ isOpen: false, projectId: '' });
      showToast(
        `Added ${createdParts.length} project ${
          createdParts.length === 1 ? 'part' : 'parts'
        } to ${targetProject?.name ?? 'project'}.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save project parts.');
    }
  };

  const handleDeletePart = async (partId: string) => {
    const target = parts.find((p) => p.id === partId);
    if (!target || target.paidAmount > 0) return;

    try {
      await apiRequest<void>(`/parts/${encodeURIComponent(partId)}`, {
        method: 'DELETE',
      });
      setParts((prev) => prev.filter((p) => p.id !== partId));
      showToast(`Removed part "${target.name}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete part.');
    }
  };

  const handleReorderPart = async (partId: string, direction: 'up' | 'down') => {
    const target = parts.find((p) => p.id === partId);
    if (!target) return;

    try {
      const updatedProjectParts = await apiRequest<ProjectPart[]>(
        `/parts/${encodeURIComponent(partId)}/reorder?direction=${encodeURIComponent(direction)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ direction }),
        }
      );
      const updatedMap = new Map<string, ProjectPart>();
      updatedProjectParts.forEach((pt) => updatedMap.set(pt.id, pt));
      setParts((prev) => prev.map((pt) => updatedMap.get(pt.id) ?? pt));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to reorder part.');
    }
  };

  const handleUploadPartPhotos = async (
    partId: string,
    files: File[],
    caption: string
  ) => {
    try {
      const formData = new FormData();
      const prepared = await Promise.all(files.map(compressImage));
      prepared.forEach((file) => formData.append('photos', file));
      if (caption.trim()) {
        formData.append('caption', caption.trim());
      }

      const updatedPart = await apiRequest<ProjectPart>(
        `/parts/${encodeURIComponent(partId)}/photos`,
        {
          method: 'POST',
          body: formData,
        }
      );

      setParts((prev) => prev.map((pt) => (pt.id === partId ? updatedPart : pt)));
      showToast(
        `Uploaded ${files.length} ${files.length === 1 ? 'photo' : 'photos'} to Google Drive.`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to upload part photos.'
      );
    }
  };

  const handleDeletePartPhoto = async (partId: string, photoId: string) => {
    try {
      const updatedPart = await apiRequest<ProjectPart>(
        `/parts/${encodeURIComponent(partId)}/photos/${encodeURIComponent(photoId)}`,
        {
          method: 'DELETE',
        }
      );

      setParts((prev) => prev.map((pt) => (pt.id === partId ? updatedPart : pt)));
      showToast('Removed progress photo.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to remove photo.'
      );
    }
  };

  // Step 4: Confirm Payment (Staff only) & Update Construction Status
  const handleConfirmPayment = async (payload: RecordPaymentPayload) => {
    try {
      const createdPayment = await apiRequest<PaymentRecord>('/payments', {
        method: 'POST',
        body: JSON.stringify({
          customerId: payload.customerId,
          projectId: payload.projectId,
          partId: payload.partId,
          amount: payload.amount,
          method: payload.method,
          date: payload.date,
          reference: payload.reference,
        }),
      });

      setPayments((prev) => [...prev, createdPayment]);
      setParts((prev) =>
        prev.map((pt) => {
          if (pt.id !== payload.partId) return pt;
          const updatedPaid = Math.min(pt.agreedCost, pt.paidAmount + payload.amount);
          return { ...pt, paidAmount: updatedPaid };
        })
      );
      setPaymentModalState({ isOpen: false });
      showToast(`Payment ${createdPayment.id} (${formatLKR(payload.amount)}) confirmed.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to record payment.');
    }
  };

  const handleUpdateConstructionStatus = async (
    partId: string,
    status: ConstructionStatus
  ) => {
    const part = parts.find((pt) => pt.id === partId);
    if (!part) return;

    try {
      const updatedPart = await apiRequest<ProjectPart>(
        `/parts/${encodeURIComponent(partId)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ constructionStatus: status }),
        }
      );

      setParts((prev) => prev.map((pt) => (pt.id === partId ? updatedPart : pt)));

      if (status === ConstructionStatus.Completed) {
        const sorted = getSortedParts(
          parts.filter((pt) => pt.projectId === part.projectId)
        );
        const currentIndex = sorted.findIndex((pt) => pt.id === partId);
        const nextPart =
          currentIndex >= 0 && currentIndex + 1 < sorted.length
            ? sorted[currentIndex + 1]
            : null;

        if (nextPart) {
          showToast(
            `"${part.name}" marked Completed. Payment for "${nextPart.name}" is now unlocked.`
          );
        } else {
          showToast(`"${part.name}" marked Completed.`);
        }
      } else {
        showToast(`"${part.name}" construction status updated to ${status}.`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  // Logged out -> Portal Login screen
  if (!session) {
    return (
      <PortalLogin
        customers={customers}
        requiresSetup={requiresSetup}
        onLoginStaff={(info?: { staffName?: string; staffTitle?: string }) => {
          setRequiresSetup(false);
          setSession({
            role: 'staff',
            staffName: info?.staffName || 'Kasun Jayawardena',
            staffTitle: info?.staffTitle || 'Project Coordinator',
          });
          setStaffRoute({ page: 'dashboard' });
        }}
        onLoginCustomer={(customerId) => {
          setSession({ role: 'customer', customerId });
          setCustomerRoute({ page: 'dashboard' });
        }}
        onResetCustomerPassword={handleUpdateCustomerPassword}
      />
    );
  }

  // CUSTOMER PORTAL
  if (session.role === 'customer') {
    const activeCustomer =
      customers.find((c) => c.id === session.customerId) || customers[0];

    const activeCustomerNavId =
      customerRoute.page === 'project-details'
        ? 'my-projects'
        : customerRoute.page;

    const selectedProject =
      customerRoute.page === 'project-details'
        ? projects.find(
            (p) =>
              p.id === customerRoute.projectId &&
              p.customerId === activeCustomer.id
          )
        : undefined;

    const customerBreadcrumbs = (() => {
      switch (customerRoute.page) {
        case 'dashboard':
          return [{ label: 'Customer Dashboard' }];
        case 'my-projects':
          return [{ label: 'My Projects' }];
        case 'project-details':
          return [
            {
              label: 'My Projects',
              onClick: () => setCustomerRoute({ page: 'my-projects' }),
            },
            { label: selectedProject?.name ?? 'Project Details' },
          ];
        case 'payments':
          return [{ label: 'Payments' }];
        case 'profile':
          return [{ label: 'Profile' }];
      }
    })();

    return (
      <AppShell
        role="customer"
        userName={activeCustomer.name}
        userSubtitle={`Customer · ${activeCustomer.id}`}
        navItems={CUSTOMER_NAV}
        activeNavId={activeCustomerNavId}
        breadcrumbs={customerBreadcrumbs}
        onSelectNav={(id) => {
          if (id === 'dashboard') setCustomerRoute({ page: 'dashboard' });
          if (id === 'my-projects') setCustomerRoute({ page: 'my-projects' });
          if (id === 'payments') setCustomerRoute({ page: 'payments' });
          if (id === 'profile') setCustomerRoute({ page: 'profile' });
        }}
        onLogout={handleLogoutOrSwitch}
        onSwitchPortal={handleLogoutOrSwitch}
      >
        {customerRoute.page === 'dashboard' && (
          <CustomerDashboard
            customer={activeCustomer}
            projects={projects}
            parts={parts}
            payments={payments}
            onOpenProject={(projectId) =>
              setCustomerRoute({ page: 'project-details', projectId })
            }
            onGoToProjects={() => setCustomerRoute({ page: 'my-projects' })}
            onGoToPayments={() => setCustomerRoute({ page: 'payments' })}
          />
        )}

        {customerRoute.page === 'my-projects' && (
          <CustomerProjectsPage
            customer={activeCustomer}
            projects={projects}
            parts={parts}
            onOpenProject={(projectId) =>
              setCustomerRoute({ page: 'project-details', projectId })
            }
          />
        )}

        {customerRoute.page === 'project-details' && selectedProject && (
          <CustomerProjectDetails
            project={selectedProject}
            allParts={parts}
            onBack={() => setCustomerRoute({ page: 'my-projects' })}
          />
        )}

        {customerRoute.page === 'payments' && (
          <CustomerPaymentsPage
            customer={activeCustomer}
            projects={projects}
            parts={parts}
            payments={payments}
          />
        )}

        {customerRoute.page === 'profile' && (
          <CustomerProfileView
            customer={activeCustomer}
            onChangePassword={(newPassword) =>
              handleUpdateCustomerPassword(activeCustomer.id, newPassword, {
                email: activeCustomer.email,
              })
            }
          />
        )}
      </AppShell>
    );
  }

  // STAFF PORTAL
  const activeStaffNavId =
    staffRoute.page === 'customer-profile'
      ? 'customers'
      : staffRoute.page === 'project-details'
      ? 'projects'
      : staffRoute.page;

  const viewedCustomer =
    staffRoute.page === 'customer-profile'
      ? customers.find((c) => c.id === staffRoute.customerId)
      : undefined;

  const viewedProject =
    staffRoute.page === 'project-details'
      ? projects.find((p) => p.id === staffRoute.projectId)
      : undefined;

  const viewedProjectCustomer = viewedProject
    ? customers.find((c) => c.id === viewedProject.customerId)
    : undefined;

  const staffBreadcrumbs = (() => {
    switch (staffRoute.page) {
      case 'dashboard':
        return [{ label: 'Dashboard' }];
      case 'customers':
        return [{ label: 'Customers' }];
      case 'customer-profile':
        return [
          {
            label: 'Customers',
            onClick: () => setStaffRoute({ page: 'customers' }),
          },
          { label: viewedCustomer?.name ?? 'Customer Profile' },
        ];
      case 'projects':
        return [{ label: 'Projects' }];
      case 'project-details':
        return [
          {
            label: 'Projects',
            onClick: () => setStaffRoute({ page: 'projects' }),
          },
          { label: viewedProject?.name ?? 'Project Details' },
        ];
      case 'payments':
        return [{ label: 'Payments' }];
    }
  })();

  const partModalProject = projects.find(
    (p) => p.id === partModalState.projectId
  );
  const existingProjectParts = getSortedParts(
    parts.filter((pt) => pt.projectId === partModalState.projectId)
  );
  const existingProjectPartsCount = existingProjectParts.length;
  const previousPartCompleted =
    existingProjectPartsCount === 0 ||
    existingProjectParts[existingProjectPartsCount - 1].constructionStatus ===
      ConstructionStatus.Completed;

  return (
    <>
      <AppShell
        role="staff"
        userName={session.staffName}
        userSubtitle={session.staffTitle}
        navItems={STAFF_NAV}
        activeNavId={activeStaffNavId}
        breadcrumbs={staffBreadcrumbs}
        onSelectNav={(id) => {
          if (id === 'dashboard') setStaffRoute({ page: 'dashboard' });
          if (id === 'customers') setStaffRoute({ page: 'customers' });
          if (id === 'projects') setStaffRoute({ page: 'projects' });
          if (id === 'payments') setStaffRoute({ page: 'payments' });
        }}
        onLogout={handleLogoutOrSwitch}
        onSwitchPortal={handleLogoutOrSwitch}
      >
        {staffRoute.page === 'dashboard' && (
          <StaffDashboard
            customers={customers}
            projects={projects}
            parts={parts}
            payments={payments}
            onAddCustomer={() => setIsRegisterModalOpen(true)}
            onAddProject={() => setProjectModalState({ isOpen: true })}
            onRecordPayment={(preset) =>
              setPaymentModalState({
                isOpen: true,
                customerId: preset?.customerId,
                projectId: preset?.projectId,
                partId: preset?.partId,
              })
            }
            onViewCustomer={(customerId) =>
              setStaffRoute({ page: 'customer-profile', customerId })
            }
            onViewProject={(projectId) =>
              setStaffRoute({ page: 'project-details', projectId })
            }
            onGoToCustomers={() => setStaffRoute({ page: 'customers' })}
            onGoToProjects={() => setStaffRoute({ page: 'projects' })}
            onGoToPayments={() => setStaffRoute({ page: 'payments' })}
          />
        )}

        {staffRoute.page === 'customers' && (
          <CustomersPage
            customers={customers}
            projects={projects}
            parts={parts}
            onOpenAddCustomer={() => setIsRegisterModalOpen(true)}
            onViewCustomer={(customerId) =>
              setStaffRoute({ page: 'customer-profile', customerId })
            }
            onEditCustomer={(customer) => setEditingCustomer(customer)}
            onAddProjectForCustomer={(customerId) =>
              setProjectModalState({
                isOpen: true,
                preselectedCustomerId: customerId,
              })
            }
          />
        )}

        {staffRoute.page === 'customer-profile' && viewedCustomer && (
          <CustomerProfilePage
            customer={viewedCustomer}
            projects={projects}
            parts={parts}
            onBack={() => setStaffRoute({ page: 'customers' })}
            onEditCustomer={(customer) => setEditingCustomer(customer)}
            onAddNewProject={(customerId) =>
              setProjectModalState({
                isOpen: true,
                preselectedCustomerId: customerId,
              })
            }
            onViewProject={(projectId) =>
              setStaffRoute({ page: 'project-details', projectId })
            }
          />
        )}

        {staffRoute.page === 'projects' && (
          <ProjectsPage
            customers={customers}
            projects={projects}
            parts={parts}
            onAddProject={() => setProjectModalState({ isOpen: true })}
            onViewProject={(projectId) =>
              setStaffRoute({ page: 'project-details', projectId })
            }
          />
        )}

        {staffRoute.page === 'project-details' && viewedProject && (
          <ProjectDetailsPage
            project={viewedProject}
            customer={viewedProjectCustomer}
            allParts={parts}
            onBack={() => setStaffRoute({ page: 'projects' })}
            onViewCustomer={(customerId) =>
              setStaffRoute({ page: 'customer-profile', customerId })
            }
            onEditProject={(project) =>
              setProjectModalState({ isOpen: true, editingProject: project })
            }
            onAddPart={() =>
              setPartModalState({ isOpen: true, projectId: viewedProject.id })
            }
            onEditPart={(part) =>
              setPartModalState({
                isOpen: true,
                projectId: viewedProject.id,
                editingPart: part,
              })
            }
            onDeletePart={handleDeletePart}
            onReorderPart={handleReorderPart}
            onRecordPayment={(partId) =>
              setPaymentModalState({
                isOpen: true,
                customerId: viewedProject.customerId,
                projectId: viewedProject.id,
                partId,
              })
            }
            onUpdateConstructionStatus={handleUpdateConstructionStatus}
            onUploadPartPhotos={handleUploadPartPhotos}
            onDeletePartPhoto={handleDeletePartPhoto}
          />
        )}

        {staffRoute.page === 'payments' && (
          <PaymentsPage
            customers={customers}
            projects={projects}
            parts={parts}
            payments={payments}
            onConfirmPayment={handleConfirmPayment}
          />
        )}
      </AppShell>

      {/* Modals */}
      <RegisterCustomerModal
        isOpen={isRegisterModalOpen}
        existingEmails={customers.map((c) => c.email)}
        onClose={() => setIsRegisterModalOpen(false)}
        onSubmit={handleRegisterCustomer}
      />

      <EditCustomerModal
        customer={editingCustomer}
        onClose={() => setEditingCustomer(null)}
        onSave={handleSaveCustomer}
      />

      <AddProjectModal
        isOpen={projectModalState.isOpen}
        customers={customers}
        preselectedCustomerId={projectModalState.preselectedCustomerId}
        editingProject={projectModalState.editingProject}
        onClose={() => setProjectModalState({ isOpen: false })}
        onSubmit={handleSaveProject}
      />

      <PartModal
        isOpen={partModalState.isOpen}
        projectName={partModalProject?.name ?? ''}
        defaultOrder={existingProjectPartsCount + 1}
        previousPartCompleted={previousPartCompleted}
        editingPart={partModalState.editingPart}
        onClose={() => setPartModalState({ isOpen: false, projectId: '' })}
        onSubmitSingle={handleSavePart}
        onSubmitMultiple={handleSaveMultipleParts}
      />

      <RecordPaymentModal
        isOpen={paymentModalState.isOpen}
        customers={customers}
        projects={projects}
        parts={parts}
        initialCustomerId={paymentModalState.customerId}
        initialProjectId={paymentModalState.projectId}
        initialPartId={paymentModalState.partId}
        onClose={() => setPaymentModalState({ isOpen: false })}
        onSubmit={handleConfirmPayment}
      />

      {/* Action Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-lg max-w-md"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
          <span className="flex-1 text-xs font-medium">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="rounded p-1 text-slate-400 hover:text-slate-700"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
