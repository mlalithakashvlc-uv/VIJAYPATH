import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { AshokaEmblem } from '../components/AshokaEmblem';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';
import { Shield, Lock, User, ArrowLeft, AlertCircle } from 'lucide-react';

interface AdminLoginPageProps {
  onBack: () => void;
  onSuccess: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onBack, onSuccess }) => {
  const { login } = useAuth();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('AdminPass@2026');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const role = await login(username, password);
      if (role !== 'admin') {
        setError('Unauthorized: Account is not an administrator.');
        return;
      }
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md">
        {/* Back Link */}
        <button
          onClick={onBack}
          className="flex items-center space-x-2 text-xs font-semibold text-amber-200/75 hover:text-amber-200 mb-6 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to UPSC Commission Portal</span>
        </button>

        {/* Card */}
        <div className="rounded-3xl royal-card-elevated overflow-hidden shadow-2xl">
          <div className="h-[3px] w-full tricolor-bar" />
          <div className="p-8">
            <div className="flex items-center space-x-3.5 mb-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/35 p-1">
                <AshokaEmblem className="w-12 h-12" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block">
                  Union Public Service Commission
                </span>
                <h2 className="font-royal text-xl font-bold text-amber-50">Controller Authentication</h2>
                <p className="text-xs text-slate-300/80">Exclusive Examination Management Console</p>
              </div>
            </div>

            {error && (
              <div className="mb-5 flex items-start space-x-2 rounded-xl bg-rose-950/60 border border-rose-700/60 p-3 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-amber-100/90 mb-1.5">
                  Controller Username / ID
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-amber-400/70" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin"
                    className="w-full rounded-xl border border-amber-500/25 bg-[#081129]/90 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-amber-100/90">
                    Secure Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2 transition"
                  >
                    Forgot Password? (OTP)
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-amber-400/70" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter controller password"
                    className="w-full rounded-xl border border-amber-500/25 bg-[#081129]/90 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-600/25 transition disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <Shield className="h-4 w-4" />
                <span>{loading ? 'Authenticating...' : 'Sign In as Controller'}</span>
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-amber-500/15 text-center text-[11px] text-amber-200/60">
              Protected Commission endpoint with server-side authority verification.
            </div>
          </div>
        </div>
      </div>

      <ForgotPasswordModal
        isOpen={showForgotModal}
        role="admin"
        initialUsername={username}
        onClose={() => setShowForgotModal(false)}
        onSuccess={(uname, newPw) => {
          setUsername(uname);
          setPassword(newPw);
          setError(null);
        }}
      />
    </div>
  );
};
