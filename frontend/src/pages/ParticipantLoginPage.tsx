import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { AshokaEmblem } from '../components/AshokaEmblem';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';
import { Lock, ArrowLeft, AlertCircle, Check } from 'lucide-react';

interface ParticipantLoginPageProps {
  onBack: () => void;
  onSuccess: () => void;
}

interface PresetCandidate {
  id: string;
  name: string;
  defaultPw: string;
}

const DEFAULT_PASSWORDS: Record<string, string> = {
  P001: 'Pass@P001',
  P002: 'Pass@P002',
  P003: 'Pass@P003',
  P004: 'Pass@P004',
};

const DEFAULT_PARTICIPANT_PRESETS: PresetCandidate[] = [
  { id: 'P001', name: 'Alice (P001)', defaultPw: 'Pass@P001' },
  { id: 'P002', name: 'Bob (P002)', defaultPw: 'Pass@P002' },
  { id: 'P003', name: 'Charlie (P003)', defaultPw: 'Pass@P003' },
  { id: 'P004', name: 'Diana (P004)', defaultPw: 'Pass@P004' },
];

export const ParticipantLoginPage: React.FC<ParticipantLoginPageProps> = ({ onBack, onSuccess }) => {
  const { login } = useAuth();
  const [presets, setPresets] = useState<PresetCandidate[]>(DEFAULT_PARTICIPANT_PRESETS);
  const [selectedId, setSelectedId] = useState('P001');
  const [password, setPassword] = useState('Pass@P001');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  useEffect(() => {
    api.getParticipantDirectory()
      .then((directory) => {
        if (!Array.isArray(directory) || directory.length === 0) return;
        const livePresets: PresetCandidate[] = directory.map((item) => ({
          id: item.username,
          name: `${item.full_name} (${item.username})`,
          defaultPw: DEFAULT_PASSWORDS[item.username] || '',
        }));
        setPresets(livePresets);
        setSelectedId(livePresets[0].id);
        setPassword(livePresets[0].defaultPw);
      })
      .catch(() => {
        // Fallback silently to default presets
      });
  }, []);

  const handleSelectPreset = (p: PresetCandidate) => {
    setSelectedId(p.id);
    setPassword(p.defaultPw);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const role = await login(selectedId.trim(), password);
      if (role !== 'participant') {
        setError('Unauthorized: Account is not a participant.');
        return;
      }
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md">
        <button
          onClick={onBack}
          className="flex items-center space-x-2 text-xs font-semibold text-amber-200/75 hover:text-amber-200 mb-6 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to UPSC Commission Portal</span>
        </button>

        <div className="rounded-3xl royal-card-elevated overflow-hidden shadow-2xl">
          <div className="h-[3px] w-full tricolor-bar" />
          <div className="p-8">
            <div className="flex items-center space-x-3.5 mb-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 border border-amber-400/35 p-1">
                <AshokaEmblem className="w-12 h-12" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block">
                  Union Public Service Commission
                </span>
                <h2 className="font-royal text-xl font-bold text-amber-50">Candidate Sign-In</h2>
                <p className="text-xs text-slate-300/80">Select or enter your UPSC Roll ID</p>
              </div>
            </div>

            {/* Dynamic Preset Buttons from Live Directory */}
            <div className="mb-6">
              <label className="block text-xs font-semibold text-amber-100/80 mb-2">
                Select Candidate Roll Account:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {presets.map((p) => {
                  const isSelected = selectedId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPreset(p)}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition text-left ${
                        isSelected
                          ? 'border-amber-400 bg-indigo-950/80 text-amber-100 shadow-md shadow-amber-900/25'
                          : 'border-amber-500/15 bg-[#081129]/70 text-slate-300 hover:border-amber-500/40 hover:text-white'
                      }`}
                    >
                      <span className="truncate pr-1">{p.name}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                    </button>
                  );
                })}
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
                  Candidate Roll / Participant ID
                </label>
                <input
                  type="text"
                  required
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  placeholder="Enter Participant ID"
                  className="w-full rounded-xl border border-amber-500/25 bg-[#081129]/90 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none transition font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-amber-100/90">
                    Password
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
                    placeholder="Enter candidate password"
                    className="w-full rounded-xl border border-amber-500/25 bg-[#081129]/90 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 rounded-xl bg-gradient-to-r from-indigo-700 via-blue-700 to-indigo-800 hover:from-indigo-600 hover:to-blue-600 border border-amber-400/40 py-3 text-sm font-bold text-amber-50 shadow-lg shadow-indigo-950/60 transition disabled:opacity-50"
              >
                {loading ? 'Authenticating...' : `Enter Examination Portal as ${selectedId}`}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-amber-500/15 text-center text-[11px] text-amber-200/60">
              Strict isolation: Each candidate accesses only their private UPSC sessions &amp; scorecards.
            </div>
          </div>
        </div>
      </div>

      <ForgotPasswordModal
        isOpen={showForgotModal}
        role="participant"
        initialUsername={selectedId}
        onClose={() => setShowForgotModal(false)}
        onSuccess={(uname, newPw) => {
          setSelectedId(uname);
          setPassword(newPw);
          setError(null);
        }}
      />
    </div>
  );
};
