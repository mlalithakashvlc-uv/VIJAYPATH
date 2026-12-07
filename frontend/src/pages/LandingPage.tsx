import React from 'react';
import { Shield, Users, FileText, Activity, Award, ArrowRight, Landmark } from 'lucide-react';
import { AshokaEmblem } from '../components/AshokaEmblem';

interface LandingPageProps {
  onSelectRole: (role: 'admin' | 'participant') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onSelectRole }) => {
  return (
    <div className="min-h-screen bg-transparent text-slate-100 flex flex-col justify-between">
      {/* Top Sovereign Header */}
      <header className="border-b border-amber-500/25 bg-[#070e22]/85 backdrop-blur-md sticky top-0 z-30 shadow-lg shadow-black/40">
        <div className="h-[3px] w-full tricolor-bar opacity-90" />
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-b from-amber-500/15 to-amber-900/15 border border-amber-400/40 shadow-lg shadow-amber-500/10 p-1">
              <AshokaEmblem className="w-10 h-10" />
            </div>
            <div>
              <span className="font-royal text-base sm:text-lg font-extrabold tracking-wider text-amber-100 block leading-tight">
                UNION PUBLIC SERVICE COMMISSION
              </span>
              <span className="text-[11px] text-amber-300/80 tracking-wide">
                <span className="font-devanagari mr-1.5">संघ लोक सेवा आयोग</span>
                &bull; Dholpur House, New Delhi
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => onSelectRole('participant')}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-amber-100 hover:text-white hover:bg-[#101e42] border border-amber-500/30 transition"
            >
              Aspirant Login
            </button>
            <button
              onClick={() => onSelectRole('admin')}
              className="rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-600/25 transition"
            >
              Controller Portal
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-6xl mx-auto px-6 py-12 flex-1 flex flex-col justify-center">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-xs font-semibold tracking-wide mb-6 shadow-inner">
            <Landmark className="h-3.5 w-3.5 text-amber-400" />
            <span>Government of India &bull; Sovereign Computer-Based Examination Portal</span>
          </div>

          <div className="flex justify-center mb-5">
            <AshokaEmblem className="w-28 h-28 drop-shadow-[0_0_24px_rgba(234,179,8,0.35)]" />
          </div>

          <h1 className="font-royal text-3xl sm:text-5xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-200 to-amber-400 leading-tight mb-4">
            Union Public Service Commission
          </h1>
          <p className="text-sm sm:text-base font-semibold uppercase tracking-[0.22em] text-indigo-200/90 mb-5">
            Online Examination &amp; Merit Evaluation System
          </p>
          <p className="text-sm sm:text-base text-slate-300/90 leading-relaxed max-w-2xl mx-auto">
            Authoritative examination hall with multi-format question paper parsing, simultaneous real-time distribution,
            disconnection recovery, server-side UPSC marking, and merit analytics.
          </p>
        </div>

        {/* Portal Selection Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto w-full mb-14">
          {/* Controller / Admin Card */}
          <div
            onClick={() => onSelectRole('admin')}
            className="group cursor-pointer rounded-3xl royal-card-elevated p-8 hover:border-amber-400/70 hover:shadow-amber-500/15 transition-all duration-300"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-300 group-hover:scale-105 transition">
                <Shield className="h-7 w-7" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300 bg-amber-500/15 border border-amber-400/30 px-3 py-1 rounded-full">
                Controller Console
              </span>
            </div>
            <h2 className="font-royal text-2xl font-bold text-amber-50 mb-3 group-hover:text-amber-300 transition">
              Commission Administrator
            </h2>
            <p className="text-sm text-slate-300/85 mb-6 leading-relaxed">
              Upload UPSC question papers (PDF, CSV, Word, TXT), validate answer keys, launch simultaneous sessions,
              monitor all 4 aspirants live, and publish official merit rankings.
            </p>
            <div className="flex items-center space-x-2 text-sm font-bold text-amber-400 group-hover:translate-x-1 transition">
              <span>Enter Controller Console</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </div>

          {/* Aspirant / Participant Card */}
          <div
            onClick={() => onSelectRole('participant')}
            className="group cursor-pointer rounded-3xl royal-card-elevated p-8 hover:border-indigo-400/70 hover:shadow-indigo-500/15 transition-all duration-300"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 border border-indigo-400/35 text-indigo-300 group-hover:scale-105 transition">
                <Users className="h-7 w-7" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-indigo-200 bg-indigo-500/15 border border-indigo-400/30 px-3 py-1 rounded-full">
                4 Aspirants (IAS001–IAS004)
              </span>
            </div>
            <h2 className="font-royal text-2xl font-bold text-amber-50 mb-3 group-hover:text-indigo-300 transition">
              Aspirant Examination Hall
            </h2>
            <p className="text-sm text-slate-300/85 mb-6 leading-relaxed">
              Authenticate with Roll ID (IAS001–IAS004). Join the briefing room, attempt UPSC-style examinations with
              OMR question palette and offline sync, and inspect your official scorecard.
            </p>
            <div className="flex items-center space-x-2 text-sm font-bold text-indigo-300 group-hover:translate-x-1 transition">
              <span>Sign in as Aspirant</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Institutional Feature Highlights Grid */}
        <div className="grid sm:grid-cols-3 gap-6 max-w-4xl mx-auto w-full text-left">
          <div className="p-5 rounded-2xl royal-card">
            <FileText className="h-5 w-5 text-amber-400 mb-3" />
            <h4 className="text-sm font-bold text-amber-50 mb-1">Question Paper Engine</h4>
            <p className="text-xs text-slate-300/80">PDF, CSV, Word DOC/DOCX, and TXT ingestion with OCR &amp; commission key validation.</p>
          </div>
          <div className="p-5 rounded-2xl royal-card">
            <Activity className="h-5 w-5 text-emerald-400 mb-3" />
            <h4 className="text-sm font-bold text-amber-50 mb-1">Real-Time Exam Hall</h4>
            <p className="text-xs text-slate-300/80">Authoritative backend countdown, live pause/extend controls, and offline recovery.</p>
          </div>
          <div className="p-5 rounded-2xl royal-card">
            <Award className="h-5 w-5 text-indigo-300 mb-3" />
            <h4 className="text-sm font-bold text-amber-50 mb-1">Merit &amp; Solution Dossier</h4>
            <p className="text-xs text-slate-300/80">Official UPSC-style scorecards, mistake explanations, rankings, and PDF/Excel exports.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-amber-500/20 bg-[#050a18]/80 py-5 text-center text-xs text-amber-200/60">
        &copy; 2026 Union Public Service Commission Examination Portal &bull; <span className="font-devanagari">सत्यमेव जयते</span>
      </footer>
    </div>
  );
};
