import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { EvaluationResult, Examination } from '../../types';
import { AshokaEmblem } from '../../components/AshokaEmblem';
import {
  Award,
  Download,
  AlertCircle,
  Clock,
  CheckCircle,
  XCircle,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  FileText
} from 'lucide-react';

interface ReportCardProps {
  examId: string;
  participantId: string;
  onReviewMistakes: (examId: string) => void;
  onBackToDashboard: () => void;
}

export const ReportCard: React.FC<ReportCardProps> = ({
  examId,
  participantId,
  onReviewMistakes,
  onBackToDashboard
}) => {
  const [data, setData] = useState<{
    exam: Examination;
    participant_name: string;
    result: EvaluationResult;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    async function loadReport() {
      try {
        setLoading(true);
        const res = await api.getReportCard(examId, participantId);
        setData(res);
      } catch (err: any) {
        setError(err.message || 'Failed to load report card. Results may not be released yet.');
      } finally {
        setLoading(false);
      }
    }
    loadReport();
  }, [examId, participantId]);

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      const blob = await api.downloadReportCardPdf(examId, participantId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Report_Card_${participantId}.pdf`;
      a.click();
    } catch (err: any) {
      alert(err.message || 'Failed to download PDF report');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-amber-100">
        <p className="text-sm font-semibold font-royal tracking-wide">
          Generating Official UPSC Statement of Marks...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 text-center">
        <div className="rounded-2xl royal-card p-8">
          <AlertCircle className="h-12 w-12 text-amber-400 mx-auto mb-4" />
          <h3 className="font-royal text-lg font-bold text-amber-50 mb-2">
            Results Pending Commission Release
          </h3>
          <p className="text-xs text-slate-300 mb-6">
            {error || 'The Controller of Examinations has not yet released the examination results. Please check back shortly.'}
          </p>
          <button
            onClick={onBackToDashboard}
            className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 px-5 py-2 text-xs font-extrabold text-slate-950 transition"
          >
            Return to Candidate Dashboard
          </button>
        </div>
      </div>
    );
  }

  const { exam, participant_name, result } = data;
  const totalMin = Math.floor(result.total_time_seconds / 60);
  const totalSec = Math.floor(result.total_time_seconds % 60);

  return (
    <div className="space-y-6 max-w-4xl mx-auto py-6 px-4">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBackToDashboard}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-amber-200/80 hover:text-amber-200 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Candidate Dashboard</span>
        </button>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="inline-flex items-center space-x-1.5 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] border border-amber-500/30 px-3.5 py-2 text-xs font-semibold text-amber-100 transition"
          >
            <Download className="h-4 w-4 text-amber-400" />
            <span>{downloading ? 'Downloading...' : 'Download Official PDF'}</span>
          </button>
          <button
            onClick={() => onReviewMistakes(examId)}
            className="inline-flex items-center space-x-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-600/25 transition"
          >
            <span>Review Answer Key &amp; Mistakes</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Score Hero Card */}
      <div className="rounded-3xl royal-card-elevated overflow-hidden shadow-2xl relative">
        <div className="h-[3px] w-full tricolor-bar" />
        {/* Faint Seal Watermark inside Scorecard */}
        <div className="absolute right-6 top-5 opacity-[0.14] pointer-events-none">
          <AshokaEmblem className="w-32 h-32" variant="watermark" />
        </div>

        <div className="p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 relative z-10">
          <div className="flex items-start space-x-4">
            <div className="hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/35 p-1 shrink-0">
              <AshokaEmblem className="w-12 h-12" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                Union Public Service Commission &bull; Statement of Marks
              </span>
              <h1 className="font-royal text-2xl sm:text-3xl font-extrabold text-amber-50 mt-1 mb-2">
                {exam.title}
              </h1>
              <p className="text-xs text-slate-300">
                Roll ID: <strong className="text-amber-300 font-mono">{participantId}</strong> ({participant_name}) &bull; Date: {exam.actual_start_time ? new Date(exam.actual_start_time).toLocaleDateString() : 'Today'}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="font-mono text-4xl sm:text-5xl font-black text-amber-50">
              {result.total_score} <span className="text-xl sm:text-2xl text-amber-300/60 font-normal">/ {result.max_possible_marks}</span>
            </div>
            <div className="text-base font-bold text-emerald-400 mt-1">
              {result.percentage}% Final Score
            </div>
          </div>
        </div>
      </div>

      {/* Metric Breakdown Grid */}
      <div className="grid sm:grid-cols-4 gap-4">
        <div className="rounded-2xl royal-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
            <span>Accuracy Rate</span>
            <Award className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-50">{result.accuracy}%</div>
          <p className="text-[11px] text-slate-400 mt-1">Correct / Attempted</p>
        </div>

        <div className="rounded-2xl royal-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
            <span>Attempt Rate</span>
            <FileText className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-50">{result.attempt_rate}%</div>
          <p className="text-[11px] text-slate-400 mt-1">Attempted / Total</p>
        </div>

        <div className="rounded-2xl royal-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
            <span>Total Time Taken</span>
            <Clock className="h-4 w-4 text-purple-300" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-50">
            {totalMin}m {totalSec}s
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Active hall time</p>
        </div>

        <div className="rounded-2xl royal-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
            <span>Average / Question</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-50">{result.avg_time_per_question}s</div>
          <p className="text-[11px] text-slate-400 mt-1">Per question average</p>
        </div>
      </div>

      {/* Answer Distribution Cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-emerald-700/45 bg-emerald-950/25 p-5 flex items-center space-x-4 backdrop-blur-md">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-400/30">
            <CheckCircle className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-emerald-300">{result.correct_count}</div>
            <div className="text-xs text-emerald-300/85 font-medium">Correct Responses</div>
          </div>
        </div>

        <div className="rounded-2xl border border-rose-700/45 bg-rose-950/25 p-5 flex items-center space-x-4 backdrop-blur-md">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400 border border-rose-400/30">
            <XCircle className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-rose-300">{result.incorrect_count}</div>
            <div className="text-xs text-rose-300/85 font-medium">Incorrect Responses</div>
          </div>
        </div>

        <div className="rounded-2xl royal-card p-5 flex items-center space-x-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0e1b3c] text-amber-300 border border-amber-500/25">
            <HelpCircle className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-amber-100">{result.unanswered_count}</div>
            <div className="text-xs text-slate-300 font-medium">Unanswered Questions</div>
          </div>
        </div>
      </div>

      {/* Topic-Wise Breakdown Table */}
      {result.topic_breakdown && result.topic_breakdown.length > 0 && (
        <div className="rounded-2xl royal-card overflow-hidden">
          <div className="p-4 border-b border-amber-500/20">
            <h3 className="font-royal text-sm font-bold text-amber-100">Subject / Topic Performance Breakdown</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#081129]/90 text-amber-300/80 uppercase tracking-wider font-semibold border-b border-amber-500/20">
                <tr>
                  <th className="py-3 px-4">Subject Area</th>
                  <th className="py-3 px-4">Total Questions</th>
                  <th className="py-3 px-4">Correct</th>
                  <th className="py-3 px-4">Incorrect</th>
                  <th className="py-3 px-4">Marks</th>
                  <th className="py-3 px-4">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-500/10 text-slate-200">
                {result.topic_breakdown.map((t, idx) => (
                  <tr key={idx} className="hover:bg-[#13224a]/50 transition">
                    <td className="py-3 px-4 font-semibold text-amber-50">{t.topic}</td>
                    <td className="py-3 px-4 font-mono">{t.total}</td>
                    <td className="py-3 px-4 font-mono text-emerald-400 font-bold">{t.correct}</td>
                    <td className="py-3 px-4 font-mono text-rose-400">{t.incorrect}</td>
                    <td className="py-3 px-4 font-mono text-amber-100 font-bold">{t.score} / {t.max_score}</td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-300">{t.accuracy}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
