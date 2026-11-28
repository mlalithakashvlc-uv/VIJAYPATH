import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Examination } from '../../types';
import { Navbar } from '../../components/Navbar';
import { AshokaEmblem } from '../../components/AshokaEmblem';
import { WaitingRoom } from './WaitingRoom';
import { ExamInterface } from './ExamInterface';
import { ReportCard } from './ReportCard';
import { MistakeReview } from './MistakeReview';
import {
  Calendar,
  Award,
  Play,
  ArrowRight,
  Eye,
  ShieldCheck,
  Edit3,
  Check,
  X
} from 'lucide-react';

export const ParticipantDashboard: React.FC = () => {
  const { user, updateProfileName } = useAuth();
  const [exams, setExams] = useState<Examination[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Inline name edit state
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  // Participant Views: 'dashboard' | 'waiting_room' | 'exam' | 'report' | 'mistakes'
  const [currentView, setCurrentView] = useState<'dashboard' | 'waiting_room' | 'exam' | 'report' | 'mistakes'>('dashboard');
  const [activeExam, setActiveExam] = useState<Examination | null>(null);
  const [activeReportExamId, setActiveReportExamId] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [allExams, hist] = await Promise.all([api.getExams(), api.getExamHistory()]);
      setExams(allExams);
      setHistory(hist);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentView]);

  const handleEnterExam = (exam: Examination) => {
    setActiveExam(exam);
    if (exam.status === 'live') {
      setCurrentView('exam');
    } else {
      setCurrentView('waiting_room');
    }
  };

  const handleOpenReport = (examId: string) => {
    setActiveReportExamId(examId);
    setCurrentView('report');
  };

  const handleOpenMistakes = (examId: string) => {
    setActiveReportExamId(examId);
    setCurrentView('mistakes');
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    setSavingName(true);
    setNameError(null);
    try {
      await updateProfileName(draftName.trim());
      setEditingName(false);
    } catch (err: any) {
      setNameError(err.message || 'Failed to update name');
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col text-slate-100">
      <Navbar onNavigate={() => setCurrentView('dashboard')} />

      {/* Sub-view router */}
      {currentView === 'waiting_room' && activeExam && (
        <WaitingRoom
          exam={activeExam}
          participantId={user?.username || 'P001'}
          onExamStarted={() => setCurrentView('exam')}
          onBack={() => setCurrentView('dashboard')}
        />
      )}

      {currentView === 'exam' && activeExam && (
        <ExamInterface
          examId={activeExam.id}
          participantId={user?.username || 'P001'}
          onSubmitted={(examId) => {
            setActiveReportExamId(examId);
            setCurrentView('report');
          }}
        />
      )}

      {currentView === 'report' && activeReportExamId && (
        <ReportCard
          examId={activeReportExamId}
          participantId={user?.username || 'P001'}
          onReviewMistakes={(id) => handleOpenMistakes(id)}
          onBackToDashboard={() => setCurrentView('dashboard')}
        />
      )}

      {currentView === 'mistakes' && activeReportExamId && (
        <MistakeReview
          examId={activeReportExamId}
          participantId={user?.username || 'P001'}
          onBackToReport={() => setCurrentView('report')}
        />
      )}

      {currentView === 'dashboard' && (
        <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 flex-1 space-y-8">
          {/* Candidate Dossier Header Card */}
          <div className="rounded-3xl royal-card-elevated p-6 sm:p-8 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative z-10">
              <div className="flex items-center space-x-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/35 p-1">
                  <AshokaEmblem className="w-13 h-13" />
                </div>
                <div>
                  <span className="text-[11px] uppercase font-mono font-bold tracking-widest text-amber-400">
                    UPSC Candidate Dossier
                  </span>
                  {editingName ? (
                    <form onSubmit={handleSaveName} className="mt-1 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        placeholder="Enter your name"
                        className="rounded-xl border border-amber-400/50 bg-[#081129] px-3 py-1.5 text-sm font-semibold text-amber-50 outline-none focus:border-amber-300"
                      />
                      <button
                        type="submit"
                        disabled={savingName || !draftName.trim()}
                        className="inline-flex items-center space-x-1 rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{savingName ? 'Saving...' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={savingName}
                        onClick={() => {
                          setEditingName(false);
                          setNameError(null);
                        }}
                        className="inline-flex items-center space-x-1 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] border border-amber-500/25 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      {nameError && <span className="text-xs text-rose-400">{nameError}</span>}
                    </form>
                  ) : (
                    <div className="flex items-center space-x-2.5">
                      <h1 className="font-royal text-xl sm:text-2xl font-bold text-amber-50">
                        {user?.full_name}
                      </h1>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftName(user?.full_name || '');
                          setEditingName(true);
                          setNameError(null);
                        }}
                        title="Change Candidate Name"
                        className="inline-flex items-center space-x-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 px-2 py-1 text-[11px] font-semibold text-amber-200 transition"
                      >
                        <Edit3 className="h-3 w-3 text-amber-400" />
                        <span>Edit Name</span>
                      </button>
                    </div>
                  )}
                  <p className="text-xs text-slate-300 font-mono mt-0.5">
                    Roll / Participant ID: <strong className="text-amber-300">{user?.username}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 text-xs">
                <span className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 font-bold">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Commission Verified Session</span>
                </span>
              </div>
            </div>
          </div>

          {/* Available Examinations Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-royal text-lg font-bold text-amber-100 flex items-center space-x-2">
                <Calendar className="h-5 w-5 text-amber-400" />
                <span>Scheduled &amp; Live UPSC Examinations</span>
              </h2>
              <span className="text-xs text-amber-200/70">
                Simultaneous Examination Hall
              </span>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading ? (
                <div className="col-span-full py-12 text-center text-amber-200/60 text-xs">
                  Loading Commission examination sessions...
                </div>
              ) : exams.length === 0 ? (
                <div className="col-span-full rounded-2xl royal-card p-8 text-center text-slate-300 text-xs">
                  No examinations scheduled at this time.
                </div>
              ) : (
                exams.map((exam) => {
                  const isLive = exam.status === 'live';
                  const isScheduled = exam.status === 'scheduled';
                  const isResultsReleased = exam.status === 'results_released';

                  return (
                    <div
                      key={exam.id}
                      className="rounded-2xl royal-card p-5 flex flex-col justify-between space-y-4 hover:border-amber-400/50 transition"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full ${isLive
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 animate-pulse'
                              : isResultsReleased
                                ? 'bg-purple-500/15 text-purple-300 border border-purple-400/30'
                                : isScheduled
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                          >
                            {exam.status.replace('_', ' ')}
                          </span>
                          <span className="text-xs text-amber-200/80 font-mono">
                            {exam.duration_minutes} Mins
                          </span>
                        </div>

                        <h3 className="font-bold text-amber-50 text-base mb-1">
                          {exam.title}
                        </h3>
                        <p className="text-xs text-slate-300/80 line-clamp-2 mb-3">
                          {exam.description || 'Simultaneous UPSC examination session.'}
                        </p>

                        <div className="text-[11px] text-slate-300 space-y-1">
                          <div>Questions: <strong className="text-amber-100 font-mono">{exam.total_questions}</strong></div>
                          <div>Positive: <strong className="text-emerald-400">+{exam.positive_marks}</strong> &bull; Negative: <strong className="text-rose-400">-{exam.negative_marking}</strong></div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="pt-3 border-t border-amber-500/15">
                        {isLive && (
                          <button
                            onClick={() => handleEnterExam(exam)}
                            className="w-full flex items-center justify-center space-x-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-700/30 transition"
                          >
                            <Play className="h-3.5 w-3.5 fill-white" />
                            <span>Enter Examination Hall</span>
                          </button>
                        )}

                        {isScheduled && (
                          <button
                            onClick={() => handleEnterExam(exam)}
                            className="w-full flex items-center justify-center space-x-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-600/20 transition"
                          >
                            <span>Enter Briefing Room</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {isResultsReleased && (
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleOpenReport(exam.id)}
                              className="flex-1 flex items-center justify-center space-x-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/30 py-2 text-xs font-semibold transition"
                            >
                              <Award className="h-3.5 w-3.5 text-amber-400" />
                              <span>Score Card</span>
                            </button>
                            <button
                              onClick={() => handleOpenMistakes(exam.id)}
                              className="flex-1 flex items-center justify-center space-x-1 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 border border-indigo-400/30 py-2 text-xs font-semibold transition"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Solutions</span>
                            </button>
                          </div>
                        )}

                        {exam.status === 'ended' && !isResultsReleased && (
                          <div className="text-center py-2 text-xs text-amber-300 font-semibold bg-amber-950/35 rounded-xl border border-amber-600/40">
                            Results Awaiting Commission Release
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Past Released Results Section */}
          {history.length > 0 && (
            <div className="space-y-4 pt-4">
              <h2 className="font-royal text-lg font-bold text-amber-100 flex items-center space-x-2">
                <Award className="h-5 w-5 text-amber-400" />
                <span>My Official UPSC Scorecards</span>
              </h2>

              <div className="rounded-2xl royal-card overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#081129]/90 text-amber-300/80 uppercase tracking-wider font-semibold border-b border-amber-500/20">
                    <tr>
                      <th className="py-3 px-4">Examination Title</th>
                      <th className="py-3 px-4">Marks</th>
                      <th className="py-3 px-4">Percentage</th>
                      <th className="py-3 px-4">Accuracy</th>
                      <th className="py-3 px-4 text-right">Dossier Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-500/10 text-slate-200">
                    {history.map((h, idx) => {
                      const res = h.my_result;
                      if (!res) return null;
                      return (
                        <tr key={idx} className="hover:bg-[#13224a]/50 transition">
                          <td className="py-3 px-4 font-bold text-amber-50">{h.exam.title}</td>
                          <td className="py-3 px-4 font-mono font-bold text-amber-100">
                            {res.total_score} / {res.max_possible_marks}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-amber-300">
                            {res.percentage}%
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-indigo-300">
                            {res.accuracy}%
                          </td>
                          <td className="py-3 px-4 text-right space-x-2">
                            <button
                              onClick={() => handleOpenReport(h.exam.id)}
                              className="inline-flex items-center space-x-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-400/30 px-2.5 py-1 text-xs font-semibold hover:bg-amber-500/25 transition"
                            >
                              <span>Score Card</span>
                            </button>
                            <button
                              onClick={() => handleOpenMistakes(h.exam.id)}
                              className="inline-flex items-center space-x-1 rounded-lg bg-indigo-500/15 text-indigo-300 border border-indigo-400/30 px-2.5 py-1 text-xs font-semibold hover:bg-indigo-500/25 transition"
                            >
                              <span>Review Mistakes</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
};
