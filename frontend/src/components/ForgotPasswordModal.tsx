import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { AshokaEmblem } from './AshokaEmblem';
import { KeyRound, Mail, ShieldCheck, Lock, AlertCircle, CheckCircle2, X, RefreshCw, Clock } from 'lucide-react';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  role: 'admin' | 'participant';
  initialUsername: string;
  onClose: () => void;
  onSuccess?: (username: string, newPassword: string) => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  role,
  initialUsername,
  onClose,
  onSuccess,
}) => {
  const [step, setStep] = useState<'request' | 'verify' | 'reset' | 'done'>('request');
  const [username, setUsername] = useState(initialUsername);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<'email' | 'local_preview'>('local_preview');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [expiresIn, setExpiresIn] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep('request');
      setUsername(initialUsername);
      setEmail('');
      setOtp('');
      setPreviewOtp(null);
      setNewPassword('');
      setConfirmPassword('');
      setExpiresIn(0);
      setError(null);
      setInfoMsg(null);
    }
  }, [isOpen, initialUsername]);

  useEffect(() => {
    if (!isOpen || expiresIn <= 0 || step === 'done') return;
    const timer = setInterval(() => {
      setExpiresIn((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, expiresIn, step]);

  if (!isOpen) return null;

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!username.trim()) return;

    setLoading(true);
    setError(null);
    setInfoMsg(null);
    try {
      const res = await api.requestForgotPasswordOtp({
        username: username.trim(),
        email: email.trim() || undefined,
        role,
      });
      setDeliveryMode(res.delivery_mode);
      setPreviewOtp(res.preview_otp || null);
      setExpiresIn(res.expires_in_seconds || 300);
      setInfoMsg(res.message);
      setOtp('');
      setStep('verify');
    } catch (err: any) {
      setError(err.message || 'Failed to generate OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.verifyForgotPasswordOtp({
        username: username.trim(),
        otp: otp.trim(),
      });
      setInfoMsg(res.message);
      setStep('reset');
    } catch (err: any) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.resetPasswordWithOtp({
        username: username.trim(),
        otp: otp.trim(),
        new_password: newPassword,
      });
      setInfoMsg(res.message);
      setStep('done');
      if (onSuccess) {
        onSuccess(username.trim(), newPassword);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-md rounded-3xl royal-card-elevated overflow-hidden shadow-2xl">
        <div className="h-[3px] w-full tricolor-bar" />
        <div className="p-6 sm:p-7">
          {/* Header */}
          <div className="flex items-start justify-between mb-5">
            <div className="flex items-center space-x-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/35 p-1">
                <AshokaEmblem className="w-10 h-10" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block">
                  OTP Verification Recovery
                </span>
                <h3 className="font-royal text-lg font-bold text-amber-50">
                  Forgot Password
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] text-slate-300 hover:text-white border border-amber-500/20 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Step Indicator */}
          <div className="grid grid-cols-3 gap-2 mb-5 text-[10px] font-bold uppercase tracking-wider">
            {[
              { id: 'request', label: '1. Request OTP' },
              { id: 'verify', label: '2. Verify OTP' },
              { id: 'reset', label: '3. New Password' },
            ].map((s, idx) => {
              const stepOrder = { request: 0, verify: 1, reset: 2, done: 3 };
              const active = stepOrder[step] === idx;
              const completed = stepOrder[step] > idx;
              return (
                <div
                  key={s.id}
                  className={`text-center py-1.5 rounded-lg border ${
                    completed
                      ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                      : active
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : 'bg-[#081129]/70 border-amber-500/15 text-slate-400'
                  }`}
                >
                  {s.label}
                </div>
              );
            })}
          </div>

          {error && (
            <div className="mb-4 flex items-start space-x-2 rounded-xl bg-rose-950/60 border border-rose-700/60 p-3 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: REQUEST OTP */}
          {step === 'request' && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-amber-100 mb-1.5">
                  {role === 'admin' ? 'Controller Username / ID' : 'Candidate Roll / Participant ID'}
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={role === 'admin' ? 'admin' : 'P001'}
                  className="w-full rounded-xl border border-amber-500/25 bg-[#081129] px-3.5 py-2.5 text-sm text-white font-mono outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-100 mb-1.5">
                  Email Address <span className="text-slate-400 font-normal">(optional — uses SMTP if configured)</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-amber-400/70" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="candidate@example.com"
                    className="w-full rounded-xl border border-amber-500/25 bg-[#081129] pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-600/25 transition disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <KeyRound className="h-4 w-4" />
                <span>{loading ? 'Generating OTP...' : 'Send 6-Digit OTP'}</span>
              </button>
            </form>
          )}

          {/* STEP 2: VERIFY OTP */}
          {step === 'verify' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {infoMsg && (
                <div className="rounded-xl bg-[#081129]/80 border border-amber-500/25 p-3 text-xs text-slate-200">
                  <p>{infoMsg}</p>
                  {deliveryMode === 'local_preview' && previewOtp && (
                    <div className="mt-2 flex items-center justify-between rounded-lg bg-amber-500/15 border border-amber-400/35 px-3 py-2">
                      <span className="text-[11px] text-amber-200 font-semibold">
                        Verification OTP:
                      </span>
                      <span className="font-mono text-base font-extrabold tracking-widest text-amber-300">
                        {previewOtp}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-amber-100">
                    Enter 6-Digit OTP
                  </label>
                  <span className="inline-flex items-center space-x-1 text-[11px] font-mono text-amber-300">
                    <Clock className="h-3 w-3" />
                    <span>{expiresIn > 0 ? formatCountdown(expiresIn) : 'Expired'}</span>
                  </span>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full rounded-xl border border-amber-500/30 bg-[#081129] px-4 py-3 text-center text-lg font-mono font-bold tracking-[0.45em] text-amber-100 placeholder-slate-600 outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleRequestOtp()}
                  className="inline-flex items-center space-x-1.5 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] border border-amber-500/25 px-3.5 py-2.5 text-xs font-semibold text-amber-100 transition disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-amber-400" />
                  <span>Resend OTP</span>
                </button>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-600/25 transition disabled:opacity-50 flex items-center justify-center space-x-1.5"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{loading ? 'Verifying...' : 'Verify OTP'}</span>
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: SET NEW PASSWORD */}
          {step === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {infoMsg && (
                <div className="flex items-center space-x-2 rounded-xl bg-emerald-950/50 border border-emerald-700/50 p-3 text-xs text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{infoMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-amber-100 mb-1.5">
                  New Password (min 6 characters)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-amber-400/70" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full rounded-xl border border-amber-500/25 bg-[#081129] pl-10 pr-4 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-100 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-amber-400/70" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full rounded-xl border border-amber-500/25 bg-[#081129] pl-10 pr-4 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-emerald-700/25 transition disabled:opacity-50"
              >
                {loading ? 'Updating Password...' : 'Change Password'}
              </button>
            </form>
          )}

          {/* STEP 4: DONE */}
          {step === 'done' && (
            <div className="text-center space-y-4 py-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <h4 className="font-royal text-base font-bold text-amber-50">
                  Password Changed Successfully
                </h4>
                <p className="text-xs text-slate-300 mt-1">
                  {infoMsg || `Your password for ${username} has been updated after OTP verification.`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 py-2.5 text-xs font-extrabold text-slate-950 transition"
              >
                Return to Sign-In
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
