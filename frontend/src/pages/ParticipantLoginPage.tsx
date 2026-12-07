import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { AshokaEmblem } from '../components/AshokaEmblem';
import { ArrowLeft, AlertCircle, Check } from 'lucide-react';

interface ParticipantLoginPageProps {
  onBack: () => void;
  onSuccess: () => void;
}

interface PresetAspirant {
  id: string;
  name: string;
}

const DEFAULT_ASPIRANT_PRESETS: PresetAspirant[] = [
  { id: 'IAS001', name: 'JYOSHNA (IAS001)' },
  { id: 'IAS002', name: 'AKASH (IAS002)' },
  { id: 'IAS003', name: 'ISHAA (IAS003)' },
  { id: 'IAS004', name: 'SAMYUKTHA (IAS004)' },
];

export const ParticipantLoginPage: React.FC<ParticipantLoginPageProps> = ({ onBack, onSuccess }) => {
  const { login } = useAuth();
  const [presets, setPresets] = useState<PresetAspirant[]>(DEFAULT_ASPIRANT_PRESETS);
  const [selectedId, setSelectedId] = useState('IAS001');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getParticipantDirectory()
      .then((directory) => {
        if (!Array.isArray(directory) || directory.length === 0) return;
        const livePresets: PresetAspirant[] = directory.map((item) => ({
          id: item.username,
          name: `${item.full_name} (${item.username})`,
        }));
        setPresets(livePresets);
        setSelectedId(livePresets[0].id);
      })
      .catch(() => {
        // Fallback silently to default presets
      });
  }, []);

  const handleSelectPreset = (p: PresetAspirant) => {
    setSelectedId(p.id);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const role = await login(selectedId.trim());
      if (role !== 'participant') {
        setError('Unauthorized: Account is not an aspirant.');
        return;
      }
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Sign-in failed. Please verify your Aspirant Roll ID.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-lg">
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
                <h2 className="font-royal text-xl font-bold text-amber-50 uppercase tracking-wide">
                  ASPIRANT SIGN-IN
                </h2>
                <p className="text-xs text-slate-300/80">Select or enter your UPSC Roll ID</p>
              </div>
            </div>

            {/* Dynamic 2x2 Preset Buttons without text truncation */}
            <div className="mb-6">
              <label className="block text-xs font-semibold text-amber-100/80 mb-2">
                Select Aspirant Roll Account:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {presets.map((p) => {
                  const isSelected = selectedId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPreset(p)}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-semibold transition text-left ${
                        isSelected
                          ? 'border-amber-400 bg-indigo-950/80 text-amber-100 shadow-md shadow-amber-900/25'
                          : 'border-amber-500/15 bg-[#081129]/70 text-slate-300 hover:border-amber-500/40 hover:text-white'
                      }`}
                    >
                      <span className="whitespace-nowrap">{p.name}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-amber-400 shrink-0 ml-1.5" />}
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
                  Aspirant Roll / Participant ID
                </label>
                <input
                  type="text"
                  required
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  placeholder="Enter Aspirant Roll ID (e.g. IAS001)"
                  className="w-full rounded-xl border border-amber-500/25 bg-[#081129]/90 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 outline-none transition font-mono"
                />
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
              Strict isolation: Each aspirant accesses only their private UPSC sessions &amp; scorecards.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
