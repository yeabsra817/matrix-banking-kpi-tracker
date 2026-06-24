/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Building2, UserPlus, FilePlus, Settings, Activity, Plus, Check, Search, Trash2, Edit3, Save } from 'lucide-react';
import { Bank, User, KpiConfig, LandingPageSettings } from '../../types';
import SystemDiagnostics from '../SystemDiagnostics';

interface SuperAdminDashboardProps {
  token: string;
  user: User;
}

export default function SuperAdminDashboard({ token, user }: SuperAdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'banks' | 'users' | 'kpis' | 'landing' | 'diagnostics'>('banks');
  const [banks, setBanks] = useState<Bank[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [kpis, setKpis] = useState<KpiConfig[]>([]);
  const [landingSettings, setLandingSettings] = useState<LandingPageSettings | null>(null);

  // Form states
  const [bankName, setBankName] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [bankType, setBankType] = useState<'Bank' | 'Microfinance Institution' | 'Credit & Saving Association'>('Bank');
  
  // User editing states
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editBranchId, setEditBranchId] = useState('');
  const [editDistrict, setEditDistrict] = useState('');

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [userRole, setUserRole] = useState('Bank Admin');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userBankId, setUserBankId] = useState('');
  const [userDistrict, setUserDistrict] = useState('');
  const [userBranchId, setUserBranchId] = useState('');

  const [kpiName, setKpiName] = useState('');
  const [kpiDesc, setKpiDesc] = useState('');
  const [kpiCategory, setKpiCategory] = useState<'Mobile Banking' | 'Card Banking' | 'QR Banking' | 'Deposit' | 'Account' | 'Custom'>('Custom');
  const [kpiType, setKpiType] = useState<'Conventional' | 'IFB' | 'Both'>('Both');
  const [kpiUnit, setKpiUnit] = useState('Count');
  const [kpiBankId, setKpiBankId] = useState('');

  const [slogan, setSlogan] = useState('');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSub, setHeroSub] = useState('');

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [branches, setBranches] = useState<any[]>([]);

  const fetchInitialData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [banksRes, usersRes, kpisRes, landingRes, branchesRes] = await Promise.all([
        fetch('/api/banks', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/kpi-configs', { headers }),
        fetch('/api/landing-page'),
        fetch('/api/branches', { headers })
      ]);

      if (banksRes.ok) setBanks(await banksRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
      if (kpisRes.ok) setKpis(await kpisRes.json());
      if (branchesRes.ok) setBranches(await branchesRes.json());
      
      if (landingRes.ok) {
        const landingData = await landingRes.json();
        setLandingSettings(landingData);
        setSlogan(landingData.slogan);
        setHeroTitle(landingData.heroTitle);
        setHeroSub(landingData.heroSub);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchInitialData();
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

  const handleCreateBank = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/banks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: bankName, code: bankCode, type: bankType })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setBanks([...banks, data]);
      setBankName('');
      setBankCode('');
      setBankType('Bank');
      triggerAlert('success', `Institution "${data.name}" successfully registered!`);
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleUpdateBankStatus = async (bankId: string, status: string) => {
    try {
      const res = await fetch(`/api/banks/${bankId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setBanks(banks.map(b => b.id === bankId ? data : b));
      triggerAlert('success', `Institution status successfully updated to ${status}!`);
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setUsers(users.map(u => u.id === userId ? data : u));
      triggerAlert('success', `User status updated to ${status}!`);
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      triggerAlert('success', data.message || 'Password successfully reset to 1234!');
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setUsers(users.map(u => u.id === userId ? data : u));
      setEditingUserId(null);
      triggerAlert('success', 'User details successfully updated!');
    } catch (err: any) {
      triggerAlert('error', err.message);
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
        password: userPassword || '1234',
        bankId: userBankId,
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
      setUserPassword('');
      setUserBankId('');
      setUserDistrict('');
      setUserBranchId('');
      triggerAlert('success', `User "${data.name}" created with password role ${data.role}`);
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleCreateKpi = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/kpi-configs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: kpiName,
          description: kpiDesc,
          category: kpiCategory,
          type: kpiType,
          unit: kpiUnit,
          bankId: kpiBankId
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setKpis([...kpis, data]);
      setKpiName('');
      setKpiDesc('');
      setKpiBankId('');
      triggerAlert('success', `Custom KPI "${data.name}" successfully created!`);
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleUpdateLanding = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/landing-page', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          slogan,
          heroTitle,
          heroSub,
          features: landingSettings?.features || []
        })
      });
      const data = await res.ok ? await res.json() : null;
      if (!res.ok) throw new Error('Failed to update landing page.');

      setLandingSettings(data);
      triggerAlert('success', 'Public Fintech Landing Page custom slogan parameters updated!');
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  return (
    <div id="sa-dashboard" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* HEADER BANNER */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-yellow-500 font-mono text-xs uppercase tracking-wider font-bold">Root Platform Control</span>
          <h2 className="text-2xl font-extrabold text-white mt-1">Super Admin Management Center</h2>
          <p className="text-slate-400 text-sm mt-1">
            Registered as <span className="text-yellow-500 font-bold">{user.email}</span>. Data isolation boundaries are 100% active.
          </p>
        </div>
        <div className="bg-yellow-500/10 border border-yellow-500/30 px-4 py-2 rounded-xl text-yellow-500 text-xs font-mono">
          STRICT RESTRICTION: Platform metrics viewing disabled.
        </div>
      </div>

      {/* ALERTS */}
      {successMsg && (
        <div id="sa-success" className="bg-green-500/10 border border-green-500/30 text-green-400 p-4 rounded-xl text-sm mb-6 flex items-start gap-3">
          <Check className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div id="sa-error" className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm mb-6 flex items-start gap-3">
          <Trash2 className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TAB NAVIGATION */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 mb-8">
        <button
          id="tab-banks"
          onClick={() => setActiveTab('banks')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'banks' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Building2 className="h-4 w-4" /> Institutions
        </button>
        <button
          id="tab-users"
          onClick={() => setActiveTab('users')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'users' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <UserPlus className="h-4 w-4" /> Platform Users
        </button>
        <button
          id="tab-kpis"
          onClick={() => setActiveTab('kpis')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'kpis' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <FilePlus className="h-4 w-4" /> Custom KPIs
        </button>
        <button
          id="tab-landing"
          onClick={() => setActiveTab('landing')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'landing' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Settings className="h-4 w-4" /> Public Slogan
        </button>
        <button
          id="tab-diagnostics"
          onClick={() => setActiveTab('diagnostics')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'diagnostics' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Activity className="h-4 w-4" /> Diagnostics
        </button>
      </div>

      {/* VIEWPORT AREA */}
      <div className="space-y-8">
        {/* TAB 1: INSTITUTIONS / BANKS */}
        {activeTab === 'banks' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl h-fit">
              <h3 className="text-lg font-bold text-white mb-4">Register New Bank/MFI</h3>
              <form onSubmit={handleCreateBank} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Institution Name</label>
                  <input
                    id="new-bank-name"
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="Commercial Bank of Ethiopia"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Unique Bank Code (e.g. CBE)</label>
                  <input
                    id="new-bank-code"
                    type="text"
                    required
                    value={bankCode}
                    onChange={(e) => setBankCode(e.target.value)}
                    placeholder="CBE"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Institution Type</label>
                  <select
                    id="new-bank-type"
                    required
                    value={bankType}
                    onChange={(e) => setBankType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="Bank">Bank</option>
                    <option value="Microfinance Institution">Microfinance Institution</option>
                    <option value="Credit & Saving Association">Credit & Saving Association</option>
                  </select>
                </div>
                <button
                  id="submit-bank-btn"
                  type="submit"
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 transition-all uppercase tracking-wider font-mono cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Register Institution
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Registered Institutions</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Bank Name</th>
                      <th className="p-4">Code</th>
                      <th className="p-4">Type</th>
                      <th className="p-4">Registered</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {banks.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-800/30 transition-all">
                        <td className="p-4 font-semibold text-white">{b.name}</td>
                        <td className="p-4 font-mono font-bold text-yellow-500">{b.code}</td>
                        <td className="p-4 text-xs font-semibold text-slate-300">{b.type || 'Bank'}</td>
                        <td className="p-4 text-xs">{new Date(b.createdAt).toLocaleDateString()}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                            b.status === 'active' || !b.status ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                          }`}>
                            {b.status || 'active'}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex gap-1.5 flex-wrap">
                            {(b.status === 'inactive' || b.status === 'blocked') && (
                              <button
                                onClick={() => handleUpdateBankStatus(b.id, 'active')}
                                className="bg-green-600/20 hover:bg-green-600 text-green-400 hover:text-white px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                              >
                                Activate
                              </button>
                            )}
                            {(b.status === 'active' || !b.status) && (
                              <button
                                onClick={() => handleUpdateBankStatus(b.id, 'inactive')}
                                className="bg-amber-600/20 hover:bg-amber-600 text-amber-400 hover:text-white px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                              >
                                Deactivate
                              </button>
                            )}
                            {b.status !== 'blocked' && (
                              <button
                                onClick={() => handleUpdateBankStatus(b.id, 'blocked')}
                                className="bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
                              >
                                Block
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {banks.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-slate-500">No institutions registered yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PLATFORM USERS */}
        {activeTab === 'users' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl h-fit">
              <h3 className="text-lg font-bold text-white mb-4">Provision Account</h3>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Username (Standard Users)</label>
                  <input
                    id="new-user-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="bole_csm"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Full Name</label>
                  <input
                    id="new-user-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dawit Alene"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Email Address</label>
                  <input
                    id="new-user-email"
                    type="email"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    placeholder="dawit@cbe.com.et"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Role</label>
                    <select
                      id="new-user-role"
                      value={userRole}
                      onChange={(e) => {
                        setUserRole(e.target.value);
                        // Reset sub-parameters
                        setUserBranchId('');
                        setUserDistrict('');
                      }}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                    >
                      <option value="Super Admin">Super Admin</option>
                      <option value="Bank Admin">Bank Admin</option>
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
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Initial Password</label>
                    <input
                      id="new-user-pw"
                      type="text"
                      value={userPassword}
                      onChange={(e) => setUserPassword(e.target.value)}
                      placeholder="Default: 1234"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                    />
                  </div>
                </div>

                {userRole !== 'Super Admin' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Institution / Bank</label>
                    <select
                      id="new-user-bank"
                      required
                      value={userBankId}
                      onChange={(e) => setUserBankId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                    >
                      <option value="">-- Choose Bank --</option>
                      {banks.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {userRole === 'District Manager' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Assigned District Name</label>
                    <input
                      id="new-user-district"
                      type="text"
                      required
                      value={userDistrict}
                      onChange={(e) => setUserDistrict(e.target.value)}
                      placeholder="Addis Ababa East"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                    />
                  </div>
                )}

                {['Branch Manager', 'CSM', 'CRM', 'CRO', 'CSO', 'Controller', 'Cashier', 'Messenger'].includes(userRole) && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Assigned Branch Location</label>
                    <select
                      id="new-user-branch"
                      required
                      value={userBranchId}
                      onChange={(e) => setUserBranchId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                    >
                      <option value="">-- Choose Branch --</option>
                      {branches
                        .filter(br => !userBankId || br.bankId === userBankId)
                        .map(br => (
                          <option key={br.id} value={br.id}>
                            {br.name} (Code: {br.code})
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <button
                  id="submit-user-btn"
                  type="submit"
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 transition-all uppercase tracking-wider font-mono cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Create User
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Authorized Portal Users</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Name / ID</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Institution</th>
                      <th className="p-4">Assignment Scope</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs">
                    {users.map((u) => {
                      const userBank = banks.find(b => b.id === u.bankId);
                      const userBranch = branches.find(br => br.id === u.branchId);
                      const isEditing = editingUserId === u.id;
                      const isSuperAdmin = u.role === 'Super Admin';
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
                                className="bg-slate-950 text-white text-xs border border-slate-700 rounded px-2 py-1 w-full outline-none focus:border-yellow-500/60"
                                placeholder="Email"
                              />
                            </td>
                            <td className="p-4">
                              <select
                                value={editRole}
                                onChange={(e) => setEditRole(e.target.value)}
                                className="bg-slate-950 text-white text-xs border border-slate-700 rounded px-2 py-1 w-full outline-none focus:border-yellow-500/60"
                              >
                                <option value="Super Admin">Super Admin</option>
                                <option value="Bank Admin">Bank Admin (Director)</option>
                                <option value="District Manager">District Manager</option>
                                <option value="Branch Manager">Branch Manager</option>
                                <option value="CSM">Customer Service Manager</option>
                                <option value="CRM">Customer Relationship Manager</option>
                                <option value="CRO">Customer Relationship Officer</option>
                                <option value="CSO">Customer Service Officer</option>
                                <option value="Controller">Controller</option>
                                <option value="Cashier">Cashier</option>
                                <option value="Messenger">Messenger</option>
                              </select>
                            </td>
                            <td className="p-4 font-mono font-bold text-yellow-500">
                              {userBank ? userBank.code : 'ROOT'}
                            </td>
                            <td className="p-4 space-y-1.5">
                              {editRole === 'District Manager' && (
                                <input
                                  type="text"
                                  value={editDistrict}
                                  onChange={(e) => setEditDistrict(e.target.value)}
                                  className="bg-slate-950 text-white text-xs border border-slate-700 rounded px-2 py-1 w-full outline-none focus:border-yellow-500/60"
                                  placeholder="District Name"
                                />
                              )}
                              {['Branch Manager', 'CSM', 'CRM', 'CRO', 'CSO', 'Controller', 'Cashier', 'Messenger'].includes(editRole) && (
                                <select
                                  value={editBranchId}
                                  onChange={(e) => setEditBranchId(e.target.value)}
                                  className="bg-slate-950 text-white text-xs border border-slate-700 rounded px-2 py-1 w-full outline-none focus:border-yellow-500/60"
                                >
                                  <option value="">-- Choose Branch --</option>
                                  {branches
                                    .filter(br => !u.bankId || br.bankId === u.bankId)
                                    .map(br => (
                                      <option key={br.id} value={br.id}>{br.name} ({br.code})</option>
                                    ))}
                                </select>
                              )}
                              {editRole !== 'District Manager' && !['Branch Manager', 'CSM', 'CRM', 'CRO', 'CSO', 'Controller', 'Cashier', 'Messenger'].includes(editRole) && (
                                <span className="text-slate-500 italic">No scope required</span>
                              )}
                            </td>
                            <td className="p-4">
                              <span className="text-slate-400 font-mono text-[10px]">{u.status}</span>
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
                            <div className="text-[10px] text-slate-500 font-mono">
                              {u.role === 'Super Admin' ? u.email : `@${u.username}`}
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="bg-slate-950 text-slate-300 border border-slate-850 px-2 py-0.5 rounded font-bold text-[10px]">
                              {u.role}
                            </span>
                          </td>
                          <td className="p-4 font-mono font-bold text-yellow-500">
                            {userBank ? userBank.code : 'ROOT'}
                          </td>
                          <td className="p-4">
                            {u.role === 'District Manager' && `District: ${u.district}`}
                            {userBranch && `Branch: ${userBranch.name} (${userBranch.code})`}
                            {!u.district && !u.branchId && 'System Wide'}
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                              u.status === 'active' || !u.status ? 'bg-green-500/10 text-green-400' : u.status === 'blocked' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'
                            }`}>
                              {u.status || 'active'}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            {(!isSuperAdmin || isSelf) ? (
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
                                          className="bg-red-500/10 hover:bg-red-600 text-red-450 hover:text-white px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer"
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
                            ) : (
                              <span className="text-slate-600 font-mono text-[10px]">Protected</span>
                            )}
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

        {/* TAB 3: CUSTOM KPIs */}
        {activeTab === 'kpis' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl h-fit">
              <h3 className="text-lg font-bold text-white mb-4">Create Scoped Custom KPI</h3>
              <p className="text-slate-400 text-xs mb-4">
                Note: Standard default KPIs are built-in. Use this to design specialized scoped custom KPIs per bank.
              </p>
              <form onSubmit={handleCreateKpi} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Target Bank/Institution</label>
                  <select
                    id="new-kpi-bank"
                    required
                    value={kpiBankId}
                    onChange={(e) => setKpiBankId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="">-- Choose Bank --</option>
                    {banks.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">KPI Name</label>
                  <input
                    id="new-kpi-name"
                    type="text"
                    required
                    value={kpiName}
                    onChange={(e) => setKpiName(e.target.value)}
                    placeholder="e.g. Agent Banking registrations"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Description</label>
                  <textarea
                    id="new-kpi-desc"
                    value={kpiDesc}
                    onChange={(e) => setKpiDesc(e.target.value)}
                    placeholder="Details about tracking agent onboarding..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none h-20"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Category Linkage</label>
                    <select
                      id="new-kpi-cat"
                      value={kpiCategory}
                      onChange={(e) => setKpiCategory(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                    >
                      <option value="Mobile Banking">Mobile Banking</option>
                      <option value="Card Banking">Card Banking</option>
                      <option value="QR Banking">QR Banking</option>
                      <option value="Deposit">Deposit</option>
                      <option value="Account">Account</option>
                      <option value="Custom">Custom</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Banking Type</label>
                    <select
                      id="new-kpi-type"
                      value={kpiType}
                      onChange={(e) => setKpiType(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                    >
                      <option value="Conventional">Conventional</option>
                      <option value="IFB">Interest-Free (IFB)</option>
                      <option value="Both">Both Types</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Measurement Unit</label>
                  <input
                    id="new-kpi-unit"
                    type="text"
                    required
                    value={kpiUnit}
                    onChange={(e) => setKpiUnit(e.target.value)}
                    placeholder="Count / Amount (ETB) / Users"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>

                <button
                  id="submit-kpi-btn"
                  type="submit"
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 transition-all uppercase tracking-wider font-mono cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Save Custom KPI
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Configured KPIs Catalog</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">KPI Parameter</th>
                      <th className="p-4">Scope</th>
                      <th className="p-4">Type Link</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Unit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs">
                    {kpis.map((k) => {
                      const kBank = banks.find(b => b.id === k.bankId);
                      return (
                        <tr key={k.id} className="hover:bg-slate-800/30 transition-all">
                          <td className="p-4 font-semibold text-white">
                            <div>{k.name}</div>
                            <div className="text-[10px] text-slate-500">{k.description}</div>
                          </td>
                          <td className="p-4 font-mono font-bold">
                            {k.bankId === null ? (
                              <span className="text-green-400">Global Default</span>
                            ) : (
                              <span className="text-yellow-500">Scoped: {kBank ? kBank.code : 'Unknown'}</span>
                            )}
                          </td>
                          <td className="p-4">{k.type}</td>
                          <td className="p-4 font-mono text-[10px] uppercase tracking-wider">{k.category}</td>
                          <td className="p-4 font-mono">{k.unit}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: LANDING PAGE CUSTOMIZATION */}
        {activeTab === 'landing' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-3xl">
            <h3 className="text-xl font-bold text-white mb-2">Customize Public Fintech Slogan</h3>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              Edit the text blocks visible to standard portal visitors. Slogan must contain the non-negotiable text parameter.
            </p>
            <form onSubmit={handleUpdateLanding} className="space-y-6">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Branding Slogan (Strictly Required Parameter)</label>
                <input
                  id="landing-slogan"
                  type="text"
                  required
                  value={slogan}
                  onChange={(e) => setSlogan(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2.5 text-sm text-white font-semibold outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Hero Title</label>
                <input
                  id="landing-title"
                  type="text"
                  required
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Hero Sub-description</label>
                <textarea
                  id="landing-subtitle"
                  required
                  value={heroSub}
                  onChange={(e) => setHeroSub(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2.5 text-sm text-white outline-none h-24"
                />
              </div>

              <button
                id="save-landing-btn"
                type="submit"
                className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-6 py-3 rounded-lg text-xs flex items-center justify-center gap-2 uppercase font-mono tracking-wider transition-all cursor-pointer"
              >
                <Save className="h-4 w-4" /> Save Slogan and Content
              </button>
            </form>
          </div>
        )}

        {/* TAB 5: DIAGNOSTICS & SELF-HEALING */}
        {activeTab === 'diagnostics' && (
          <SystemDiagnostics token={token} />
        )}
      </div>
    </div>
  );
}
