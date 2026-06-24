/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Building, MapPin, TrendingUp, Users, Plus, Check, ArrowRight, UserCheck } from 'lucide-react';
import { User, Branch, KpiConfig } from '../../types';

interface DistrictManagerDashboardProps {
  token: string;
  user: User;
}

export default function DistrictManagerDashboard({ token, user }: DistrictManagerDashboardProps) {
  const [activeTab, setActiveTab] = useState<'comparisons' | 'branches' | 'staff'>('comparisons');
  const [analytics, setAnalytics] = useState<any>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [kpis, setKpis] = useState<KpiConfig[]>([]);
  
  const [staffTargets, setStaffTargets] = useState<any[]>([]);
  const [allSubmissions, setAllSubmissions] = useState<any[]>([]);
  
  // Selected staff and branch filter states
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');

  // Form states
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDistrictData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [analyticsRes, branchesRes, usersRes, kpisRes, targetsRes, submissionsRes] = await Promise.all([
        fetch('/api/analytics', { headers }),
        fetch('/api/branches', { headers }),
        fetch('/api/users', { headers }),
        fetch('/api/kpi-configs', { headers }),
        fetch('/api/targets/staff', { headers }),
        fetch('/api/submissions', { headers })
      ]);

      if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
      
      let fetchedBranches: Branch[] = [];
      if (branchesRes.ok) {
        const blist = await branchesRes.json();
        // filter by district
        fetchedBranches = blist.filter((b: any) => b.district === user.district);
        setBranches(fetchedBranches);
      }

      if (usersRes.ok) {
        const ulist = await usersRes.json();
        // Filter down to district staff
        setStaffList(ulist.filter((u: any) => u.district === user.district || fetchedBranches.some(b => b.id === u.branchId)));
      }

      if (kpisRes.ok) setKpis(await kpisRes.json());
      if (targetsRes.ok) setStaffTargets(await targetsRes.json());
      if (submissionsRes.ok) setAllSubmissions(await submissionsRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchDistrictData();
  }, [branches.length]);

  const triggerAlert = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 4000);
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
          district: user.district,
          bankId: user.bankId
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setBranches([...branches, data]);
      setBranchName('');
      setBranchCode('');
      triggerAlert('success', `Branch "${data.name}" successfully registered within district ${user.district}.`);
      fetchDistrictData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleResetUserPassword = async (userId: string) => {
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
      triggerAlert('success', data.message || 'Password successfully reset to "1234".');
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const handleTransferBranchManager = async (userId: string, newBranchId: string) => {
    try {
      const res = await fetch(`/api/users/${userId}`, {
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
      triggerAlert('success', `Branch Manager transferred successfully.`);
      fetchDistrictData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  const selectedStaff = staffList.find(st => st.id === selectedStaffId);
  const selectedStaffBranch = selectedStaff ? branches.find(b => b.id === selectedStaff.branchId) : null;

  const filteredStaffList = staffList.filter(st => {
    if (selectedBranchId === 'all') return true;
    return st.branchId === selectedBranchId;
  });

  const getSelectedStaffMetrics = () => {
    if (!selectedStaff) return null;

    const myTargets = staffTargets.filter(t => t.staffId === selectedStaff.id);
    const mySubmissions = allSubmissions.filter(s => s.staffId === selectedStaff.id && s.status === 'approved');

    const metrics = kpis.map(k => {
      const targetObj = myTargets.find(t => t.kpiId === k.id);
      const targetVal = targetObj ? targetObj.targetValue : 0;
      const actualVal = mySubmissions.filter(s => s.kpiId === k.id).reduce((sum, s) => sum + s.value, 0);
      const perf = targetVal > 0 ? (actualVal / targetVal) * 100 : 0;

      return {
        kpi: k,
        targetVal,
        actualVal,
        perf
      };
    });

    const totalTarget = metrics.reduce((sum, m) => sum + m.targetVal, 0);
    const totalActual = metrics.reduce((sum, m) => sum + m.actualVal, 0);
    const overallPerformance = totalTarget > 0 ? (totalActual / totalTarget) * 100 : 0;

    return {
      metrics,
      totalTarget,
      totalActual,
      overallPerformance,
      recentSubmissions: mySubmissions.slice(0, 5)
    };
  };

  const staffStats = getSelectedStaffMetrics();

  return (
    <div id="district-dashboard" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* HEADER BANNER */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-yellow-500 font-mono text-xs uppercase tracking-wider font-bold">
            Assigned District: {user.district || 'Unassigned District'}
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1">District Manager Dashboard</h2>
          <p className="text-slate-400 text-sm mt-1">
            Track metrics, drill down on branch staff performance, and register new local branches.
          </p>
        </div>
        <div className="bg-slate-950 px-4 py-2 rounded-xl text-xs font-mono text-slate-400 border border-slate-850">
          Staff Count: <span className="text-yellow-500 font-bold">{staffList.length}</span> | Branches: <span className="text-yellow-500 font-bold">{branches.length}</span>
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
          <Plus className="h-5 w-5 shrink-0 rotate-45" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TABS */}
      <div className="grid grid-cols-3 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 mb-8">
        <button
          onClick={() => setActiveTab('comparisons')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'comparisons' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <TrendingUp className="h-4 w-4" /> Branch Comparisons
        </button>
        <button
          onClick={() => setActiveTab('branches')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'branches' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Building className="h-4 w-4" /> Register Branches
        </button>
        <button
          onClick={() => setActiveTab('staff')}
          className={`py-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'staff' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Users className="h-4 w-4" /> District Staff
        </button>
      </div>

      {/* TAB CONTENT VIEWPORTS */}
      <div className="space-y-8">
        {/* TAB 1: BRANCH COMPARISONS */}
        {activeTab === 'comparisons' && analytics && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">Branch Overall Performance League</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-400">
                <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-4">Rank #</th>
                    <th className="p-4">Branch Name</th>
                    <th className="p-4">Branch Code</th>
                    <th className="p-4">Achievement %</th>
                    <th className="p-4">Completion Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-xs">
                  {analytics.branchesComparison?.map((br: any, i: number) => (
                    <tr key={br.branchId} className="hover:bg-slate-800/30 transition-all">
                      <td className="p-4 font-bold text-yellow-500">#{i + 1}</td>
                      <td className="p-4 font-bold text-white">{br.branchName}</td>
                      <td className="p-4 font-mono">{br.branchCode}</td>
                      <td className="p-4 font-mono font-bold text-white">
                        {br.overallPerformance.toFixed(1)}%
                      </td>
                      <td className="p-4">
                        <div className="w-36 bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-850">
                          <div
                            className="bg-yellow-500 h-full rounded-full"
                            style={{ width: `${Math.min(100, br.overallPerformance)}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(!analytics.branchesComparison || analytics.branchesComparison.length === 0) && (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-500">No approved branch metrics recorded in district.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: REGISTER BRANCH */}
        {activeTab === 'branches' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl h-fit">
              <h3 className="text-lg font-bold text-white mb-4">Add Local Branch</h3>
              <p className="text-slate-400 text-xs mb-4">
                Creating branches strictly locked to your district: <span className="text-yellow-500 font-bold">{user.district}</span>.
              </p>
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
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Unique Branch Code (Max 4 Digits)</label>
                  <input
                    type="text"
                    required
                    value={branchCode}
                    onChange={(e) => setBranchCode(e.target.value)}
                    placeholder="0020"
                    maxLength={4}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2.5 rounded-lg text-xs flex items-center justify-center gap-2 uppercase tracking-wider font-mono cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Register Branch
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">District Registered Branches</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Branch Code</th>
                      <th className="p-4">Branch Location Name</th>
                      <th className="p-4">Assigned District</th>
                      <th className="p-4">Created Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs">
                    {branches.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-800/30 transition-all">
                        <td className="p-4 font-mono font-bold text-yellow-500">{b.code}</td>
                        <td className="p-4 font-bold text-white">{b.name}</td>
                        <td className="p-4 font-semibold">{b.district}</td>
                        <td className="p-4 text-xs">{new Date(b.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {branches.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-slate-500">No branches registered in this district.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DISTRICT STAFF */}
        {activeTab === 'staff' && (
          <div className="space-y-8">
            {/* Filter and Select Bar */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-2">Staff Performance Deep Dive</h3>
              <p className="text-slate-400 text-xs mb-4">
                Select any frontline staff member or branch manager in your district to drill down on their individual KPI targets and approved achievements.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Filter Staff by Branch</label>
                  <select
                    value={selectedBranchId}
                    onChange={(e) => {
                      setSelectedBranchId(e.target.value);
                      setSelectedStaffId(''); // reset selection on branch change
                    }}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="all">All District Branches</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
                    ))}
                  </select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Select Staff Member</label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none font-bold text-yellow-500"
                  >
                    <option value="">-- Choose a staff member to view performance --</option>
                    {filteredStaffList.map(st => {
                      const b = branches.find(branch => branch.id === st.branchId);
                      const branchText = b ? ` - ${b.name}` : '';
                      return (
                        <option key={st.id} value={st.id}>
                          {st.name} ({st.role}){branchText}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            </div>

            {/* Drilldown Scorecard (Only if staff selected) */}
            {selectedStaff && staffStats && (
              <div id="staff-scorecard-section" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
                {/* Staff Member Info & Overall score */}
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6 pb-6 border-b border-slate-800/60">
                  <div className="flex items-center gap-4">
                    <div className="bg-yellow-500/10 h-14 w-14 rounded-2xl flex items-center justify-center border border-yellow-500/20 text-yellow-500 font-mono text-xl font-extrabold uppercase">
                      {selectedStaff.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xl font-extrabold text-white">{selectedStaff.name}</h4>
                        <span className="bg-slate-950 border border-slate-850 text-slate-400 text-[10px] font-mono px-2 py-0.5 rounded-md">
                          @{selectedStaff.username}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-semibold text-yellow-500 font-mono uppercase">{selectedStaff.role}</span>
                        <span className="text-slate-500">|</span>
                        <span>{selectedStaff.email}</span>
                        <span className="text-slate-500">|</span>
                        <span className="font-semibold">
                          Branch: {selectedStaffBranch ? `${selectedStaffBranch.name} (${selectedStaffBranch.code})` : 'Unassigned Branch'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Overall KPI Completion Gauge Card & Actions */}
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      onClick={() => handleResetUserPassword(selectedStaff.id)}
                      className="bg-yellow-500 hover:bg-yellow-400 text-black font-mono font-bold text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-md flex items-center gap-2"
                    >
                      <UserCheck className="h-4 w-4" /> Reset Staff Password
                    </button>

                    <div className="bg-slate-950 border border-slate-850 rounded-xl px-5 py-3 flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider">Overall Performance</div>
                        <div className="text-2xl font-black font-mono text-white mt-0.5">
                          {staffStats.overallPerformance.toFixed(1)}%
                        </div>
                      </div>
                      <div className="w-12 h-12 rounded-full border-4 border-slate-800 flex items-center justify-center relative overflow-hidden">
                        <div className="absolute inset-0 flex items-center justify-center font-mono text-[10px] text-yellow-500 font-bold">
                          {Math.round(staffStats.overallPerformance)}%
                        </div>
                        <div 
                          className="absolute inset-0 bg-yellow-500/10 rounded-full"
                          style={{ clipPath: `polygon(50% 50%, 50% 0%, ${staffStats.overallPerformance >= 50 ? '100% 0%, 100% 100%, 0% 100%, 0% 0%,' : ''} 50% 0%)` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* KPI Breakdown cards */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase font-mono tracking-wider mb-4 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-yellow-500" /> Individual KPI Progress (2026 Target vs Actual)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {staffStats.metrics.map(metric => {
                      const isComplete = metric.perf >= 100;
                      const hasTarget = metric.targetVal > 0;
                      return (
                        <div key={metric.kpi.id} className="bg-slate-950/55 border border-slate-850 p-4 rounded-xl flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[9px] font-mono font-bold text-slate-400 bg-slate-900 px-2 py-0.5 rounded">
                                {metric.kpi.category}
                              </span>
                              <span className="text-[9px] text-slate-500 font-mono">{metric.kpi.unit}</span>
                            </div>
                            <h5 className="text-xs font-bold text-white mb-3 line-clamp-2">{metric.kpi.name}</h5>
                          </div>

                          <div className="space-y-2 mt-auto pt-2 border-t border-slate-900/40">
                            <div className="flex items-end justify-between">
                              <div className="text-left">
                                <span className="text-[9px] font-mono text-slate-500 block">TARGET</span>
                                <span className="text-xs font-mono font-bold text-slate-300">
                                  {hasTarget ? metric.targetVal.toLocaleString() : 'Not Set'}
                                </span>
                              </div>
                              <div className="text-center">
                                <span className="text-[9px] font-mono text-slate-500 block">ACTUAL</span>
                                <span className="text-xs font-mono font-bold text-yellow-500">
                                  {metric.actualVal.toLocaleString()}
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-[9px] font-mono text-slate-500 block">PROGRESS</span>
                                <span className={`text-xs font-mono font-bold ${isComplete ? 'text-green-400' : 'text-white'}`}>
                                  {metric.perf.toFixed(1)}%
                                </span>
                              </div>
                            </div>

                            {/* Progress bar */}
                            <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800/80">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isComplete ? 'bg-green-500' : metric.perf >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${Math.min(100, metric.perf)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Recent Submissions */}
                {staffStats.recentSubmissions.length > 0 && (
                  <div className="pt-4 border-t border-slate-800/60">
                    <h4 className="text-xs font-bold text-slate-400 uppercase font-mono tracking-wider mb-3">
                      Recent Approved Logs
                    </h4>
                    <div className="space-y-2">
                      {staffStats.recentSubmissions.map((sub: any) => {
                        const k = kpis.find(item => item.id === sub.kpiId);
                        return (
                          <div key={sub.id} className="bg-slate-950/40 border border-slate-850 px-4 py-2.5 rounded-lg flex items-center justify-between text-xs">
                            <div className="space-y-0.5">
                              <div className="font-bold text-white">{k ? k.name : sub.kpiId}</div>
                              {sub.notes && <div className="text-[11px] text-slate-400 italic font-mono">"{sub.notes}"</div>}
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-mono font-bold text-yellow-500">+{sub.value.toLocaleString()}</div>
                              <div className="text-[9px] text-slate-500 font-mono">{sub.date}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* District Staff Directory Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-2">District Staff Directory</h3>
              <p className="text-slate-400 text-xs mb-4">
                List of all personnel in district. Use the "View Performance" button to view individual KPI tracking dashboards above.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-slate-950 text-[10px] text-slate-400 font-mono uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Full Name</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Branch Placement</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Account Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs">
                    {filteredStaffList.map((st) => {
                      const stBranch = branches.find(b => b.id === st.branchId);
                      return (
                        <tr key={st.id} className={`hover:bg-slate-800/30 transition-all ${selectedStaffId === st.id ? 'bg-slate-800/40 border-l-2 border-yellow-500' : ''}`}>
                          <td className="p-4 font-bold text-white">
                            <div>{st.name}</div>
                            <div className="text-[10px] text-slate-500 font-mono">@{st.username}</div>
                          </td>
                          <td className="p-4 font-mono text-slate-300 font-bold">{st.role}</td>
                          <td className="p-4">
                            {st.role === 'District Manager' ? (
                              <span className="text-yellow-500">District Core</span>
                            ) : st.role === 'Branch Manager' ? (
                              <select
                                value={st.branchId || ''}
                                onChange={(e) => handleTransferBranchManager(st.id, e.target.value)}
                                className="bg-slate-950 text-yellow-500 font-mono text-xs font-bold border border-slate-800 rounded px-2 py-1 outline-none focus:border-yellow-500/60 cursor-pointer"
                              >
                                <option value="">-- Unassigned --</option>
                                {branches.map(b => (
                                  <option key={b.id} value={b.id}>{b.name} ({b.code})</option>
                                ))}
                              </select>
                            ) : (
                              stBranch ? `${stBranch.name} (${stBranch.code})` : 'Unassigned Branch'
                            )}
                          </td>
                          <td className="p-4">{st.email}</td>
                          <td className="p-4">
                            <span className={`inline-flex px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                              st.status === 'active' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                            }`}>
                              {st.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => {
                                setSelectedStaffId(st.id);
                                const element = document.getElementById('staff-scorecard-section');
                                if (element) {
                                  element.scrollIntoView({ behavior: 'smooth' });
                                } else {
                                  window.scrollTo({ top: 250, behavior: 'smooth' });
                                }
                              }}
                              className="bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/30 text-yellow-500 font-bold text-[10px] px-3 py-1.5 rounded-lg uppercase tracking-wider font-mono cursor-pointer transition-all"
                            >
                              View Performance
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredStaffList.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-slate-500">No staff matching criteria.</td>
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
