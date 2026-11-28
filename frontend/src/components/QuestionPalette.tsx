import React from 'react';
import { Check, Bookmark, HelpCircle } from 'lucide-react';
import { SavedAnswer } from '../types';

interface QuestionPaletteProps {
  totalQuestions: number;
  currentIndex: number;
  answers: Record<number, SavedAnswer>;
  onSelectQuestion: (index: number) => void;
  allowReturnPrevious?: boolean;
}

export const QuestionPalette: React.FC<QuestionPaletteProps> = ({
  totalQuestions,
  currentIndex,
  answers,
  onSelectQuestion,
  allowReturnPrevious = true
}) => {
  let answeredCount = 0;
  let markedCount = 0;

  for (let i = 1; i <= totalQuestions; i++) {
    const ans = answers[i];
    if (ans?.selected_option) answeredCount++;
    if (ans?.is_marked_for_review) markedCount++;
  }

  const unansweredCount = totalQuestions - answeredCount;

  return (
    <div className="rounded-2xl royal-card p-5">
      <div className="flex items-center justify-between border-b border-amber-500/20 pb-3 mb-4">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold block">
            UPSC OMR Sheet
          </span>
          <h3 className="font-royal text-sm font-bold text-amber-50 tracking-wide">
            Question Palette
          </h3>
        </div>
        <span className="text-xs text-amber-200 font-mono bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 rounded-lg">
          {currentIndex + 1} / {totalQuestions}
        </span>
      </div>

      {/* Legend & Summary Counters with icons */}
      <div className="grid grid-cols-3 gap-2 mb-4 text-[11px]">
        <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-emerald-950/45 border border-emerald-700/50 text-emerald-200">
          <div className="flex items-center space-x-1 font-bold text-sm">
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span>{answeredCount}</span>
          </div>
          <span className="text-[10px] text-emerald-300/80">Answered</span>
        </div>

        <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-purple-950/50 border border-purple-700/50 text-purple-200">
          <div className="flex items-center space-x-1 font-bold text-sm">
            <Bookmark className="h-3.5 w-3.5 text-purple-300" />
            <span>{markedCount}</span>
          </div>
          <span className="text-[10px] text-purple-300/80">Marked</span>
        </div>

        <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#0d1936]/80 border border-amber-500/20 text-slate-200">
          <div className="flex items-center space-x-1 font-bold text-sm">
            <HelpCircle className="h-3.5 w-3.5 text-amber-300/80" />
            <span>{unansweredCount}</span>
          </div>
          <span className="text-[10px] text-slate-400">Unanswered</span>
        </div>
      </div>

      {/* Grid Palette */}
      <div className="grid grid-cols-5 gap-2 max-h-[320px] overflow-y-auto pr-1">
        {Array.from({ length: totalQuestions }, (_, i) => {
          const qNum = i + 1;
          const isCurrent = i === currentIndex;
          const ans = answers[qNum];
          const isAnswered = !!ans?.selected_option;
          const isMarked = !!ans?.is_marked_for_review;
          const isAccessible = allowReturnPrevious || i >= currentIndex;

          let btnClasses = 'border text-xs font-bold rounded-xl h-10 w-full flex items-center justify-center relative transition-all font-mono ';

          if (isCurrent) {
            btnClasses += 'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#091228] border-amber-300 ';
          }

          if (isMarked) {
            btnClasses += 'bg-purple-900/80 border-purple-500 text-purple-100 hover:bg-purple-800 ';
          } else if (isAnswered) {
            btnClasses += 'bg-emerald-900/75 border-emerald-500/80 text-emerald-100 hover:bg-emerald-800 ';
          } else {
            btnClasses += 'bg-[#0e1b3c] border-amber-500/20 text-slate-300 hover:bg-[#162754] hover:border-amber-400/40 ';
          }

          if (!isAccessible) {
            btnClasses += 'opacity-40 cursor-not-allowed ';
          }

          return (
            <button
              key={qNum}
              type="button"
              disabled={!isAccessible}
              onClick={() => onSelectQuestion(i)}
              className={btnClasses}
              title={`Question ${qNum}: ${isAnswered ? 'Answered' : 'Unanswered'}${isMarked ? ', Marked for review' : ''}`}
            >
              <span>{qNum}</span>
              {isMarked && (
                <Bookmark className="absolute top-1 right-1 h-2.5 w-2.5 text-purple-300 fill-purple-300" />
              )}
              {isAnswered && !isMarked && (
                <Check className="absolute top-1 right-1 h-2.5 w-2.5 text-emerald-300" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
