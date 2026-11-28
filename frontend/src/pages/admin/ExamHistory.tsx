import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { History, Search, Eye } from 'lucide-react';

interface ExamHistoryProps {
  onSelectExam: (examId: string) => void;
}

export const ExamHistory: React.FC<ExamHistoryProps> = ({ onSelectExam }) => {
  const [history, setHistory] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const data = await api.getExamHistory();
        setHistory(data);
      } catch (err: any) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filteredHistory = history.filter((item) =>
    item.exam.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-royal text-xl font-bold text-amber-50 flex items-center space-x-2">
            <History className="h-5 w-5 text-amber-400" />
            <span>UPSC Examination Archive &amp; Records</span>
          </h2>
          <p className="text-xs text-slate-300">
            Immutable records of past examinations, candidate evaluations, audit timestamps, and official scorecards.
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
                    Loading historical examinations...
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
                      ? (resList.reduce((acc: number, cur: any) => acc + cur.total_score, 0) / resList.length).toFixed(1)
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
                        <button
                          onClick={() => onSelectExam(e.id)}
                          className="inline-flex items-center space-x-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/30 px-2.5 py-1 text-xs font-semibold transition"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Open Merit Analytics</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
