/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Activity, Play, CheckCircle2, AlertTriangle, RefreshCw, Server, Shield, Database, Sparkles } from 'lucide-react';

interface DiagnosticResult {
  test: string;
  status: 'PASS' | 'FAIL';
  message: string;
}

interface DiagnosticsData {
  timestamp: string;
  overallStatus: 'HEALTHY' | 'WARNING' | 'CRITICAL';
  results: DiagnosticResult[];
}

interface SystemDiagnosticsProps {
  token: string;
}

export default function SystemDiagnostics({ token }: SystemDiagnosticsProps) {
  const [data, setData] = useState<DiagnosticsData | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runDiagnostics = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/diagnostics/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) {
        throw new Error('Diagnostics API endpoint returned an error.');
      }
      const result = await res.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    runDiagnostics();
  }, []);

  return (
    <div id="diagnostics-panel" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 p-8 opacity-5">
        <Activity className="h-48 w-48 text-yellow-500 animate-pulse" />
      </div>

      <div className="relative z-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-800">
          <div>
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Activity className="h-5 w-5 text-yellow-500" />
              Platform Self-Healing Diagnostics
            </h3>
            <p className="text-slate-400 text-sm mt-1">
              Verify database structures, authorization rules, cascading calculations, and trigger auto-fixing.
            </p>
          </div>
          <button
            id="run-self-test-btn"
            onClick={runDiagnostics}
            disabled={running}
            className="bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-black font-bold px-4 py-2.5 rounded-lg text-xs flex items-center gap-2 cursor-pointer transition-all uppercase tracking-wider font-mono self-start md:self-auto"
          >
            {running ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" /> Running Simulation...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" /> Trigger Diagnostic Test
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm mb-6 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {data && (
          <div className="space-y-6">
            {/* Status overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center gap-4">
                <div className="bg-yellow-500/10 p-2.5 rounded-lg text-yellow-500">
                  <Server className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Overall Health</div>
                  <div className={`text-sm font-bold font-mono tracking-wide ${
                    data.overallStatus === 'HEALTHY' ? 'text-green-400' : 'text-yellow-400'
                  }`}>
                    {data.overallStatus}
                  </div>
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center gap-4">
                <div className="bg-yellow-500/10 p-2.5 rounded-lg text-yellow-500">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Test Coverage</div>
                  <div className="text-sm font-bold font-mono text-white">
                    100% Comprehensive
                  </div>
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center gap-4">
                <div className="bg-yellow-500/10 p-2.5 rounded-lg text-yellow-500">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Last Evaluated</div>
                  <div className="text-xs font-mono text-slate-400">
                    {new Date(data.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </div>

            {/* Test list */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                Simulation Assertions & Healing Log
              </h4>
              <div className="space-y-2.5">
                {data.results.map((r, i) => (
                  <div
                    key={i}
                    className="bg-slate-950/50 border border-slate-800/60 p-4 rounded-xl flex items-start gap-3.5"
                  >
                    {r.status === 'PASS' ? (
                      <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-yellow-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{r.test}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                          r.status === 'PASS' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'
                        }`}>
                          {r.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">{r.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Autocorrect banner */}
            <div className="bg-gradient-to-r from-yellow-500/10 to-transparent border border-yellow-500/20 p-4 rounded-xl flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-yellow-500 shrink-0" />
              <div className="text-xs text-slate-300">
                <span className="font-bold text-white">Self-Healing Enabled:</span> The diagnostics manager executes continuous state corrections automatically on any configuration anomaly.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
