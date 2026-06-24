/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mail, User as UserIcon, Lock, ArrowRight, Eye, EyeOff, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { AuthSession } from '../types';

interface AuthPageProps {
  onLoginSuccess: (session: AuthSession) => void;
}

export default function AuthPage({ onLoginSuccess }: AuthPageProps) {
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Password reset flow
  const [mustReset, setMustReset] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload: any = { password };
      if (isSuperAdmin) {
        if (!email) {
          setError('Email is required for Super Admin.');
          setLoading(false);
          return;
        }
        payload.email = email;
      } else {
        if (!username) {
          setError('Username is required.');
          setLoading(false);
          return;
        }
        payload.username = username;
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed. Please check your credentials.');
      }

      // Check if password change is forced
      if (data.user.mustChangePassword) {
        setMustReset(true);
        setResetToken(data.token);
        setCurrentPassword(password);
      } else {
        onLoginSuccess(data);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${resetToken}`
        },
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update password.');
      }

      setResetSuccess(true);
      // Automatically log them in with the new password by logging in again
      const loginPayload: any = { password: newPassword };
      if (isSuperAdmin) {
        loginPayload.email = email;
      } else {
        loginPayload.username = username;
      }

      const reloginRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginPayload)
      });

      const reloginData = await reloginRes.json();
      if (reloginRes.ok) {
        setTimeout(() => {
          onLoginSuccess(reloginData);
        }, 1200);
      } else {
        setError('Password changed but automatic login failed. Please sign in again.');
        setMustReset(false);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="auth-container" className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 relative selection:bg-yellow-500 selection:text-black">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-yellow-500/5 rounded-full blur-[80px] pointer-events-none" />

      <div className="w-full max-w-md space-y-8 bg-slate-900 border border-slate-800 p-8 sm:p-10 rounded-2xl relative z-10">
        
        {/* LOGO AREA */}
        <div className="text-center">
          <div className="bg-yellow-500 text-black px-4 py-2 rounded-xl font-bold tracking-wider text-2xl inline-block mb-3">
            M
          </div>
          <h2 className="text-2xl font-extrabold text-white">
            Matrix <span className="text-yellow-500">KPI</span> Portal
          </h2>
          <p className="mt-1.5 text-xs text-slate-400 font-mono uppercase tracking-wider">
            Secure Authentication Portal
          </p>
        </div>

        {/* ALERTS */}
        {error && (
          <div id="auth-error" className="bg-red-500/10 border border-red-500/30 text-red-400 p-3.5 rounded-lg text-sm flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {resetSuccess && (
          <div className="bg-green-500/10 border border-green-500/30 text-green-400 p-3.5 rounded-lg text-sm flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>Password updated! Initiating secure session...</span>
          </div>
        )}

        {/* LOGIN MODE TOGGLE */}
        {!mustReset && (
          <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              id="toggle-staff"
              type="button"
              onClick={() => {
                setIsSuperAdmin(false);
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                !isSuperAdmin ? 'bg-yellow-500 text-black shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Staff Portal
            </button>
            <button
              id="toggle-sa"
              type="button"
              onClick={() => {
                setIsSuperAdmin(true);
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                isSuperAdmin ? 'bg-yellow-500 text-black shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Developer
            </button>
          </div>
        )}

        {/* FORCED PASSWORD CHANGE FLOW */}
        {mustReset ? (
          <form id="reset-password-form" onSubmit={handleResetPassword} className="space-y-5">
            <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 p-3 rounded-lg text-xs leading-relaxed">
              <span className="font-bold uppercase tracking-wider block mb-1">First-Time Login Gate</span>
              Platform security rules require all users to change their default credentials on their first login.
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                New Password (Min 6 Characters)
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  id="new-password"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white outline-none"
                  placeholder="Create password"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  id="confirm-password"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white outline-none"
                  placeholder="Repeat password"
                />
              </div>
            </div>

            <button
              id="reset-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 rounded-lg text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Securing Account...' : 'Apply & Enter Portal'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          /* STANDARD LOGIN FLOW */
          <form id="login-form" onSubmit={handleLogin} className="space-y-5">
            {isSuperAdmin ? (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                  Developer Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white outline-none"
                    placeholder="yeabsra45@gmail.com"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                  Portal Username
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    id="staff-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white outline-none"
                    placeholder="Enter username"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                  Password
                </label>
                {!isSuperAdmin && (
                  <span className="text-[10px] text-yellow-500 font-mono">Default: 1234</span>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-yellow-500/60 rounded-lg pl-10 pr-10 py-2.5 text-sm text-white outline-none"
                  placeholder="Enter password"
                />
                <button
                  id="toggle-password-visibility"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              id="login-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 rounded-lg text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Authenticating Session...' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
      <div className="mt-6 text-center text-slate-500 text-xs font-mono relative z-10">
        Developed by <span className="text-yellow-500 font-semibold">Yeabsra Teffera (0924396566)</span>
      </div>
    </div>
  );
}
