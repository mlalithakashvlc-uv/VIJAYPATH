import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { QuestionPaper } from '../../types';
import { UploadCloud, FileText, Plus, Trash2, Eye, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

interface QuestionPapersProps {
  onOpenPreview: (paperId: string) => void;
  onCreateExam: (paperId: string) => void;
}

export const QuestionPapers: React.FC<QuestionPapersProps> = ({ onOpenPreview, onCreateExam }) => {
  const [papers, setPapers] = useState<QuestionPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [showManualModal, setShowManualModal] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualDescription, setManualDescription] = useState('');
  const [rawText, setRawText] = useState('');

  // Confirm delete modal state
  const [deleteTarget, setDeleteTarget] = useState<QuestionPaper | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPapers = async () => {
    try {
      setLoading(true);
      const data = await api.getPapers();
      setPapers(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch question papers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPapers();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name.replace(/\.[^/.]+$/, ''));

    try {
      const res = await api.uploadPaper(formData);
      setSuccess(`Paper uploaded and parsed successfully: ${res.total_questions} questions identified.`);
      await loadPapers();
      if (res.paper_id) {
        onOpenPreview(res.paper_id);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload and parse file');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;

    setUploading(true);
    setError(null);
    try {
      const res = await api.createPaperManual({
        title: manualTitle,
        description: manualDescription,
        raw_text: rawText,
      });
      setShowManualModal(false);
      setManualTitle('');
      setManualDescription('');
      setRawText('');
      setSuccess(`Manual paper created: ${res.total_questions} questions parsed.`);
      await loadPapers();
      if (res.paper_id) {
        onOpenPreview(res.paper_id);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to parse raw text paper');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await api.deletePaper(deleteTarget.id);
      setPapers((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setSuccess(`Deleted question paper "${deleteTarget.title}" and its associated records.`);
      setDeleteTarget(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete paper');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-royal text-xl font-bold text-amber-50">Question Paper Archive</h2>
          <p className="text-xs text-slate-300">
            All uploaded question papers (PDF, CSV, Word DOC/DOCX, TXT) are permanently stored until manually deleted.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <label className="cursor-pointer inline-flex items-center space-x-2 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-600/25 transition">
            <UploadCloud className="h-4 w-4" />
            <span>{uploading ? 'Processing File...' : 'Upload Question Paper'}</span>
            <input
              type="file"
              accept=".pdf,.csv,.doc,.docx,.txt"
              className="hidden"
              disabled={uploading}
              onChange={handleFileUpload}
            />
          </label>
          <button
            onClick={() => setShowManualModal(true)}
            className="inline-flex items-center space-x-2 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] border border-amber-500/30 px-4 py-2.5 text-xs font-bold text-amber-100 transition"
          >
            <Plus className="h-4 w-4 text-amber-400" />
            <span>Manual / Paste Text</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center space-x-2 rounded-xl bg-rose-950/60 border border-rose-700/60 p-3 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center space-x-2 rounded-xl bg-emerald-950/60 border border-emerald-700/60 p-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Papers Table */}
      <div className="rounded-2xl royal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#081129]/90 text-amber-300/80 uppercase tracking-wider font-semibold border-b border-amber-500/20">
              <tr>
                <th className="py-3 px-4">Paper Title</th>
                <th className="py-3 px-4">Format</th>
                <th className="py-3 px-4">Total Questions</th>
                <th className="py-3 px-4">Validation Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-500/10 text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-amber-200/60">
                    Loading question papers...
                  </td>
                </tr>
              ) : papers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <FileText className="h-10 w-10 mx-auto text-amber-500/40 mb-2" />
                    <p className="font-medium text-amber-100">No question papers uploaded yet.</p>
                    <p className="text-[11px] text-slate-400">Upload a PDF, CSV, Word, or TXT file to get started.</p>
                  </td>
                </tr>
              ) : (
                papers.map((p) => (
                  <tr key={p.id} className="hover:bg-[#13224a]/50 transition">
                    <td className="py-3 px-4 font-semibold text-amber-50 flex items-center space-x-2">
                      <FileText className="h-4 w-4 text-amber-400 shrink-0" />
                      <span>{p.title}</span>
                    </td>
                    <td className="py-3 px-4 uppercase font-mono text-[10px] text-amber-200/80">
                      {p.file_type || 'TXT'}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-100">
                      {p.total_questions} Questions
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                        }`}
                      >
                        {p.status === 'approved' ? 'Validated & Ready' : 'Pending Review'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">
                      {p.created_at ? new Date(p.created_at).toLocaleDateString() : 'Today'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => onOpenPreview(p.id)}
                          className="inline-flex items-center space-x-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/30 px-2.5 py-1 text-xs font-semibold transition"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Preview &amp; Validate</span>
                        </button>
                        <button
                          onClick={() => onCreateExam(p.id)}
                          className="inline-flex items-center space-x-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 border border-indigo-400/30 px-2.5 py-1 text-xs font-semibold transition"
                        >
                          <span>Schedule Exam</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="inline-flex items-center space-x-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 border border-rose-700/50 px-2.5 py-1 text-xs font-semibold transition"
                          title="Delete Paper"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Delete Paper Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl royal-card-elevated overflow-hidden shadow-2xl">
            <div className="h-[3px] w-full tricolor-bar" />
            <div className="p-6 space-y-4">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="h-6 w-6 text-rose-400 shrink-0" />
                <h3 className="font-royal text-lg font-bold text-amber-50">Delete Question Paper</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Are you sure you want to permanently delete <strong className="text-amber-100">{deleteTarget.title}</strong>? Any exams, attempts, and scorecards created from this question paper will also be permanently deleted.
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

      {/* Manual / Paste Text Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl rounded-2xl royal-card-elevated p-6 shadow-2xl">
            <h3 className="font-royal text-lg font-bold text-amber-50 mb-2">
              Create Paper from Plain Text / Paste
            </h3>
            <p className="text-xs text-slate-300 mb-4">
              Paste structured questions following the standard format (Question 1:, A., B., C., D., Correct Answer:, Explanation:).
            </p>
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-amber-100 mb-1">Paper Title</label>
                <input
                  type="text"
                  required
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="e.g. UPSC General Studies Prelims Paper I"
                  className="w-full rounded-xl border border-amber-500/25 bg-[#081129] px-3.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-amber-100 mb-1">Paste Raw Question Text</label>
                <textarea
                  rows={10}
                  required
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={`Question 1: What is the capital of India?
A. Mumbai
B. New Delhi
C. Kolkata
D. Chennai
Correct Answer: B
Explanation: New Delhi is the capital of India.
Marks: 2
Topic: Polity & Geography`}
                  className="w-full rounded-xl border border-amber-500/25 bg-[#081129] p-3 text-xs text-white font-mono outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-[#13224a] border border-amber-500/25 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 px-5 py-2 text-xs font-extrabold text-slate-950 transition disabled:opacity-50"
                >
                  {uploading ? 'Parsing Questions...' : 'Parse & Validate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
