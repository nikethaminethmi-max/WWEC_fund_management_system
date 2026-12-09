export enum PaymentStatus {
  Pending = 'Pending',
  Paid = 'Paid',
}

export enum ConstructionStatus {
  NotStarted = 'Not Started',
  InProgress = 'In Progress',
  Completed = 'Completed',
}

export enum PaymentMethod {
  Cash = 'Cash',
  BankTransfer = 'Bank Transfer',
  Cheque = 'Cheque',
}

export interface PartPhoto {
  id: string;
  name: string;
  url: string;
  viewUrl?: string;
  caption?: string;
}

export interface Customer {
  id: string;
  name: string;
  contactNumber: string;
  email: string;
  password: string;
  address: string;
  registrationDate: string;
}

export interface Project {
  id: string;
  customerId: string;
  name: string;
  location: string;
  description: string;
  startDate: string;
  expectedCompletionDate: string;
  createdAt: string;
}

export interface ProjectPart {
  id: string;
  projectId: string;
  order: number;
  name: string;
  description: string;
  agreedCost: number;
  paidAmount: number;
  constructionStatus: ConstructionStatus;
  photos?: PartPhoto[];
}

export interface PaymentRecord {
  id: string;
  customerId: string;
  projectId: string;
  partId: string;
  amount: number;
  method: PaymentMethod;
  date: string;
  reference: string;
  confirmedBy: string;
  status: 'Confirmed';
}

export type StaffRoute =
  | { page: 'dashboard' }
  | { page: 'customers' }
  | { page: 'customer-profile'; customerId: string }
  | { page: 'projects' }
  | { page: 'project-details'; projectId: string }
  | { page: 'payments' };

export type CustomerRoute =
  | { page: 'dashboard' }
  | { page: 'my-projects' }
  | { page: 'project-details'; projectId: string }
  | { page: 'payments' }
  | { page: 'profile' };

export type PortalSession =
  | { role: 'staff'; staffName: string; staffTitle: string }
  | { role: 'customer'; customerId: string }
  | null;