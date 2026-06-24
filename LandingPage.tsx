/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { ShieldAlert, Target, TrendingUp, LayoutDashboard, ArrowRight, CheckCircle, Globe, Banknote } from 'lucide-react';
import { LandingPageSettings } from '../types';

interface LandingPageProps {
  onLoginClick: () => void;
}

const defaultSettings: LandingPageSettings = {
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

export default function LandingPage({ onLoginClick }: LandingPageProps) {
  const [settings, setSettings] = useState<LandingPageSettings>(defaultSettings);

  useEffect(() => {
    fetch('/api/landing-page')
      .then(res => {
        if (res.ok) return res.json();
        throw new Error();
      })
      .then(data => {
        if (data && data.slogan) {
          setSettings(data);
        }
      })
      .catch(() => {});
  }, []);

  const getIcon = (name: string) => {
    switch (name) {
      case 'Target':
        return <Target id="icon-target" className="h-10 w-10 text-yellow-500" />;
      case 'ShieldAlert':
        return <ShieldAlert id="icon-shield" className="h-10 w-10 text-yellow-500" />;
      case 'TrendingUp':
        return <TrendingUp id="icon-trending" className="h-10 w-10 text-yellow-500" />;
      case 'LayoutDashboard':
        return <LayoutDashboard id="icon-dashboard" className="h-10 w-10 text-yellow-500" />;
      default:
        return <CheckCircle id="icon-check" className="h-10 w-10 text-yellow-500" />;
    }
  };

  return (
    <div id="landing-container" className="min-h-screen bg-slate-950 text-white font-sans selection:bg-yellow-500 selection:text-black">
      {/* HEADER Nav */}
      <header id="landing-header" className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-yellow-500 text-black p-2 rounded-lg font-bold tracking-wider text-xl flex items-center justify-center">
              M
            </div>
            <span className="font-sans font-bold text-lg tracking-tight">
              MATRIX <span className="text-yellow-500">KPI</span>
            </span>
          </div>
          <button
            id="nav-login-btn"
            onClick={onLoginClick}
            className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold px-5 py-2 rounded-lg text-sm transition-all duration-200 transform hover:scale-[1.02] cursor-pointer"
          >
            Access Portal
          </button>
        </div>
      </header>

      {/* HERO SECTION */}
      <section id="hero-section" className="relative pt-20 pb-24 overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-yellow-500/10 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs text-yellow-500 font-mono tracking-wider uppercase mb-8">
            <Globe className="h-3 w-3 animate-pulse" /> Multi-Tenant Banking KPI Enterprise Platform
          </div>

          <h1 id="hero-title" className="text-5xl md:text-6xl font-extrabold tracking-tight text-white mb-6 leading-tight max-w-4xl mx-auto">
            {settings.heroTitle}
          </h1>

          <div className="bg-yellow-500 text-black inline-block font-mono text-sm md:text-base font-bold px-6 py-2 rounded-md mb-8 tracking-wide shadow-lg shadow-yellow-500/10">
            "{settings.slogan}"
          </div>

          <p id="hero-subtitle" className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            {settings.heroSub}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button
              id="hero-cta-btn"
              onClick={onLoginClick}
              className="w-full sm:w-auto bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-8 py-4 rounded-xl text-base flex items-center justify-center gap-2 shadow-lg shadow-yellow-500/20 transition-all duration-200 group cursor-pointer"
            >
              Sign In to Dashboard
              <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
            <a
              href="#features-section"
              className="text-slate-400 hover:text-white font-semibold text-base py-3 px-6 transition-all cursor-pointer"
            >
              Learn more
            </a>
          </div>
        </div>
      </section>

      {/* METRIC BADGE SECTION */}
      <section className="bg-slate-900 border-y border-slate-800 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <div className="text-3xl md:text-4xl font-extrabold text-white">0%</div>
            <div className="text-slate-400 text-xs mt-1 uppercase font-mono tracking-wider">Cross-Bank Leakage Guarantee</div>
          </div>
          <div>
            <div className="text-3xl md:text-4xl font-extrabold text-yellow-500">100%</div>
            <div className="text-slate-400 text-xs mt-1 uppercase font-mono tracking-wider">Target Cascading Math Match</div>
          </div>
          <div>
            <div className="text-3xl md:text-4xl font-extrabold text-white">11+</div>
            <div className="text-slate-400 text-xs mt-1 uppercase font-mono tracking-wider">Granular System Roles Supported</div>
          </div>
          <div>
            <div className="text-3xl md:text-4xl font-extrabold text-yellow-500">Real-Time</div>
            <div className="text-slate-400 text-xs mt-1 uppercase font-mono tracking-wider">Daily Submission Approvals</div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features-section" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
            Designed for Enterprise <span className="text-yellow-500">Banking & Microfinance</span>
          </h2>
          <p className="text-slate-400 mt-4 max-w-xl mx-auto text-base">
            Structured accountability built specifically to track, allocate, and analyze KPI performance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {settings.features.map((feat) => (
            <div
              key={feat.id}
              className="bg-slate-900 border border-slate-800/80 rounded-2xl p-6 hover:border-yellow-500/40 transition-all duration-300"
            >
              <div className="bg-slate-800/80 p-3 rounded-xl inline-block mb-4">
                {getIcon(feat.icon)}
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{feat.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* BOTTOM BANNER */}
      <section className="bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border-t border-slate-800 py-20 text-center">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-extrabold mb-4">Ready to optimize institutional performance?</h2>
          <p className="text-slate-400 mb-8 text-sm md:text-base">
            Activate multi-role secure login. Support for Super Admins, Bank Admins, District Managers, Branch Managers, and frontline staff.
          </p>
          <button
            id="bottom-cta-btn"
            onClick={onLoginClick}
            className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-8 py-3.5 rounded-lg text-sm cursor-pointer"
          >
            Access Matrix Portal
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 border-t border-slate-900 py-8 text-slate-500 text-xs text-center font-mono">
        <div>&copy; 2026 Matrix Modern Banking KPI Tracker. Built to 100% compliant security, accounting, and multi-tenant isolation specifications.</div>
        <div className="mt-2 text-yellow-500 font-semibold">Developed by Yeabsra Teffera (0924396566)</div>
      </footer>
    </div>
  );
}
