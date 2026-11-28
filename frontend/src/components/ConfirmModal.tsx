import React from 'react';
import { AlertCircle, CheckCircle, Bookmark, HelpCircle } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  totalQuestions: number;
  answeredCount: number;
  unansweredCount: number;
  markedCount: number;
  isSubmitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  totalQuestions,
  answeredCount,
  unansweredCount,
  markedCount,
  isSubmitting,
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl royal-card-elevated overflow-hidden shadow-2xl">
        <div className="h-[3px] w-full tricolor-bar" />
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block">
                UPSC Examination Submission
              </span>
              <h3 className="font-royal text-lg font-bold text-amber-50">Confirm Final Submission</h3>
              <p className="text-xs text-slate-300/80">Review your OMR summary before sealing responses.</p>
            </div>
          </div>

          {/* Status Breakdown */}
          <div className="space-y-2.5 rounded-xl bg-[#081129]/80 p-4 border border-amber-500/20 mb-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Total Questions:</span>
              <span className="font-bold text-amber-50 font-mono">{totalQuestions}</span>
            </div>
            <div className="flex items-center justify-between text-emerald-400">
              <div className="flex items-center space-x-1.5">
                <CheckCircle className="h-4 w-4" />
                <span>Answered Questions:</span>
              </div>
              <span className="font-bold font-mono">{answeredCount}</span>
            </div>
            <div className="flex items-center justify-between text-amber-300">
              <div className="flex items-center space-x-1.5">
                <HelpCircle className="h-4 w-4" />
                <span>Unanswered Questions:</span>
              </div>
              <span className="font-bold font-mono">{unansweredCount}</span>
            </div>
            <div className="flex items-center justify-between text-purple-300">
              <div className="flex items-center space-x-1.5">
                <Bookmark className="h-4 w-4" />
                <span>Marked for Review:</span>
              </div>
              <span className="font-bold font-mono">{markedCount}</span>
            </div>
          </div>

          {unansweredCount > 0 && (
            <div className="mb-5 rounded-xl bg-amber-950/50 border border-amber-600/50 p-3 text-xs text-amber-200">
              <strong>Commission Notice:</strong> You still have {unansweredCount} unanswered question{unansweredCount > 1 ? 's' : ''}. Once submitted, your OMR attempt is permanently sealed and evaluated.
            </div>
          )}

          <div className="flex items-center justify-end space-x-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onCancel}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-[#13224a] border border-amber-500/25 transition"
            >
              Return to Exam Hall
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onConfirm}
              className="rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 px-5 py-2 text-xs font-extrabold shadow-lg shadow-amber-600/25 transition disabled:opacity-50"
            >
              {isSubmitting ? 'Evaluating Answers...' : 'Seal & Submit Exam'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
