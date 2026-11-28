import React from 'react';
import { useAuth } from '../context/AuthContext';
import { AshokaEmblem } from './AshokaEmblem';
import { Shield, User as UserIcon, LogOut } from 'lucide-react';

interface NavbarProps {
  isConnected?: boolean;
  onNavigate?: (view: string) => void;
  currentView?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  isConnected = true,
  onNavigate,
}) => {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-amber-500/25 bg-[#070e22]/90 backdrop-blur-md shadow-lg shadow-black/40">
      {/* Subtle National Tricolor Top Accent */}
      <div className="h-[3px] w-full tricolor-bar opacity-90" />

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Official UPSC Brand Crest */}
        <div
          onClick={() =>
            onNavigate && onNavigate(user?.role === 'admin' ? 'admin_dashboard' : 'participant_dashboard')
          }
          className="flex cursor-pointer items-center space-x-3 transition hover:opacity-90"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-b from-amber-500/15 to-amber-900/15 border border-amber-400/35 shadow-md shadow-amber-900/20 p-1">
            <AshokaEmblem className="w-9 h-9" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-royal text-sm sm:text-base font-extrabold tracking-wider text-amber-100">
                UNION PUBLIC SERVICE COMMISSION
              </span>
              <span className="hidden md:inline-block text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
                UPSC Portal
              </span>
            </div>
            <p className="text-[11px] text-amber-200/70 tracking-wide">
              <span className="font-devanagari text-amber-300/90 mr-1.5">संघ लोक सेवा आयोग</span>
              <span className="hidden sm:inline">&bull; Computer-Based Examination System</span>
            </p>
          </div>
        </div>

        {/* User Info & Connection Badge */}
        {user && (
          <div className="flex items-center space-x-3 sm:space-x-4">
            {/* Live Connection indicator */}
            <div className="flex items-center space-x-2 rounded-full bg-[#0d1938]/90 px-3 py-1 border border-amber-500/25 text-xs">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isConnected
                    ? 'bg-emerald-400 shadow-sm shadow-emerald-400/60 animate-pulse'
                    : 'bg-rose-500'
                }`}
              />
              <span className="text-slate-200 font-medium hidden sm:inline">
                {isConnected ? 'Commission Link Active' : 'Offline / Reconnecting'}
              </span>
            </div>

            {/* Profile Pill */}
            <div className="flex items-center space-x-2.5 rounded-xl bg-[#0e1b3c] px-3 py-1.5 border border-amber-500/30">
              {user.role === 'admin' ? (
                <Shield className="h-4 w-4 text-amber-400" />
              ) : (
                <UserIcon className="h-4 w-4 text-amber-300" />
              )}
              <div className="text-left">
                <p className="text-xs font-bold text-amber-50 leading-tight font-mono">
                  {user.username}
                </p>
                <p className="text-[10px] text-amber-300/80 uppercase tracking-wider">
                  {user.role === 'admin' ? 'Controller' : 'Candidate'}
                </p>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={logout}
              title="Logout"
              className="flex items-center space-x-1.5 rounded-xl bg-[#0e1b3c]/70 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-rose-950/60 hover:text-rose-300 hover:border-rose-700/60 border border-amber-500/15 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
