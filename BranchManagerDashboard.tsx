/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Target, Users, CheckCircle2, XCircle, ArrowRight, Save, Plus, HelpCircle, FileCheck, RefreshCw } from 'lucide-react';
import { User, KpiConfig, BranchTarget, StaffTarget, KpiSubmission } from '../../types';

interface BranchManagerDashboardProps {
  token: string;
  user: User;
}

export default function BranchManagerDashboard({ token, user }: BranchManagerDashboardProps) {
  const [activeTab, setActiveTab] = useState<'analytics' | 'targets' | 'approvals' | 'staff'>('analytics');
  
  const [analytics, setAnalytics] = useState<any>(null);
  const [submissions, setSubmissions] = useState<KpiSubmission[]>([]);
  const [staffTargets, setStaffTargets] = useState<StaffTarget[]>([]);
  const [branchTargets, setBranchTargets] = useState<BranchTarget[]>([]);
  const [kpis, setKpis] = useState<KpiConfig[]>([]);
  const [branchStaff, setBranchStaff] = useState<User[]>([]);

  // Staff creation form states
  const [staffUsername, setStaffUsername] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<'CSM' | 'CRM' | 'CRO' | 'CSO' | 'Controller' | 'Cashier' | 'Messenger'>('CSO');

  // Target config states
  const [selectedKpiId, setSelectedKpiId] = useState('');
  const [annualTargetVal, setAnnualTargetVal] = useState<number>(0);
  
  // Cascading states
  const [cascadeKpiId, setCascadeKpiId] = useState('');
  const [allocations, setAllocations] = useState<Record<string, number>>({});

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Inline rejection state to avoid sandboxed iframe window.prompt blocks
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  const fetchBranchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [analyticsRes, subsRes, stRes, btRes, kpisRes, staffRes] = await Promise.all([
        fetch('/api/analytics', { headers }),
        fetch('/api/submissions', { headers }),
        fetch('/api/targets/staff', { headers }),
        fetch('/api/targets/branch', { headers }),
        fetch('/api/kpi-configs', { headers }),
        fetch('/api/users', { headers })
      ]);

      if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
      if (subsRes.ok) setSubmissions(await subsRes.json());
      if (stRes.ok) setStaffTargets(await stRes.json());
      if (btRes.ok) setBranchTargets(await btRes.ok ? await btRes.json() : []);
      if (kpisRes.ok) {
        const kList = await kpisRes.json();
        setKpis(kList);
        if (kList.length > 0 && !selectedKpiId) {
          setSelectedKpiId(kList[0].id);
          setCascadeKpiId(kList[0].id);
        }
      }
      if (staffRes.ok) {
        const uList = await staffRes.json();
        const staffOnly = uList.filter((u: any) => u.branchId === user.branchId && u.role !== 'Branch Manager');
        setBranchStaff(staffOnly);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchBranchData();
  }, [selectedKpiId, cascadeKpiId]);

  // Load existing target or allocation whenever selector changes
  useEffect(() => {
    if (selectedKpiId) {
      const existing = branchTargets.find(t => t.kpiId === selectedKpiId && t.year === 2026);
      setAnnualTargetVal(existing ? existing.annualTarget : 0);
    }
  }, [selectedKpiId, branchTargets]);

  useEffect(() => {
    if (cascadeKpiId) {
      const currentKpiAllocations: Record<string, number> = {};
      branchStaff.forEach(st => {
        const existing = staffTargets.find(t => t.staffId === st.id && t.kpiId === cascadeKpiId && t.year === 2026);
        currentKpiAllocations[st.id] = existing ? existing.targetValue : 0;
      });
      setAllocations(currentKpiAllocations);
    }
  }, [cascadeKpiId, staffTargets, branchStaff]);

  const triggerAlert = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 3500);
    } else {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 4500);
    }
  };

  const handleSetBranchTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/targets/branch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          kpiId: selectedKpiId,
          year: 2026,
          annualTarget: annualTargetVal
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      triggerAlert('success', `Branch target configured for KPI! Please cascade this target to staff next.`);
      fetchBranchData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCascadeTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/targets/staff/cascade', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          kpiId: cascadeKpiId,
          year: 2026,
          allocations
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Failed to cascade target.');
      }

      triggerAlert('success', `Allocations mathematically validated! Staff target metrics cascaded successfully.`);
      fetchBranchData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const res = await fetch(`/api/submissions/${id}/approve`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not approve submission.');
      }
      
      triggerAlert('success', 'KPI Achievement submission approved and committed.');
      fetchBranchData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleReject = async (id: string, reason: string) => {
    try {
      const res = await fetch(`/api/submissions/${id}/reject`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ notes: reason.trim() || 'Rejected by Branch Manager.' })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not reject submission.');
      }

      triggerAlert('success', 'Submission flagged as rejected.');
      setRejectingId(null);
      setRejectReason('');
      fetchBranchData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        username: staffUsername,
        name: staffName,
        email: staffEmail,
        role: staffRole,
        bankId: user.bankId,
        branchId: user.branchId
      };
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      triggerAlert('success', `Staff member @${staffUsername} successfully provisioned!`);
      setStaffUsername('');
      setStaffName('');
      setStaffEmail('');
      setStaffRole('CSO');
      fetchBranchData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleResetStaffPassword = async (userId: string) => {
    if (!window.confirm('Are you sure you want to reset this staff member\'s password to "1234"?')) return;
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
      triggerAlert('success', data.message || 'Password reset successfully to 1234!');
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleUpdateStaffRole = async (userId: string, newRole: string) => {
    try {
      const res = await fetch(`/api/users/${userId}`, {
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
      triggerAlert('success', `Staff member's position updated to ${newRole} successfully.`);
      fetchBranchData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const getKpiName = (kId: string) => {
    return kpis.find(k => k.id === kId)?.name || kId;
  };

  const activeBranchTarget = branchTargets.find(t => t.kpiId === cascadeKpiId && t.year === 2026)?.annualTarget || 0;
  const currentAllocationSum = Object.values(allocations).reduce((sum: number, v: number) => sum + v, 0);

  return (
    <div id="bm-dashboard" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* HEADER BANNER */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-yellow-500 font-mono text-xs uppercase tracking-wider font-bold">Branch Management Area</span>
          <h2 className="text-2xl font-extrabold text-white mt-1">Branch Manager Panel</h2>
          <p className="text-slate-400 text-sm mt-1">
            Approving frontline metrics, managing annual targets, and validating cascaded staff allocations.
          </p>
        </div>
        <div className="bg-slate-950 border border-slate-850 px-4 py-2.5 rounded-xl text-yellow-500 text-xs font-mono">
          Pending Approval: <span className="font-bold text-white text-sm">{submissions.filter(s => s.status === 'pending').length}</span>
        </div>
      </div>

      {/* ALERTS */}
      {successMsg && (
        <div className="bg-green-500/10 border border-green-500/30 text-green-400 p-4 rounded-xl text-sm mb-6 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm mb-6 flex items-start gap-3 animate-pulse">
          <XCircle className="h-5 w-5 shrink-0 animate-bounce" />
          <div>
            <span className="font-bold block uppercase tracking-wider text-xs">Validation Discrepancy</span>
            <span>{errorMsg}</span>
          </div>
        </div>
      )}

      {/* DASHBOARD TABS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 mb-8">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'analytics' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <FileCheck className="h-4 w-4" /> Branch Performance
        </button>
        <button
          onClick={() => setActiveTab('targets')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'targets' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Target className="h-4 w-4" /> Cascading Targets
        </button>
        <button
          onClick={() => setActiveTab('approvals')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'approvals' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Users className="h-4 w-4" /> Submission Approvals
        </button>
        <button
          onClick={() => setActiveTab('staff')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'staff' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Users className="h-4 w-4" /> Manage Staff
        </button>
      </div>

      {/* VIEWPORT CONTROLLER */}
      <div className="space-y-8">
        {/* TAB 1: BRANCH PERFORMANCE */}
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-8 animate-fade-in">
            {/* KPI Performance Metrics */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono mb-4">
                Approved Branch Achievements Progress (2026)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {analytics.summary?.map((metric: any) => (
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
                          <div className="text-[10px] text-slate-500 uppercase font-mono tracking-wider">Approved Actual</div>
                          <div className="text-xl font-bold text-white mt-0.5">
                            {metric.actualValue.toLocaleString()} <span className="text-xs font-normal text-slate-400">{metric.kpi.unit}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 uppercase font-mono tracking-wider">Branch Target</div>
                          <div className="text-xl font-bold text-slate-300 mt-0.5">
                            {metric.targetValue.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      {/* Math Progress Bar */}
                      <div>
                        <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
                          <span>Completion Rate</span>
                          <span className="font-bold text-yellow-500">{metric.performancePercent.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden mt-1 border border-slate-850">
                          <div
                            className="bg-yellow-500 h-full rounded-full transition-all"
                            style={{ width: `${Math.min(100, metric.performancePercent)}%` }}
                          />
                        </div>
                      </div>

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

            {/* Staff Rankings inside branch */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Branch Frontline Staff Ranking List</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Rank #</th>
                      <th className="p-4">Staff Member</th>
                      <th className="p-4">Role Placement</th>
                      <th className="p-4">Achievement %</th>
                      <th className="p-4">Completion Progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs">
                    {analytics.staffRankings?.map((st: any, i: number) => (
                      <tr key={st.staffId} className="hover:bg-slate-800/30 transition-all">
                        <td className="p-4 font-bold text-yellow-500">#{i + 1}</td>
                        <td className="p-4 font-bold text-white">{st.staffName}</td>
                        <td className="p-4 font-mono font-semibold">{st.staffRole}</td>
                        <td className="p-4 font-mono font-bold text-white">
                          {st.overallPerformance.toFixed(1)}%
                        </td>
                        <td className="p-4">
                          <div className="w-36 bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-850">
                            <div
                              className="bg-yellow-500 h-full rounded-full"
                              style={{ width: `${Math.min(100, st.overallPerformance)}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                    {(!analytics.staffRankings || analytics.staffRankings.length === 0) && (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-slate-500">No staff rankings registered inside this branch.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TARGET CASCADE ENGINE */}
        {activeTab === 'targets' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* 1. Branch Annual Targets setting */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-2">Set Branch Annual Targets</h3>
              <p className="text-slate-400 text-xs mb-6">
                Establish the absolute annual performance milestone for your branch.
              </p>
              <form onSubmit={handleSetBranchTarget} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Select KPI Parameter</label>
                  <select
                    value={selectedKpiId}
                    onChange={(e) => setSelectedKpiId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  >
                    {kpis.map(k => (
                      <option key={k.id} value={k.id}>{k.name} ({k.category})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Annual Target Metric</label>
                  <input
                    type="number"
                    required
                    value={annualTargetVal}
                    onChange={(e) => setAnnualTargetVal(Number(e.target.value))}
                    placeholder="e.g. 500"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-5 py-2 rounded-lg text-xs font-mono uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="h-4 w-4" /> Save Branch Target
                </button>
              </form>
            </div>

            {/* 2. Cascading individual Staff Allocations */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-2">Cascade Targets to Staff</h3>
              <p className="text-slate-400 text-xs mb-6">
                Distribute targets individually. Math rule: Total allocations must sum exactly to set branch target.
              </p>
              <form onSubmit={handleCascadeTargets} className="space-y-5">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Select KPI Parameter</label>
                  <select
                    value={cascadeKpiId}
                    onChange={(e) => setCascadeKpiId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  >
                    {kpis.map(k => (
                      <option key={k.id} value={k.id}>{k.name}</option>
                    ))}
                  </select>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex items-center justify-between text-xs font-mono">
                  <div>
                    <span className="text-slate-500">Branch Target:</span>{' '}
                    <span className="text-white font-bold">{activeBranchTarget}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Current Allocations Sum:</span>{' '}
                    <span className={`${
                      Math.abs(Number(currentAllocationSum) - Number(activeBranchTarget)) < 0.01 ? 'text-green-400' : 'text-red-400'
                    } font-bold`}>
                      {currentAllocationSum}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 max-h-[220px] overflow-y-auto pr-2">
                  {branchStaff.map(st => (
                    <div key={st.id} className="flex items-center justify-between gap-4 p-2 bg-slate-950/40 rounded-lg border border-slate-850">
                      <div>
                        <div className="text-xs font-bold text-white">{st.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{st.role}</div>
                      </div>
                      <input
                        type="number"
                        value={allocations[st.id] || 0}
                        onChange={(e) => setAllocations({
                          ...allocations,
                          [st.id]: Number(e.target.value || 0)
                        })}
                        className="bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-1.5 text-xs text-white text-right outline-none w-28 font-mono"
                      />
                    </div>
                  ))}
                  {branchStaff.length === 0 && (
                    <p className="text-slate-500 text-xs text-center py-4">No staff members in branch directory.</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || branchStaff.length === 0}
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2.5 rounded-lg text-xs font-mono uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" /> Validate & Cascade targets
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 3: SUBMISSION APPROVALS WORKFLOW */}
        {activeTab === 'approvals' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">Pending Frontline KPI Submissions</h3>
            <div className="space-y-4">
              {submissions.filter(s => s.status === 'pending').map((sub) => (
                <div key={sub.id} className="bg-slate-950 p-5 rounded-xl border border-slate-850 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-white text-sm">{sub.staffName}</span>
                      <span className="bg-slate-850 text-slate-400 font-mono text-[9px] font-bold px-2 py-0.5 rounded uppercase">
                        {sub.staffRole}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300">
                      Submitted <span className="text-yellow-500 font-bold">{sub.value.toLocaleString()}</span> for{' '}
                      <span className="font-bold">{getKpiName(sub.kpiId)}</span>
                    </div>
                    {sub.notes && (
                      <p className="text-slate-500 text-[11px] bg-slate-900/60 px-3 py-1.5 rounded border border-slate-850 max-w-xl">
                        Notes: {sub.notes}
                      </p>
                    )}
                    <div className="text-[10px] text-slate-500 font-mono">Date: {sub.date}</div>
                  </div>

                  {rejectingId === sub.id ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                      <input
                        type="text"
                        placeholder="Reason for rejection..."
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        className="bg-slate-950 border border-red-500/30 focus:border-red-500 rounded-lg px-3 py-1.5 text-xs text-white outline-none w-full sm:w-48 placeholder-slate-500"
                        autoFocus
                      />
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleReject(sub.id, rejectReason)}
                          className="bg-red-500 hover:bg-red-600 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason('');
                          }}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          setRejectingId(sub.id);
                          setRejectReason('');
                        }}
                        className="bg-red-500/15 hover:bg-red-500/25 text-red-400 font-bold text-xs px-4 py-2 rounded-lg border border-red-500/30 transition-all cursor-pointer"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => handleApprove(sub.id)}
                        className="bg-green-500/15 hover:bg-green-500/25 text-green-400 font-bold text-xs px-4 py-2 rounded-lg border border-green-500/30 transition-all cursor-pointer"
                      >
                        Approve & Commit
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {submissions.filter(s => s.status === 'pending').length === 0 && (
                <div className="text-center py-12 bg-slate-950/20 rounded-xl border border-dashed border-slate-800 text-slate-500 text-sm">
                  Zero pending daily achievement submissions. Excellent work!
                </div>
              )}
            </div>

            {/* Past approved log list */}
            {submissions.filter(s => s.status !== 'pending').length > 0 && (
              <div className="mt-10">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono mb-4">
                  Reviewed Submissions History
                </h4>
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-2">
                  {submissions.filter(s => s.status !== 'pending').map((sub) => (
                    <div key={sub.id} className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-300">{sub.staffName}</span>
                          <span className="text-slate-500 font-mono">({sub.staffRole})</span>
                        </div>
                        <p className="text-slate-400 mt-0.5">
                          Submitted {sub.value.toLocaleString()} for {getKpiName(sub.kpiId)} on {sub.date}
                        </p>
                        {sub.notes && <p className="text-slate-500 italic mt-0.5">Notes: {sub.notes}</p>}
                      </div>
                      <div className="flex items-center gap-3 self-start sm:self-auto font-mono text-[10px]">
                        <span className={`px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                          sub.status === 'approved' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                        }`}>
                          {sub.status}
                        </span>
                        <span className="text-slate-500">
                          {sub.approvedAt ? new Date(sub.approvedAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: MANAGE BRANCH STAFF */}
        {activeTab === 'staff' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl h-fit">
              <h3 className="text-lg font-bold text-white mb-2">Provision Frontline Staff</h3>
              <p className="text-slate-400 text-xs mb-4">
                Instantly register and onboard active personnel under your branch office.
              </p>
              <form onSubmit={handleCreateStaff} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Username</label>
                  <input
                    type="text"
                    required
                    value={staffUsername}
                    onChange={(e) => setStaffUsername(e.target.value)}
                    placeholder="bole_cso_5"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none font-sans"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Full Name</label>
                  <input
                    type="text"
                    required
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    placeholder="Almaz Abebe"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none font-sans"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Email Address</label>
                  <input
                    type="email"
                    required
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    placeholder="almaz.abebe@cbe.com.et"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none font-sans"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Frontline Job Role</label>
                  <select
                    required
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none font-sans font-bold"
                  >
                    <option value="CSO">Customer Service Officer (CSO)</option>
                    <option value="CSM">Customer Service Manager (CSM)</option>
                    <option value="CRM">Customer Relationship Manager (CRM)</option>
                    <option value="CRO">Customer Relationship Officer (CRO)</option>
                    <option value="Controller">Controller</option>
                    <option value="Cashier">Cashier</option>
                    <option value="Messenger">Messenger</option>
                  </select>
                </div>
                <div className="bg-yellow-500/10 border border-yellow-500/20 p-3 rounded-lg text-[10px] text-slate-400 font-mono">
                  Default Password initialized to: <span className="text-yellow-500 font-bold">1234</span> (Forced reset active).
                </div>
                <button
                  type="submit"
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 uppercase tracking-wider font-mono cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Provision Frontline Staff
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Branch Active Staff Directory</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Staff Name / ID</th>
                      <th className="p-4">Frontline Role</th>
                      <th className="p-4">Contact Info</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs">
                    {branchStaff.map((st) => (
                      <tr key={st.id} className="hover:bg-slate-800/30 transition-all">
                        <td className="p-4">
                          <div className="font-bold text-white">{st.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">@{st.username}</div>
                        </td>
                        <td className="p-4">
                          <select
                            value={st.role}
                            onChange={(e) => handleUpdateStaffRole(st.id, e.target.value)}
                            className="bg-slate-950 text-yellow-500 font-mono text-xs font-bold border border-slate-800 rounded px-2 py-1 outline-none focus:border-yellow-500/60 cursor-pointer"
                          >
                            <option value="CSO">CSO</option>
                            <option value="CSM">CSM</option>
                            <option value="CRM">CRM</option>
                            <option value="CRO">CRO</option>
                            <option value="Controller">Controller</option>
                            <option value="Cashier">Cashier</option>
                            <option value="Messenger">Messenger</option>
                          </select>
                        </td>
                        <td className="p-4">{st.email}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                            st.status === 'active' || !st.status ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                          }`}>
                            {st.status || 'active'}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleResetStaffPassword(st.id)}
                            className="bg-yellow-500/10 hover:bg-yellow-500 text-yellow-500 hover:text-black px-2.5 py-1.5 rounded-md text-[10px] font-bold font-mono transition-all cursor-pointer"
                          >
                            Reset PW
                          </button>
                        </td>
                      </tr>
                    ))}
                    {branchStaff.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-slate-500">No staff registered for this branch office yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
