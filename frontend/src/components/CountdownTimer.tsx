import React from 'react';
import { Clock, PauseCircle, AlertTriangle } from 'lucide-react';

interface CountdownTimerProps {
  remainingSeconds: number;
  isPaused?: boolean;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  remainingSeconds,
  isPaused = false
}) => {
  const safeSeconds = Math.max(0, Math.floor(remainingSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const formattedTime = hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const isCritical = safeSeconds <= 60 && !isPaused;
  const isWarning = safeSeconds <= 300 && !isCritical && !isPaused;

  return (
    <div
      className={`flex items-center space-x-2.5 rounded-xl px-4 py-2 border transition-all ${
        isPaused
          ? 'bg-amber-950/50 border-amber-500/60 text-amber-200'
          : isCritical
          ? 'bg-rose-950/80 border-rose-500 text-rose-200 animate-pulse shadow-md shadow-rose-900/40'
          : isWarning
          ? 'bg-amber-950/60 border-amber-500/70 text-amber-200'
          : 'bg-[#0c1733]/95 border-amber-500/35 text-amber-50 shadow-inner'
      }`}
    >
      {isPaused ? (
        <PauseCircle className="h-5 w-5 text-amber-400" />
      ) : isCritical ? (
        <AlertTriangle className="h-5 w-5 text-rose-400 animate-bounce" />
      ) : (
        <Clock className="h-5 w-5 text-amber-400" />
      )}

      <div>
        <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300/80 leading-none">
          {isPaused ? 'Exam Paused' : 'Time Remaining'}
        </div>
        <div className="font-mono text-xl font-bold leading-tight text-amber-50">
          {formattedTime}
        </div>
      </div>
    </div>
  );
};
