import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { User } from '../../types';
import { Users, KeyRound, CheckCircle2, AlertTriangle, Edit3, Lock, IdCard, User as UserIcon } from 'lucide-react';

export const ParticipantsManagement: React.FC = () => {
  const [participants, setParticipants] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedParticipant, setSelectedParticipant] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // Unified Edit (ID, Name, Password) Modal State
  const [editTarget, setEditTarget] = useState<User | null>(null);
  const [editId, setEditId] = useState('');
  const [editName, setEditName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadParticipants = async () => {
    try {
      setLoading(true);
      const data = await api.getParticipants();
      setParticipants(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to fetch participants');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadParticipants();
  }, []);

  const openEditModal = (p: User) => {
    setEditTarget(p);
    setEditId(p.username);
    setEditName(p.full_name);
    setEditPassword('');
    setModalError(null);
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editId.trim() || !editName.trim()) return;

    setSavingEdit(true);
    setModalError(null);
    setSuccessMsg(null);
    try {
      const payload: { username?: string; full_name?: string; new_password?: string } = {
        username: editId.trim(),
        full_name: editName.trim(),
      };
      if (editPassword.trim() !== '') {
        payload.new_password = editPassword;
      }

      const updated = await api.updateParticipant(editTarget.username, payload);
      setParticipants((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      setSuccessMsg(
        `Updated candidate: ID "${updated.username}", Name "${updated.full_name}"${
          payload.new_password ? ' (password updated)' : ''
        }.`
      );
      setEditTarget(null);
    } catch (err: any) {
      setModalError(err.message || 'Failed to update candidate details');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParticipant || !newPassword) return;

    try {
      const res = await api.resetParticipantPassword(selectedParticipant, newPassword);
      setSuccessMsg(res.message);
      setSelectedParticipant(null);
      setNewPassword('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to reset password');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="font-royal text-xl font-bold text-amber-50 flex items-center space-x-2">
          <Users className="h-5 w-5 text-amber-400" />
          <span>UPSC Candidate Roll Accounts</span>
        </h2>
        <p className="text-xs text-slate-300">
          Explicitly configure each candidate&apos;s Roll ID, Full Name, and Password. Changes apply immediately across login, live monitoring, scorecards, and analytics.
        </p>
      </div>

      {successMsg && (
        <div className="flex items-center space-x-2 rounded-xl bg-emerald-950/60 border border-emerald-700/60 p-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center space-x-2 rounded-xl bg-rose-950/60 border border-rose-700/60 p-3 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-xs text-amber-200/70">Loading candidate roll accounts...</div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {participants.map((p) => (
            <div key={p.id} className="rounded-2xl royal-card p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-base font-extrabold text-amber-100">{p.username}</span>
                <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                  Active Candidate
                </span>
              </div>
              <p className="text-sm font-semibold text-amber-50 mb-4">{p.full_name}</p>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => openEditModal(p)}
                  className="flex items-center justify-center space-x-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-amber-600/20 hover:from-amber-500/30 hover:to-amber-600/30 border border-amber-400/40 py-2 text-xs font-bold text-amber-200 transition"
                >
                  <Edit3 className="h-3.5 w-3.5 text-amber-400" />
                  <span>Edit ID / Name / PW</span>
                </button>

                <button
                  onClick={() => {
                    setSelectedParticipant(p.username);
                    setNewPassword('');
                    setSuccessMsg(null);
                    setErrorMsg(null);
                  }}
                  className="flex items-center justify-center space-x-1.5 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] border border-amber-500/30 py-2 text-xs font-semibold text-amber-100 transition"
                >
                  <KeyRound className="h-3.5 w-3.5 text-amber-400" />
                  <span>Reset Password</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Unified Edit Candidate (ID, Name, Password) Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl royal-card-elevated overflow-hidden shadow-2xl">
            <div className="h-[3px] w-full tricolor-bar" />
            <div className="p-6">
              <h3 className="font-royal text-lg font-bold text-amber-50 mb-1">
                Edit Candidate ({editTarget.username})
              </h3>
              <p className="text-xs text-slate-300 mb-4">
                Update this candidate&apos;s Roll ID, display name, and/or login password.
              </p>

              {modalError && (
                <div className="mb-4 flex items-start space-x-2 rounded-xl bg-rose-950/60 border border-rose-700/60 p-3 text-xs text-rose-200">
                  <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{modalError}</span>
                </div>
              )}

              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-amber-100 mb-1">
                    Participant ID (Login / Roll ID)
                  </label>
                  <div className="relative">
                    <IdCard className="absolute left-3.5 top-2.5 h-4 w-4 text-amber-400/70" />
                    <input
                      type="text"
                      required
                      maxLength={50}
                      value={editId}
                      onChange={(e) => setEditId(e.target.value)}
                      placeholder="e.g. P001 or IAS001"
                      className="w-full rounded-xl border border-amber-500/25 bg-[#081129] pl-10 pr-3.5 py-2 text-xs text-white font-mono outline-none focus:border-amber-400"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Allowed characters: letters, numbers, underscores, hyphens, dots.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-amber-100 mb-1">
                    Candidate Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="absolute left-3.5 top-2.5 h-4 w-4 text-amber-400/70" />
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Enter candidate full name"
                      className="w-full rounded-xl border border-amber-500/25 bg-[#081129] pl-10 pr-3.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-amber-100 mb-1">
                    New Password <span className="text-slate-400 font-normal">(leave blank to keep unchanged)</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-2.5 h-4 w-4 text-amber-400/70" />
                    <input
                      type="password"
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                      placeholder="Enter new password (optional)"
                      className="w-full rounded-xl border border-amber-500/25 bg-[#081129] pl-10 pr-3.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-2">
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => setEditTarget(null)}
                    className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-[#13224a] border border-amber-500/25 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit || !editId.trim() || !editName.trim()}
                    className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 px-5 py-2 text-xs font-extrabold text-slate-950 transition disabled:opacity-50"
                  >
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Quick Password Reset Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl royal-card-elevated p-6 shadow-2xl">
            <h3 className="font-royal text-lg font-bold text-amber-50 mb-1">
              Reset Password for {selectedParticipant}
            </h3>
            <p className="text-xs text-slate-300 mb-4">
              Enter a new secure password for this candidate roll account.
            </p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-amber-100 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full rounded-xl border border-amber-500/25 bg-[#081129] px-3.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedParticipant(null)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-[#13224a] border border-amber-500/25 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 px-5 py-2 text-xs font-extrabold text-slate-950 transition"
                >
                  Save New Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
