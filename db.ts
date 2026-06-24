/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Bank, Branch, User, KpiConfig, BranchTarget, StaffTarget, KpiSubmission, AuditLog, Notification, LandingPageSettings, Role } from '../src/types';

const DB_FILE = path.join(process.cwd(), 'db.json');

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'matrix_salt_2026').digest('hex');
}

export interface DatabaseState {
  banks: Bank[];
  branches: Branch[];
  users: User[];
  passwords: Record<string, string>; // userId -> passwordHash
  kpiConfigs: KpiConfig[];
  branchTargets: BranchTarget[];
  staffTargets: StaffTarget[];
  kpiSubmissions: KpiSubmission[];
  auditLogs: AuditLog[];
  notifications: Notification[];
  landingPage: LandingPageSettings;
}

const defaultLandingPage: LandingPageSettings = {
  slogan: "Measure Performance. Drive Growth. Achieve Excellence.",
  heroTitle: "Matrix Modern Banking KPI Tracker",
  heroSub: "The modern, zero-error enterprise SaaS KPI management and cascading target system for commercial banks and microfinance institutions.",
  features: [
    {
      id: "feat-1",
      title: "Target Cascading Engine",
      desc: "Cascade annual branch targets down to individual staff members with math verification. Support Daily, Weekly, Monthly, and Annual frequencies.",
      icon: "Target"
    },
    {
      id: "feat-2",
      title: "Zero-Trust Multi-Tenant Architecture",
      desc: "Robust, complete data isolation with unique Bank Codes and Branch Codes. No cross-bank leakage ever.",
      icon: "ShieldAlert"
    },
    {
      id: "feat-3",
      title: "Real-Time Approvals Workflow",
      desc: "Staff submit daily KPI achievements directly, and branch managers approve or reject them to update rankings instantly.",
      icon: "TrendingUp"
    },
    {
      id: "feat-4",
      title: "Intuitive Multi-Role Dashboards",
      desc: "Tailored insights for Super Admins, Bank Admins, District Managers, Branch Managers, and frontline CSMs, Cashiers, or Officers.",
      icon: "LayoutDashboard"
    }
  ]
};

function getInitialState(): DatabaseState {
  const state: DatabaseState = {
    banks: [],
    branches: [],
    users: [],
    passwords: {},
    kpiConfigs: [],
    branchTargets: [],
    staffTargets: [],
    kpiSubmissions: [],
    auditLogs: [],
    notifications: [],
    landingPage: defaultLandingPage
  };

  // 1. Seed Banks
  const cbeId = 'bank-cbe';
  const boaId = 'bank-boa';
  state.banks.push(
    { id: cbeId, name: 'Commercial Bank of Ethiopia', code: 'CBE', createdAt: new Date().toISOString() },
    { id: boaId, name: 'Bank of Abyssinia', code: 'BOA', createdAt: new Date().toISOString() }
  );

  // 2. Seed Default KPIs
  const defaultKpis: Omit<KpiConfig, 'id' | 'createdAt'>[] = [
    { bankId: null, name: 'Mobile Banking', description: 'Number of active mobile banking subscriptions registered.', category: 'Mobile Banking', type: 'Both', unit: 'Count', isCustom: false },
    { bankId: null, name: 'Card Banking', description: 'Number of debit/credit cards issued and activated.', category: 'Card Banking', type: 'Both', unit: 'Count', isCustom: false },
    { bankId: null, name: 'QR Banking', description: 'Number of merchant QR codes deployed and active.', category: 'QR Banking', type: 'Both', unit: 'Count', isCustom: false },
    { bankId: null, name: 'Deposit (Conventional)', description: 'Total conventional deposit balance generated in ETB.', category: 'Deposit', type: 'Conventional', unit: 'Amount (ETB)', isCustom: false },
    { bankId: null, name: 'Deposit (IFB)', description: 'Total Interest-Free Banking deposit balance in ETB.', category: 'Deposit', type: 'IFB', unit: 'Amount (ETB)', isCustom: false },
    { bankId: null, name: 'Account (Conventional)', description: 'Number of new conventional accounts opened.', category: 'Account', type: 'Conventional', unit: 'Count', isCustom: false },
    { bankId: null, name: 'Account (IFB)', description: 'Number of new Interest-Free Banking (IFB) accounts opened.', category: 'Account', type: 'IFB', unit: 'Count', isCustom: false }
  ];

  defaultKpis.forEach((k, i) => {
    state.kpiConfigs.push({
      ...k,
      id: `kpi-default-${i + 1}`,
      createdAt: new Date().toISOString()
    });
  });

  // 3. Seed Branches for CBE
  const cbeBoleId = 'branch-cbe-bole';
  const cbeFinId = 'branch-cbe-finfinnee';
  const boaMainId = 'branch-boa-main';

  state.branches.push(
    { id: cbeBoleId, bankId: cbeId, name: 'Bole Branch', code: '0010', district: 'Addis Ababa East', createdAt: new Date().toISOString() },
    { id: cbeFinId, bankId: cbeId, name: 'Finfinnee Branch', code: '0020', district: 'Addis Ababa East', createdAt: new Date().toISOString() },
    { id: boaMainId, bankId: boaId, name: 'BOA Main Branch', code: '1010', district: 'Bole District', createdAt: new Date().toISOString() }
  );

  // 4. Seed Super Admin User
  const saId = 'user-sa';
  state.users.push({
    id: saId,
    bankId: null,
    username: 'developer',
    email: 'yeabsra45@gmail.com',
    name: 'Developer',
    role: 'Super Admin',
    status: 'active',
    mustChangePassword: false,
    createdAt: new Date().toISOString()
  });
  state.passwords[saId] = hashPassword('227387');

  // 5. Seed Users for CBE
  // CBE Admin
  const cbeAdminId = 'user-cbe-admin';
  state.users.push({
    id: cbeAdminId,
    bankId: cbeId,
    username: 'cbe_admin',
    email: 'cbeadmin@cbe.com.et',
    name: 'CBE Bank Admin',
    role: 'Bank Admin',
    status: 'active',
    mustChangePassword: true, // Force change password on first login
    createdAt: new Date().toISOString()
  });
  state.passwords[cbeAdminId] = hashPassword('1234');

  // CBE District Manager (Addis Ababa East)
  const cbeDmId = 'user-cbe-dm';
  state.users.push({
    id: cbeDmId,
    bankId: cbeId,
    username: 'cbe_dm',
    email: 'cbedm@cbe.com.et',
    name: 'Abebe Desta (DM)',
    role: 'District Manager',
    district: 'Addis Ababa East',
    status: 'active',
    mustChangePassword: true,
    createdAt: new Date().toISOString()
  });
  state.passwords[cbeDmId] = hashPassword('1234');

  // CBE Bole Branch Manager
  const cbeBmId = 'user-cbe-bm';
  state.users.push({
    id: cbeBmId,
    bankId: cbeId,
    username: 'bole_bm',
    email: 'bole_bm@cbe.com.et',
    name: 'Selamawit Kebede (BM)',
    role: 'Branch Manager',
    branchId: cbeBoleId,
    status: 'active',
    mustChangePassword: true,
    createdAt: new Date().toISOString()
  });
  state.passwords[cbeBmId] = hashPassword('1234');

  // CBE Bole Staff: CSM, CRM, Cashier
  const staffMembers: { id: string; username: string; name: string; role: Role }[] = [
    { id: 'user-bole-csm', username: 'bole_csm', name: 'Dawit Alene', role: 'CSM' },
    { id: 'user-bole-crm', username: 'bole_crm', name: 'Hana Belay', role: 'CRM' },
    { id: 'user-bole-cashier', username: 'bole_cashier', name: 'Tariku Jene', role: 'Cashier' }
  ];

  staffMembers.forEach(s => {
    state.users.push({
      id: s.id,
      bankId: cbeId,
      username: s.username,
      email: `${s.username}@cbe.com.et`,
      name: s.name,
      role: s.role,
      branchId: cbeBoleId,
      status: 'active',
      mustChangePassword: true,
      createdAt: new Date().toISOString()
    });
    state.passwords[s.id] = hashPassword('1234');
  });

  // 6. Seed Targets for CBE Bole Branch
  // Branch annual targets (e.g. for year 2026)
  const boleKpiTargets = [
    { kpiId: 'kpi-default-1', annualTarget: 1200 }, // Mobile Banking
    { kpiId: 'kpi-default-2', annualTarget: 600 },  // Card Banking
    { kpiId: 'kpi-default-4', annualTarget: 15000000 } // Deposit Conventional (15M ETB)
  ];

  boleKpiTargets.forEach((t, index) => {
    const btId = `bt-${index + 1}`;
    state.branchTargets.push({
      id: btId,
      branchId: cbeBoleId,
      kpiId: t.kpiId,
      year: 2026,
      annualTarget: t.annualTarget,
      createdAt: new Date().toISOString()
    });

    // Cascade targets down to staff: Dawit (CSM), Hana (CRM), Tariku (Cashier)
    // Mobile banking targets: Dawit (500), Hana (400), Tariku (300) = 1200
    // Card banking targets: Dawit (300), Hana (200), Tariku (100) = 600
    // Deposit conventional targets: Dawit (6M), Hana (6M), Tariku (3M) = 15M
    const division = t.kpiId === 'kpi-default-1' ? [500, 400, 300] :
                     t.kpiId === 'kpi-default-2' ? [300, 200, 100] : [6000000, 6000000, 3000000];

    staffMembers.forEach((staff, staffIdx) => {
      state.staffTargets.push({
        id: `st-${btId}-${staff.id}`,
        staffId: staff.id,
        branchId: cbeBoleId,
        kpiId: t.kpiId,
        year: 2026,
        targetValue: division[staffIdx],
        createdAt: new Date().toISOString()
      });
    });
  });

  // 7. Seed Submissions (approved & pending to show dynamic metrics right away)
  const submissions: Omit<KpiSubmission, 'id' | 'createdAt'>[] = [
    // Approved entries
    {
      staffId: 'user-bole-csm',
      staffName: 'Dawit Alene',
      staffRole: 'CSM',
      branchId: cbeBoleId,
      bankId: cbeId,
      date: '2026-06-20',
      kpiId: 'kpi-default-1',
      value: 12, // Mobile Banking
      status: 'approved',
      approvedBy: 'user-cbe-bm',
      approvedAt: new Date().toISOString(),
      notes: 'Excellent day, high customer onboarding.'
    },
    {
      staffId: 'user-bole-csm',
      staffName: 'Dawit Alene',
      staffRole: 'CSM',
      branchId: cbeBoleId,
      bankId: cbeId,
      date: '2026-06-21',
      kpiId: 'kpi-default-1',
      value: 15,
      status: 'approved',
      approvedBy: 'user-cbe-bm',
      approvedAt: new Date().toISOString()
    },
    {
      staffId: 'user-bole-crm',
      staffName: 'Hana Belay',
      staffRole: 'CRM',
      branchId: cbeBoleId,
      bankId: cbeId,
      date: '2026-06-20',
      kpiId: 'kpi-default-2',
      value: 8, // Card Banking
      status: 'approved',
      approvedBy: 'user-cbe-bm',
      approvedAt: new Date().toISOString()
    },
    {
      staffId: 'user-bole-cashier',
      staffName: 'Tariku Jene',
      staffRole: 'Cashier',
      branchId: cbeBoleId,
      bankId: cbeId,
      date: '2026-06-21',
      kpiId: 'kpi-default-4',
      value: 450000, // Deposit Conventional
      status: 'approved',
      approvedBy: 'user-cbe-bm',
      approvedAt: new Date().toISOString()
    },
    // Pending entries for BM to approve
    {
      staffId: 'user-bole-csm',
      staffName: 'Dawit Alene',
      staffRole: 'CSM',
      branchId: cbeBoleId,
      bankId: cbeId,
      date: '2026-06-23',
      kpiId: 'kpi-default-1',
      value: 20,
      status: 'pending',
      approvedBy: null,
      approvedAt: null,
      notes: 'Large corporate registration.'
    },
    {
      staffId: 'user-bole-crm',
      staffName: 'Hana Belay',
      staffRole: 'CRM',
      branchId: cbeBoleId,
      bankId: cbeId,
      date: '2026-06-23',
      kpiId: 'kpi-default-4',
      value: 600000,
      status: 'pending',
      approvedBy: null,
      approvedAt: null,
      notes: 'SME term deposit opened.'
    }
  ];

  submissions.forEach((s, idx) => {
    state.kpiSubmissions.push({
      ...s,
      id: `sub-init-${idx + 1}`,
      createdAt: new Date().toISOString()
    });
  });

  // 8. Seed Audit Logs
  state.auditLogs.push(
    {
      id: 'log-1',
      userId: saId,
      userName: 'Yeabsra Super Admin',
      userRole: 'Super Admin',
      bankId: null,
      action: 'SYSTEM_STARTUP',
      details: 'Matrix KPI Tracker database system seeded with initial multi-tenant configuration.',
      timestamp: new Date().toISOString()
    }
  );

  return state;
}

export class Database {
  private static state: DatabaseState | null = null;

  public static load(): DatabaseState {
    if (this.state) return this.state;

    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        // Clean merge with default properties to support schema evolutions
        this.state = {
          banks: parsed.banks || [],
          branches: parsed.branches || [],
          users: parsed.users || [],
          passwords: parsed.passwords || {},
          kpiConfigs: parsed.kpiConfigs || [],
          branchTargets: parsed.branchTargets || [],
          staffTargets: parsed.staffTargets || [],
          kpiSubmissions: parsed.kpiSubmissions || [],
          auditLogs: parsed.auditLogs || [],
          notifications: parsed.notifications || [],
          landingPage: parsed.landingPage || defaultLandingPage
        };
      } else {
        this.state = getInitialState();
        this.save();
      }
    } catch (e) {
      console.error('Error loading db.json, recreating...', e);
      this.state = getInitialState();
      this.save();
    }

    return this.state;
  }

  public static save(): void {
    if (!this.state) return;
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error saving db.json', e);
    }
  }

  public static addLog(userId: string, action: string, details: string, bankId: string | null = null): void {
    const s = this.load();
    const user = s.users.find(u => u.id === userId);
    const log: AuditLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      userName: user ? user.name : 'Unknown User',
      userRole: user ? user.role : 'Guest',
      bankId: bankId || (user ? user.bankId : null),
      action,
      details,
      timestamp: new Date().toISOString()
    };
    s.auditLogs.unshift(log);
    // cap logs at 500
    if (s.auditLogs.length > 500) {
      s.auditLogs = s.auditLogs.slice(0, 500);
    }
    this.save();
  }

  public static addNotification(userId: string, title: string, message: string): void {
    const s = this.load();
    const notification: Notification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      title,
      message,
      read: false,
      createdAt: new Date().toISOString()
    };
    s.notifications.unshift(notification);
    this.save();
  }
}
