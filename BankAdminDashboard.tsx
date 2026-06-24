/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Building, Users, History, TrendingUp, UserPlus, ShieldAlert, Check, Plus, AlertCircle, FileSpreadsheet, Printer } from 'lucide-react';
import { User, AuditLog, KpiConfig, Branch, Bank } from '../../types';

interface BankAdminDashboardProps {
  token: string;
  user: User;
}

export default function BankAdminDashboard({ token, user }: BankAdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'branches' | 'audit'>('analytics');
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [kpis, setKpis] = useState<KpiConfig[]>([]);
  const [bankInfo, setBankInfo] = useState<Bank | null>(null);

  // Form states
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [userRole, setUserRole] = useState<'District Manager' | 'Branch Manager' | 'CSM' | 'CRM' | 'CRO' | 'CSO' | 'Controller' | 'Cashier' | 'Messenger'>('Branch Manager');
  const [userEmail, setUserEmail] = useState('');
  const [userDistrict, setUserDistrict] = useState('');
  const [userBranchId, setUserBranchId] = useState('');

  // User editing states
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editBranchId, setEditBranchId] = useState('');
  const [editDistrict, setEditDistrict] = useState('');

  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchDistrict, setBranchDistrict] = useState('');

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchBankData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [analyticsRes, usersRes, branchesRes, auditRes, kpisRes, banksRes] = await Promise.all([
        fetch('/api/analytics', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/branches', { headers }),
        fetch('/api/audit-logs', { headers }),
        fetch('/api/kpi-configs', { headers }),
        fetch('/api/banks', { headers })
      ]);

      if (analyticsRes.ok) setAnalytics(await analyticsRes.ok ? await analyticsRes.json() : null);
      if (usersRes.ok) setUsers(await usersRes.json());
      if (branchesRes.ok) setBranches(await branchesRes.json());
      if (auditRes.ok) setAuditLogs(await auditRes.json());
      if (kpisRes.ok) setKpis(await kpisRes.json());
      
      if (banksRes.ok) {
        const blist = await banksRes.json();
        const currentB = blist.find((b: any) => b.id === user.bankId);
        if (currentB) setBankInfo(currentB);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchBankData();
  }, []);

  const triggerAlert = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 4000);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        username,
        name: fullName,
        role: userRole,
        email: userEmail,
        bankId: user.bankId,
        district: userRole === 'District Manager' ? userDistrict : undefined,
        branchId: ['Branch Manager', 'CSM', 'CRM', 'CRO', 'CSO', 'Controller', 'Cashier', 'Messenger'].includes(userRole) ? userBranchId : undefined
      };

      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setUsers([...users, data]);
      setUsername('');
      setFullName('');
      setUserEmail('');
      setUserDistrict('');
      setUserBranchId('');
      triggerAlert('success', `Created user account for ${data.name} as ${data.role}.`);
      fetchBankData(); // refresh audit logs and listings
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/branches', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: branchName,
          code: branchCode,
          district: branchDistrict
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setBranches([...branches, data]);
      setBranchName('');
      setBranchCode('');
      setBranchDistrict('');
      triggerAlert('success', `Branch "${data.name}" successfully created!`);
      fetchBankData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleUpdateUserStatus = async (userId: string, status: string) => {
    try {
      const res = await fetch(`/api/users/${userId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      triggerAlert('success', `User status updated to ${status}.`);
      fetchBankData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleResetUserPassword = async (userId: string) => {
    if (!window.confirm('Are you sure you want to reset this user\'s password to "1234"?')) return;
    try {
      const res = await fetch(`/api/users/${userId}/reset-password`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      const data = await res.json();
      triggerAlert('success', data.message || 'Password successfully reset to 1234!');
      fetchBankData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleStartEditUser = (u: User) => {
    setEditingUserId(u.id);
    setEditName(u.name);
    setEditEmail(u.email || '');
    setEditRole(u.role);
    setEditBranchId(u.branchId || '');
    setEditDistrict(u.district || '');
  };

  const handleCancelEditUser = () => {
    setEditingUserId(null);
  };

  const handleSaveEditUser = async (userId: string) => {
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editName,
          email: editEmail,
          role: editRole,
          branchId: editBranchId || null,
          district: editDistrict || null
        })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      triggerAlert('success', 'User updated successfully.');
      setEditingUserId(null);
      fetchBankData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const exportMock = (format: 'PDF' | 'Excel') => {
    triggerAlert('success', `Successfully compiled and generated active analytical reports in ${format} format. Downloading file...`);
  };

  return (
    <div id="bank-admin-dashboard" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* BRAND BANNER */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-yellow-500 font-mono text-xs uppercase tracking-wider font-bold">
            Authorized tenant: {bankInfo?.name || 'Loading Bank Context...'}
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1">Bank Administrator Dashboard</h2>
          <p className="text-slate-400 text-sm mt-1">
            Role-Based Access Control and strict banking data isolation is fully active.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="bg-slate-850 hover:bg-slate-800 text-slate-300 font-mono text-xs px-3 py-2 rounded-lg border border-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> Print View
          </button>
          <button
            onClick={() => exportMock('Excel')}
            className="bg-slate-850 hover:bg-slate-800 text-slate-300 font-mono text-xs px-3 py-2 rounded-lg border border-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
          </button>
        </div>
      </div>

      {/* ALERTS */}
      {successMsg && (
        <div className="bg-green-500/10 border border-green-500/30 text-green-400 p-4 rounded-xl text-sm mb-6 flex items-start gap-3">
          <Check className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm mb-6 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* DASHBOARD TABS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 mb-8">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'analytics' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <TrendingUp className="h-4 w-4" /> Performance Analytics
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'users' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Users className="h-4 w-4" /> Provision Staff
        </button>
        <button
          onClick={() => setActiveTab('branches')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'branches' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Building className="h-4 w-4" /> Manage Branches
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'audit' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <History className="h-4 w-4" /> Audit Trails
        </button>
      </div>

      {/* VIEWPORT PANEL */}
      <div className="space-y-8 animate-fade-in">
        {/* TAB 1: BANK-WIDE ANALYTICS */}
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-8">
            {/* KPI Summary Cards */}
            <div>
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider font-mono mb-4">
                Institution-Wide Actual vs Target (2026)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {analytics.bankSummary?.map((metric: any) => (
                  <div key={metric.kpiId} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-yellow-500 font-mono tracking-wider uppercase">
                          {metric.kpi.category}
                        </span>
                        <span className="bg-slate-950 border border-slate-850 px-2 py-0.5 rounded text-[10px] text-slate-400 font-mono">
                          {metric.kpi.type}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-white mt-1">{metric.kpi.name}</h4>
                      <p className="text-[11px] text-slate-400 line-clamp-1 mt-1">{metric.kpi.description}</p>
                    </div>

                    <div className="mt-6 space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-[10px] text-slate-500 uppercase font-mono tracking-wider">Actual Value</div>
                          <div className="text-xl font-bold text-white mt-0.5">
                            {metric.actualValue.toLocaleString()} <span className="text-xs font-normal text-slate-400">{metric.kpi.unit}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 uppercase font-mono tracking-wider">Target Value</div>
                          <div className="text-xl font-bold text-slate-300 mt-0.5">
                            {metric.targetValue.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      {/* Math Progress Bar */}
                      <div>
                        <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                          <span>Achievement %</span>
                          <span className="font-bold text-yellow-500">{metric.performancePercent.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden mt-1 border border-slate-850">
                          <div
                            className="bg-yellow-500 h-full rounded-full transition-all"
                            style={{ width: `${Math.min(100, metric.performancePercent)}%` }}
                          />
                        </div>
                      </div>

                      {/* Backlog alerts */}
                      <div className="grid grid-cols-2 gap-4 pt-1 text-[10px] font-mono border-t border-slate-850">
                        <div>
                          <span className="text-slate-500">Remaining:</span>{' '}
                          <span className="text-white font-bold">{metric.remaining.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Backlog (Prorated):</span>{' '}
                          <span className={`${metric.backlog > 0 ? 'text-red-400 font-bold' : 'text-green-400 font-bold'}`}>
                            {metric.backlog.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* District Rankings */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">District Overall Performance Rankings</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Rank #</th>
                      <th className="p-4">District Name</th>
                      <th className="p-4">Achievement %</th>
                      <th className="p-4">Progress Visual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs">
                    {analytics.districtRankings?.map((dr: any, i: number) => (
                      <tr key={dr.districtName} className="hover:bg-slate-800/30 transition-all">
                        <td className="p-4 font-bold text-yellow-500">#{i + 1}</td>
                        <td className="p-4 font-bold text-white">{dr.districtName}</td>
                        <td className="p-4 font-mono font-bold text-white">
                          {dr.overallPerformance.toFixed(1)}%
                        </td>
                        <td className="p-4">
                          <div className="w-36 bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-850">
                            <div
                              className="bg-yellow-500 h-full rounded-full"
                              style={{ width: `${Math.min(100, dr.overallPerformance)}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                    {(!analytics.districtRankings || analytics.districtRankings.length === 0) && (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-slate-500">No district logs resolved yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: STAFF PROVISIONING */}
        {activeTab === 'users' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl h-fit">
              <h3 className="text-lg font-bold text-white mb-4">Provision Bank User</h3>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Username</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="bole_csm_2"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Wondwossen Bekele"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Email</label>
                  <input
                    type="email"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    placeholder="wondwossen@cbe.com.et"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Role Designation</label>
                  <select
                    value={userRole}
                    onChange={(e: any) => {
                      setUserRole(e.target.value);
                      setUserDistrict('');
                      setUserBranchId('');
                    }}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="District Manager">District Manager</option>
                    <option value="Branch Manager">Branch Manager</option>
                    <option value="CSM">CSM</option>
                    <option value="CRM">CRM</option>
                    <option value="CRO">CRO</option>
                    <option value="CSO">CSO</option>
                    <option value="Controller">Controller</option>
                    <option value="Cashier">Cashier</option>
                    <option value="Messenger">Messenger</option>
                  </select>
                </div>

                {userRole === 'District Manager' ? (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">District Scope</label>
                    <input
                      type="text"
                      required
                      value={userDistrict}
                      onChange={(e) => setUserDistrict(e.target.value)}
                      placeholder="Addis Ababa East"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                    />
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Branch Assignment</label>
                    <select
                      required
                      value={userBranchId}
                      onChange={(e) => setUserBranchId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                    >
                      <option value="">-- Select Branch --</option>
                      {branches.map(b => (
                        <option key={b.id} value={b.id}>{b.name} (Code: {b.code})</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="bg-yellow-500/10 border border-yellow-500/20 p-3 rounded-lg text-[10px] text-slate-400 font-mono">
                  Default Password initialized to: <span className="text-yellow-500 font-bold">1234</span> (Forced reset active).
                </div>

                <button
                  type="submit"
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 uppercase tracking-wider font-mono cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Provision Account
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Provisioned Institution Users</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Name / ID</th>
                      <th className="p-4">Role Designation</th>
                      <th className="p-4">Assigned Location</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs">
                    {users.map((u) => {
                      const uBranch = branches.find(b => b.id === u.branchId);
                      const isEditing = editingUserId === u.id;
                      const isSelf = u.id === user.id;

                      if (isEditing) {
                        return (
                          <tr key={u.id} className="bg-slate-800/40">
                            <td className="p-4 space-y-1.5">
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="bg-slate-950 text-white text-xs border border-slate-700 rounded px-2 py-1 w-full outline-none focus:border-yellow-500/60"
                                placeholder="Full Name"
                              />
                              <input
                                type="text"
                                value={editEmail}
                                onChange={(e) => setEditEmail(e.target.value)}
                                className="bg-slate-950 text-white text-xs border border-slate-700 rounded px-2 py-1 w-full outline-none"
                                placeholder="Email"
                              />
                            </td>
                            <td className="p-4">
                              <select
                                value={editRole}
                                onChange={(e) => setEditRole(e.target.value)}
                                className="bg-slate-950 text-white text-xs border border-slate-700 rounded px-2 py-1 w-full outline-none focus:border-yellow-500/60"
                              >
                                <option value="District Manager">District Manager</option>
                                <option value="Branch Manager">Branch Manager</option>
                                <option value="CSM">Customer Service Manager (CSM)</option>
                                <option value="CRM">Customer Relationship Manager (CRM)</option>
                                <option value="CRO">Customer Relationship Officer (CRO)</option>
                                <option value="CSO">Customer Service Officer (CSO)</option>
                                <option value="Controller">Controller</option>
                                <option value="Cashier">Cashier</option>
                                <option value="Messenger">Messenger</option>
                              </select>
                            </td>
                            <td className="p-4 space-y-1.5">
                              {editRole === 'District Manager' ? (
                                <input
                                  type="text"
                                  value={editDistrict}
                                  onChange={(e) => setEditDistrict(e.target.value)}
                                  className="bg-slate-950 text-white text-xs border border-slate-700 rounded px-2 py-1 w-full outline-none focus:border-yellow-500/60"
                                  placeholder="District Name"
                                />
                              ) : (
                                <select
                                  value={editBranchId}
                                  onChange={(e) => setEditBranchId(e.target.value)}
                                  className="bg-slate-950 text-white text-xs border border-slate-700 rounded px-2 py-1 w-full outline-none focus:border-yellow-500/60"
                                >
                                  <option value="">-- Choose Branch --</option>
                                  {branches.map(br => (
                                    <option key={br.id} value={br.id}>{br.name} ({br.code})</option>
                                  ))}
                                </select>
                              )}
                            </td>
                            <td className="p-4 text-slate-400 font-mono text-[10px]">
                              {u.status}
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex gap-1.5 justify-end">
                                <button
                                  onClick={() => handleSaveEditUser(u.id)}
                                  className="bg-green-600 hover:bg-green-500 text-white px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={handleCancelEditUser}
                                  className="bg-slate-700 hover:bg-slate-600 text-white px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={u.id} className="hover:bg-slate-800/30 transition-all">
                          <td className="p-4">
                            <div className="font-bold text-white">{u.name}</div>
                            <div className="text-[10px] text-slate-500 font-mono">@{u.username}</div>
                          </td>
                          <td className="p-4">
                            {isSelf || u.role === 'Super Admin' ? (
                              <span className="font-mono font-bold text-slate-300">{u.role}</span>
                            ) : (
                              <select
                                value={u.role}
                                onChange={async (e) => {
                                  const newRole = e.target.value;
                                  try {
                                    const res = await fetch(`/api/users/${u.id}`, {
                                      method: 'PATCH',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        'Authorization': `Bearer ${token}`
                                      },
                                      body: JSON.stringify({ role: newRole })
                                    });
                                    if (!res.ok) {
                                      const err = await res.json();
                                      throw new Error(err.error);
                                    }
                                    triggerAlert('success', `Updated role of ${u.name} to ${newRole}.`);
                                    fetchBankData();
                                  } catch (err: any) {
                                    triggerAlert('error', err.message);
                                  }
                                }}
                                className="bg-slate-950 text-yellow-500 font-mono text-xs font-bold border border-slate-800 rounded px-2 py-1 outline-none focus:border-yellow-500/60 cursor-pointer"
                              >
                                <option value="District Manager">District Manager</option>
                                <option value="Branch Manager">Branch Manager</option>
                                <option value="CSM">CSM (Manager)</option>
                                <option value="CRM">CRM (Manager)</option>
                                <option value="CRO">CRO (Officer)</option>
                                <option value="CSO">CSO (Officer)</option>
                                <option value="Controller">Controller</option>
                                <option value="Cashier">Cashier</option>
                                <option value="Messenger">Messenger</option>
                              </select>
                            )}
                          </td>
                          <td className="p-4">
                            {isSelf || u.role === 'Super Admin' ? (
                              <span className="text-slate-300">
                                {u.role === 'District Manager' ? `District: ${u.district}` : uBranch ? `${uBranch.name} (${uBranch.code})` : 'Unassigned'}
                              </span>
                            ) : u.role === 'District Manager' ? (
                              <div className="flex items-center gap-1">
                                <span className="text-slate-500 text-[10px] font-mono">Dist:</span>
                                <input
                                  type="text"
                                  defaultValue={u.district || ''}
                                  onBlur={async (e) => {
                                    const val = e.target.value.trim();
                                    if (val === (u.district || '')) return;
                                    try {
                                      const res = await fetch(`/api/users/${u.id}`, {
                                        method: 'PATCH',
                                        headers: {
                                          'Content-Type': 'application/json',
                                          'Authorization': `Bearer ${token}`
                                        },
                                        body: JSON.stringify({ district: val || null })
                                      });
                                      if (!res.ok) {
                                        const err = await res.json();
                                        throw new Error(err.error);
                                      }
                                      triggerAlert('success', `District updated to "${val}" for ${u.name}.`);
                                      fetchBankData();
                                    } catch (err: any) {
                                      triggerAlert('error', err.message);
                                    }
                                  }}
                                  placeholder="District"
                                  className="bg-slate-950 text-yellow-500 font-mono text-xs border border-slate-800 rounded px-2 py-0.5 outline-none focus:border-yellow-500/60 w-28"
                                />
                              </div>
                            ) : (
                              <select
                                value={u.branchId || ''}
                                onChange={async (e) => {
                                  const newBranchId = e.target.value;
                                  try {
                                    const res = await fetch(`/api/users/${u.id}`, {
                                      method: 'PATCH',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        'Authorization': `Bearer ${token}`
                                      },
                                      body: JSON.stringify({ branchId: newBranchId || null })
                                    });
                                    if (!res.ok) {
                                      const err = await res.json();
                                      throw new Error(err.error);
                                    }
                                    triggerAlert('success', `Transferred ${u.name} to new branch.`);
                                    fetchBankData();
                                  } catch (err: any) {
                                    triggerAlert('error', err.message);
                                  }
                                }}
                                className="bg-slate-950 text-yellow-500 font-mono text-xs font-bold border border-slate-800 rounded px-2 py-1 outline-none focus:border-yellow-500/60 cursor-pointer max-w-[160px]"
                              >
                                <option value="">-- Unassigned --</option>
                                {branches.map(br => (
                                  <option key={br.id} value={br.id}>{br.name} ({br.code})</option>
                                ))}
                              </select>
                            )}
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                              u.status === 'active' || !u.status ? 'bg-green-500/10 text-green-400' : u.status === 'blocked' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'
                            }`}>
                              {u.status || 'active'}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex gap-1.5 justify-end flex-wrap max-w-xs ml-auto">
                              <button
                                onClick={() => handleStartEditUser(u)}
                                className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                              >
                                Edit
                              </button>
                              {!isSelf && (
                                <>
                                  <button
                                    onClick={() => handleResetUserPassword(u.id)}
                                    className="bg-yellow-500/10 hover:bg-yellow-500 text-yellow-500 hover:text-black px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                                  >
                                    Reset PW
                                  </button>
                                  {(u.status === 'active' || !u.status) && (
                                    <>
                                      <button
                                        onClick={() => handleUpdateUserStatus(u.id, 'inactive')}
                                        className="bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-black px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                                      >
                                        Deactivate
                                      </button>
                                      <button
                                        onClick={() => handleUpdateUserStatus(u.id, 'blocked')}
                                        className="bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                                      >
                                        Block
                                      </button>
                                    </>
                                  )}
                                  {u.status === 'inactive' && (
                                    <button
                                      onClick={() => handleUpdateUserStatus(u.id, 'active')}
                                      className="bg-green-500/10 hover:bg-green-500 text-green-400 hover:text-black px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                                    >
                                      Activate
                                    </button>
                                  )}
                                  {u.status === 'blocked' && (
                                    <button
                                      onClick={() => handleUpdateUserStatus(u.id, 'active')}
                                      className="bg-green-500/10 hover:bg-green-500 text-green-400 hover:text-black px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                                    >
                                      Unblock
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MANAGE BRANCHES */}
        {activeTab === 'branches' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl h-fit">
              <h3 className="text-lg font-bold text-white mb-4">Register Branch</h3>
              <form onSubmit={handleCreateBranch} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Branch Name</label>
                  <input
                    type="text"
                    required
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    placeholder="Finfinnee Branch"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Branch Code (Max 4 Digits)</label>
                  <input
                    type="text"
                    required
                    value={branchCode}
                    onChange={(e) => setBranchCode(e.target.value)}
                    placeholder="0025"
                    maxLength={4}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">District Category</label>
                  <input
                    type="text"
                    required
                    value={branchDistrict}
                    onChange={(e) => setBranchDistrict(e.target.value)}
                    placeholder="Addis Ababa East"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 uppercase tracking-wider font-mono cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Create Branch
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Registered Branches</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Branch Code</th>
                      <th className="p-4">Branch Name</th>
                      <th className="p-4">District</th>
                      <th className="p-4">Registered On</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs">
                    {branches.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-800/30 transition-all">
                        <td className="p-4 font-mono font-bold text-yellow-500">{b.code}</td>
                        <td className="p-4 font-semibold text-white">{b.name}</td>
                        <td className="p-4">{b.district}</td>
                        <td className="p-4">{new Date(b.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {branches.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-slate-500">No branches registered.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: AUDIT LOGS */}
        {activeTab === 'audit' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">Secure Bank Activity Audit Trails</h3>
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {auditLogs.map((log) => (
                <div key={log.id} className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="bg-yellow-500/10 text-yellow-500 font-mono font-bold text-[10px] px-2 py-0.5 rounded uppercase tracking-wider">
                        {log.action}
                      </span>
                      <span className="text-slate-400 text-xs font-bold">{log.userName} ({log.userRole})</span>
                    </div>
                    <p className="text-slate-300 text-xs mt-1 leading-relaxed">{log.details}</p>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono shrink-0">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
              {auditLogs.length === 0 && (
                <div className="text-center text-slate-500 py-10">No activity logged in this session.</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
