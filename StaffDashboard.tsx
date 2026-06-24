/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sparkles, Calendar, Plus, CheckCircle, TrendingUp, AlertTriangle, FileText, Send } from 'lucide-react';
import { User, KpiConfig, KpiSubmission } from '../../types';

interface StaffDashboardProps {
  token: string;
  user: User;
}

export default function StaffDashboard({ token, user }: StaffDashboardProps) {
  const [activeTab, setActiveTab] = useState<'log' | 'history'>('log');
  const [analytics, setAnalytics] = useState<any>(null);
  const [submissions, setSubmissions] = useState<KpiSubmission[]>([]);
  const [kpis, setKpis] = useState<KpiConfig[]>([]);

  // Log submission form states
  const [kpiId, setKpiId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [value, setValue] = useState<number>(0);
  const [notes, setNotes] = useState('');

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchStaffData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [analyticsRes, subsRes, kpisRes] = await Promise.all([
        fetch('/api/analytics', { headers }),
        fetch('/api/submissions', { headers }),
        fetch('/api/kpi-configs', { headers })
      ]);

      if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
      if (subsRes.ok) setSubmissions(await subsRes.json());
      if (kpisRes.ok) {
        const list = await kpisRes.json();
        setKpis(list);
        if (list.length > 0 && !kpiId) {
          setKpiId(list[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchStaffData();
  }, [kpiId]);

  const triggerAlert = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 4000);
    }
  };

  const handleLogAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ kpiId, date, value, notes })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setValue(0);
      setNotes('');
      triggerAlert('success', 'KPI Achievement log submitted! Waiting for Branch Manager approval.');
      fetchStaffData();
    } catch (err: any) {
      triggerAlert('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const getKpiName = (kId: string) => {
    return kpis.find(k => k.id === kId)?.name || kId;
  };

  return (
    <div id="staff-dashboard" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* HEADER BANNER */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-yellow-500 font-mono text-xs uppercase tracking-wider font-bold">
            Staff Portal: {user.role} placement
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1">Frontline Submissions Board</h2>
          <p className="text-slate-400 text-sm mt-1">
            Submit daily accomplishments to your Branch Manager for approval and follow your targets.
          </p>
        </div>
        <div className="bg-slate-950 border border-slate-850 px-4 py-2.5 rounded-xl text-xs font-mono text-slate-400">
          Last Submission:{' '}
          <span className="text-yellow-500 font-bold">
            {submissions[0] ? new Date(submissions[0].createdAt).toLocaleDateString() : 'None'}
          </span>
        </div>
      </div>

      {/* ALERTS */}
      {successMsg && (
        <div className="bg-green-500/10 border border-green-500/30 text-green-400 p-4 rounded-xl text-sm mb-6 flex items-start gap-3">
          <CheckCircle className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm mb-6 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TARGET PROGRESS LIST (ALL TIME) */}
      {analytics && analytics.summary && (
        <div className="mb-10">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider font-mono mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-yellow-500" />
            Actual vs Target Metrics
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {analytics.summary.map((metric: any) => (
              <div key={metric.kpiId} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono font-bold text-yellow-500 tracking-wider uppercase bg-yellow-500/10 px-2 py-0.5 rounded">
                    {metric.kpi.category}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">{metric.kpi.unit}</span>
                </div>
                <h4 className="text-sm font-bold text-white mb-4 line-clamp-1">{metric.kpi.name}</h4>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">Actual Value</div>
                      <div className="text-lg font-bold text-white mt-0.5">
                        {metric.actualValue.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">Target Value</div>
                      <div className="text-lg font-bold text-slate-300 mt-0.5">
                        {metric.targetValue.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Math Progress Bar */}
                  <div>
                    <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono">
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

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-850 text-[9px] font-mono">
                    <div>
                      <span className="text-slate-500">Remaining:</span>{' '}
                      <span className="text-white font-bold">{metric.remaining.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Backlog:</span>{' '}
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
      )}

      {/* ACTION TABS */}
      <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 mb-8 max-w-md">
        <button
          onClick={() => setActiveTab('log')}
          className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'log' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Calendar className="h-4 w-4" /> Log Daily KPI
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'history' ? 'bg-yellow-500 text-black' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <FileText className="h-4 w-4" /> Submission Logs
        </button>
      </div>

      {/* VIEWPORTS */}
      <div className="space-y-8 animate-fade-in">
        {/* TAB 1: LOG ACHIEVEMENT */}
        {activeTab === 'log' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-xl">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-yellow-500" /> Submit Daily Metric Log
            </h3>
            <p className="text-slate-400 text-xs mb-6">
              Enter your verified actual achievements for the specified date. Submissions require BM validation before reflecting in metrics.
            </p>
            <form onSubmit={handleLogAchievement} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Select KPI Target</label>
                <select
                  value={kpiId}
                  onChange={(e) => setKpiId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                >
                  {kpis.map(k => (
                    <option key={k.id} value={k.id}>{k.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Date of Work</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Actual Value Achieved</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none font-mono text-right"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Submission Explanatory Notes (Optional)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Onboarded corporate clients, activated debit cards..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg px-3 py-2 text-sm text-white outline-none h-20"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2.5 rounded-lg text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                <Send className="h-4 w-4" /> Submit Achievement For Review
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: HISTORY */}
        {activeTab === 'history' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">My Submitted Logs History</h3>
            <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-2">
              {submissions.map((sub) => (
                <div key={sub.id} className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-200 text-sm">
                        {sub.value.toLocaleString()} Achieved
                      </span>
                      <span className="text-slate-500 font-mono">({getKpiName(sub.kpiId)})</span>
                    </div>
                    <p className="text-slate-400 mt-1 leading-relaxed">Date: {sub.date}</p>
                    {sub.notes && (
                      <p className="text-slate-500 bg-slate-900 px-3 py-1.5 rounded border border-slate-850 mt-1">
                        Notes: {sub.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-start md:self-auto">
                    <span className={`px-2.5 py-0.5 rounded-full font-mono text-[9px] font-bold uppercase tracking-wider ${
                      sub.status === 'approved' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                      sub.status === 'rejected' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                      'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                    }`}>
                      {sub.status}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {sub.status === 'approved' && sub.approvedAt ? `Approved ${new Date(sub.approvedAt).toLocaleDateString()}` :
                       sub.status === 'rejected' ? 'Rejected' : 'Pending Approval'}
                    </span>
                  </div>
                </div>
              ))}
              {submissions.length === 0 && (
                <div className="text-center text-slate-500 py-10">No KPI achievements logged yet. Use the first tab to submit!</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
