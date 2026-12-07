import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { ExamActivityLog } from '../../types';
import {
  ClipboardList,
  Search,
  Download,
  Trash2,
  Users,
  Clock,
  Calendar,
  FileText,
  RefreshCw,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';

export const ExamLogs: React.FC = () => {
  const [logs, setLogs] = useState<ExamActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [exporting, setExporting] = useState(false);
  const [confirmClearScope, setConfirmClearScope] = useState<'completed' | 'all' | null>(null);
  const [confirmSingleLog, setConfirmSingleLog] = useState<ExamActivityLog | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const data = await api.getExamLogs({ status_filter: statusFilter, search });
      setLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs();
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const blob = await api.exportExamLogsCsv();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'UPSC_Exam_Activity_Logs.csv';
      a.click();
    } catch (err: any) {
      alert(err.message || 'Failed to export exam logs');
    } finally {
      setExporting(false);
    }
  };

  const handleClearScope = async () => {
    if (!confirmClearScope) return;
    try {
      const res = await api.clearExamLogs(confirmClearScope);
      setActionMsg(res.message);
      setConfirmClearScope(null);
      await loadLogs();
    } catch (err: any) {
      alert(err.message || 'Failed to clear exam logs');
    }
  };

  const handleClearSingle = async () => {
    if (!confirmSingleLog) return;
    try {
      await api.clearSingleExamLog(confirmSingleLog.id);
      setLogs((prev) => prev.filter((l) => l.id !== confirmSingleLog.id));
      setActionMsg(`Cleared log entry for "${confirmSingleLog.exam_title}".`);
      setConfirmSingleLog(null);
    } catch (err: any) {
      alert(err.message || 'Failed to clear log entry');
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString();
  };

  const formatTime = (iso: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-royal text-xl font-bold text-amber-50 flex items-center space-x-2">
            <ClipboardList className="h-5 w-5 text-amber-400" />
            <span>Comprehensive Exam Activity Logs</span>
          </h2>
          <p className="text-xs text-slate-300">
            Automatic ledger of every examination conducted, timestamps, attending aspirants (IAS001–IAS004), submission status, and final scores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-amber-400/70" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter exam, paper, or aspirant..."
              className="rounded-xl border border-amber-500/25 bg-[#081129] pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400 w-52"
            />
          </form>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-amber-500/25 bg-[#081129] px-3 py-2 text-xs text-white outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="live">Live</option>
            <option value="paused">Paused</option>
            <option value="ended">Ended</option>
            <option value="results_released">Results Released</option>
          </select>

          <button
            onClick={loadLogs}
            className="p-2 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] border border-amber-500/25 text-amber-300 transition"
            title="Refresh Logs"
          >
            <RefreshCw className="h-4 w-4" />
          </button>

          <button
            onClick={handleExportCsv}
            disabled={exporting || logs.length === 0}
            className="inline-flex items-center space-x-1.5 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] border border-amber-500/30 px-3 py-2 text-xs font-semibold text-amber-100 transition disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5 text-amber-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setConfirmClearScope('completed')}
            disabled={logs.length === 0}
            className="inline-flex items-center space-x-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700/50 px-3 py-2 text-xs font-semibold text-rose-200 transition disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Old Logs</span>
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className="flex items-center space-x-2 rounded-xl bg-emerald-950/60 border border-emerald-700/60 p-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Logs Table / Cards */}
      {loading ? (
        <div className="py-12 text-center text-xs text-amber-200/70">
          Loading examination activity logs...
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-2xl royal-card p-12 text-center text-slate-300">
          <ClipboardList className="h-10 w-10 text-amber-400/50 mx-auto mb-3" />
          <p className="font-bold text-amber-50 text-sm">No Exam Activity Logs Found</p>
          <p className="text-xs text-slate-400 mt-1">Conducted exams and aspirant attendance records will appear here automatically.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {logs.map((log) => (
            <div key={log.id} className="rounded-2xl royal-card p-5 space-y-4">
              {/* Top Meta Row */}
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 border-b border-amber-500/15 pb-3.5">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-base text-amber-50">{log.exam_title}</span>
                    <span
                      className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full ${
                        log.status === 'results_released'
                          ? 'bg-purple-500/15 text-purple-300 border border-purple-400/30'
                          : log.status === 'ended'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                          : log.status === 'live'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                          : 'bg-[#0e1b3c] text-slate-300 border border-amber-500/20'
                      }`}
                    >
                      {log.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
                    <span className="inline-flex items-center space-x-1">
                      <FileText className="h-3.5 w-3.5 text-amber-400" />
                      <span>Paper: <strong className="text-amber-100">{log.paper_title || 'N/A'}</strong></span>
                    </span>
                    <span className="font-mono text-slate-400">Exam ID: {log.exam_id.slice(0, 8)}...</span>
                    {log.paper_id && (
                      <span className="font-mono text-slate-400">Paper ID: {log.paper_id.slice(0, 8)}...</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#081129]/80 border border-amber-500/20 text-slate-200">
                    <Calendar className="h-3.5 w-3.5 text-amber-400" />
                    <span>{formatDate(log.conducted_date)}</span>
                  </div>
                  <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#081129]/80 border border-amber-500/20 text-slate-200 font-mono">
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    <span>{formatTime(log.start_time)} → {formatTime(log.end_time)}</span>
                  </div>
                  <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-indigo-950/60 border border-indigo-400/30 text-indigo-200 font-bold">
                    <Users className="h-3.5 w-3.5 text-indigo-300" />
                    <span>Attended: {log.attended_count} / 4</span>
                  </div>
                  <button
                    onClick={() => setConfirmSingleLog(log)}
                    className="inline-flex items-center space-x-1 rounded-xl bg-rose-950/50 hover:bg-rose-900/70 border border-rose-700/40 px-2.5 py-1.5 text-xs font-semibold text-rose-200 transition"
                    title="Clear this log entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              {/* Aspirants Attendance Table */}
              {log.attendees.length === 0 ? (
                <div className="text-xs text-slate-400 italic py-1">
                  No aspirants entered this examination session yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-amber-500/15 bg-[#081129]/60">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#081129]/90 text-amber-300/80 uppercase tracking-wider text-[10px] font-semibold border-b border-amber-500/15">
                      <tr>
                        <th className="py-2 px-3">Roll ID</th>
                        <th className="py-2 px-3">Aspirant Name</th>
                        <th className="py-2 px-3">Submission Status</th>
                        <th className="py-2 px-3">Correct / Wrong / Skipped</th>
                        <th className="py-2 px-3">Final Score</th>
                        <th className="py-2 px-3">Submitted At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-500/10 text-slate-200">
                      {log.attendees.map((att) => (
                        <tr key={att.roll_id}>
                          <td className="py-2 px-3 font-mono font-bold text-amber-200">{att.roll_id}</td>
                          <td className="py-2 px-3 font-semibold text-amber-50">{att.name}</td>
                          <td className="py-2 px-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                att.status === 'submitted'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-amber-500/15 text-amber-300'
                              }`}
                            >
                              {att.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono text-[11px]">
                            {att.correct_count !== null ? (
                              <>
                                <span className="text-emerald-400">{att.correct_count}C</span>
                                {' / '}
                                <span className="text-rose-400">{att.incorrect_count}W</span>
                                {' / '}
                                <span className="text-slate-400">{att.unanswered_count}S</span>
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-2 px-3 font-mono font-bold text-amber-100">
                            {att.score !== null
                              ? `${att.score} / ${att.max_marks} (${att.percentage}%)`
                              : 'Pending'}
                          </td>
                          <td className="py-2 px-3 font-mono text-[11px] text-slate-400">
                            {formatTime(att.submitted_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Confirm Clear All/Completed Logs Modal */}
      {confirmClearScope && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl royal-card-elevated p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="h-6 w-6 text-amber-400 shrink-0" />
              <h3 className="font-royal text-lg font-bold text-amber-50">Clear Exam Activity Logs</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Clearing logs hides completed log entries from the Exam Logs table. Permanent tests, question papers, and aspirant scorecards remain safely stored in the archive.
            </p>
            <div className="flex justify-end space-x-2.5 pt-2">
              <button
                onClick={() => setConfirmClearScope(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-[#13224a] border border-amber-500/25 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleClearScope}
                className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-bold text-white transition"
              >
                Clear Completed Logs
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear Single Log Modal */}
      {confirmSingleLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl royal-card-elevated p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="h-6 w-6 text-amber-400 shrink-0" />
              <h3 className="font-royal text-lg font-bold text-amber-50">Clear Log Entry</h3>
            </div>
            <p className="text-xs text-slate-300">
              Clear the activity log entry for <strong className="text-amber-100">{confirmSingleLog.exam_title}</strong>?
            </p>
            <div className="flex justify-end space-x-2.5 pt-2">
              <button
                onClick={() => setConfirmSingleLog(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-[#13224a] border border-amber-500/25 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleClearSingle}
                className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-bold text-white transition"
              >
                Clear Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
