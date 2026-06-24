/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role =
  | 'Super Admin'
  | 'Bank Admin'
  | 'District Manager'
  | 'Branch Manager'
  | 'CSM'
  | 'CRM'
  | 'CRO'
  | 'CSO'
  | 'Controller'
  | 'Cashier'
  | 'Messenger';

export const ROLES: Role[] = [
  'Super Admin',
  'Bank Admin',
  'District Manager',
  'Branch Manager',
  'CSM',
  'CRM',
  'CRO',
  'CSO',
  'Controller',
  'Cashier',
  'Messenger',
];

export interface Bank {
  id: string;
  name: string;
  code: string; // Unique Bank Code
  createdAt: string;
  type?: 'Bank' | 'Microfinance Institution' | 'Credit & Saving Association';
  status?: 'active' | 'inactive' | 'blocked';
}

export interface Branch {
  id: string;
  bankId: string;
  name: string;
  code: string; // Unique max 4-digit code
  district: string;
  createdAt: string;
}

export interface User {
  id: string;
  bankId: string | null; // null for Super Admin
  username: string; // Used for all logins except Super Admin
  email: string; // Super Admin logs in via email only
  name: string;
  role: Role;
  district?: string; // Scoped district for District Manager
  branchId?: string; // Scoped branch for Branch Manager & Staff
  status: 'active' | 'inactive' | 'blocked';
  mustChangePassword?: boolean;
  createdAt: string;
}

export interface KpiConfig {
  id: string;
  bankId: string | null; // Scoped per bank; null means system default
  name: string;
  description: string;
  category: 'Mobile Banking' | 'Card Banking' | 'QR Banking' | 'Deposit' | 'Account' | 'Custom';
  type: 'Conventional' | 'IFB' | 'Both';
  unit: string; // e.g. "Count", "Amount (ETB)", "Users"
  isCustom: boolean;
  createdAt: string;
}

export interface BranchTarget {
  id: string;
  branchId: string;
  kpiId: string;
  year: number;
  annualTarget: number;
  createdAt: string;
}

export interface StaffTarget {
  id: string;
  staffId: string;
  branchId: string;
  kpiId: string;
  year: number;
  targetValue: number; // Cascaded annual target value for this staff member
  createdAt: string;
}

export interface KpiSubmission {
  id: string;
  staffId: string;
  staffName: string;
  staffRole: string;
  branchId: string;
  bankId: string;
  date: string; // YYYY-MM-DD
  kpiId: string;
  value: number;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy: string | null;
  approvedAt: string | null;
  notes?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  bankId: string | null;
  action: string;
  details: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface LandingPageSettings {
  slogan: string;
  heroTitle: string;
  heroSub: string;
  features: {
    id: string;
    title: string;
    desc: string;
    icon: string;
  }[];
}

export interface AuthSession {
  token: string;
  user: User;
}
