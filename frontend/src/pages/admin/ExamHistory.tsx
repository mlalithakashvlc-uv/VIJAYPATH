import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { History, Search, Eye, Trash2, AlertTriangle, CheckCircle2, Activity } from 'lucide-react';

interface ExamHistoryProps {
  onSelectExam: (examId: string) => void;
  onMonitorExam?: (examId: string) => void;
}

export const ExamHistory: React.FC<ExamHistoryProps> = ({ onSelectExam, onMonitorExam }) => {
  const [history, setHistory] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const data = await api.getExamHistory();
      setHistory(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteExam(deleteTarget.id);
      setHistory((prev) => prev.filter((item) => item.exam.id !== deleteTarget.id));
      setSuccessMsg(`Deleted examination "${deleteTarget.title}" and its associated records.`);
      setDeleteTarget(null);
    } catch (err: any) {
      alert(err.message || 'Failed to delete examination');
    } finally {
      setDeleting(false);
    }
  };

  const filteredHistory = history.filter((item) =>
    item.exam.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-royal text-xl font-bold text-amber-50 flex items-center space-x-2">
            <History className="h-5 w-5 text-amber-400" />
            <span>UPSC Examination Archive &amp; Tests</span>
          </h2>
          <p className="text-xs text-slate-300">
            All scheduled and completed tests are permanently stored. Manage, inspect analytics, or manually delete unwanted tests.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-amber-400/70" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by exam title..."
            className="w-full rounded-xl border border-amber-500/25 bg-[#081129] pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center space-x-2 rounded-xl bg-emerald-950/60 border border-emerald-700/60 p-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="rounded-2xl royal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#081129]/90 text-amber-300/80 uppercase tracking-wider font-semibold border-b border-amber-500/20">
              <tr>
                <th className="py-3 px-4">Examination Title</th>
                <th className="py-3 px-4">Conducted Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Submissions</th>
                <th className="py-3 px-4">Average Score</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-500/10 text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-amber-200/60">
                    Loading examination archive...
                  </td>
                </tr>
              ) : filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No matching examinations found in archive.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((item) => {
                  const e = item.exam;
                  const resList = item.results || [];
                  const avgScore =
                    resList.length > 0
                      ? (resList.reduce((acc: number, cur: any) => acc + cur.total_score, 0) / resList.length).toFixed(2)
                      : 'N/A';

                  return (
                    <tr key={e.id} className="hover:bg-[#13224a]/50 transition">
                      <td className="py-3 px-4 font-bold text-amber-50">
                        {e.title}
                      </td>
                      <td className="py-3 px-4 text-slate-300 font-mono">
                        {e.actual_start_time ? new Date(e.actual_start_time).toLocaleDateString() : 'Scheduled'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            e.status === 'results_released'
                              ? 'bg-purple-500/15 text-purple-300'
                              : e.status === 'ended'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {e.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        {item.submitted_count} / {item.total_attempts || 4}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                        {avgScore} / {e.total_marks}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {onMonitorExam && (
                            <button
                              onClick={() => onMonitorExam(e.id)}
                              className="inline-flex items-center space-x-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 border border-indigo-400/30 px-2.5 py-1 text-xs font-semibold transition"
                            >
                              <Activity className="h-3 w-3" />
                              <span>Monitor</span>
                            </button>
                          )}
                          <button
                            onClick={() => onSelectExam(e.id)}
                            className="inline-flex items-center space-x-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/30 px-2.5 py-1 text-xs font-semibold transition"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Analytics</span>
                          </button>
                          <button
                            onClick={() => setDeleteTarget(e)}
                            className="inline-flex items-center space-x-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 border border-rose-700/50 px-2.5 py-1 text-xs font-semibold transition"
                            title="Delete Examination"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Delete Exam Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl royal-card-elevated overflow-hidden shadow-2xl">
            <div className="h-[3px] w-full tricolor-bar" />
            <div className="p-6 space-y-4">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="h-6 w-6 text-rose-400 shrink-0" />
                <h3 className="font-royal text-lg font-bold text-amber-50">Delete Examination</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Are you sure you want to permanently delete <strong className="text-amber-100">{deleteTarget.title}</strong>? All aspirant attempts, answers, scorecards, and log records for this test will be permanently removed.
              </p>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-[#13224a] border border-amber-500/25 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="rounded-xl bg-rose-600 hover:bg-rose-500 px-5 py-2 text-xs font-bold text-white transition disabled:opacity-50"
                >
                  {deleting ? 'Deleting...' : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
