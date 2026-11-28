import React, { useEffect, useRef } from 'react';
import { Examination } from '../../types';
import { api } from '../../services/api';
import { AshokaEmblem } from '../../components/AshokaEmblem';
import { Loader2, ArrowLeft } from 'lucide-react';

interface WaitingRoomProps {
  exam: Examination;
  participantId: string;
  onExamStarted: () => void;
  onBack: () => void;
}

export const WaitingRoom: React.FC<WaitingRoomProps> = ({
  exam,
  participantId,
  onExamStarted,
  onBack
}) => {
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (exam.status === 'live') {
      onExamStarted();
      return;
    }

    api.enterExamSession(exam.id).catch((err) =>
      console.warn('WaitingRoom entry registration failed:', err)
    );

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/participant/${participantId}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event === 'exam_started' && data.exam_id === exam.id) {
          onExamStarted();
        }
      } catch {
        // ignore
      }
    };

    const timer = setInterval(async () => {
      try {
        const updated = await api.getExam(exam.id);
        if (updated.status === 'live') {
          onExamStarted();
        }
      } catch {
        // ignore
      }
    }, 3000);

    return () => {
      clearInterval(timer);
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [exam.id, exam.status]);

  return (
    <div className="min-h-[80vh] flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-xl text-center space-y-6">
        <button
          onClick={onBack}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-amber-200/75 hover:text-amber-200 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Exit Briefing Room</span>
        </button>

        <div className="rounded-3xl royal-card-elevated overflow-hidden shadow-2xl">
          <div className="h-[3px] w-full tricolor-bar" />
          <div className="p-8">
            <div className="relative mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-3xl bg-amber-500/10 border border-amber-400/35 shadow-xl shadow-amber-900/20 p-1.5">
              <AshokaEmblem className="w-20 h-20" />
              <Loader2 className="absolute -bottom-2 -right-2 h-6 w-6 animate-spin text-amber-400 bg-[#081129] rounded-full p-0.5" />
            </div>

            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block mb-1">
              Union Public Service Commission
            </span>
            <h2 className="font-royal text-2xl font-bold text-amber-50 mb-2">
              Examination Briefing &amp; Waiting Room
            </h2>
            <p className="text-sm font-semibold text-amber-300 mb-6">
              Candidate Roll ID: <span className="font-mono">{participantId}</span>
            </p>

            <div className="p-4 rounded-2xl bg-[#081129]/80 border border-amber-500/20 text-left space-y-2 mb-6 text-xs text-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-400">Examination:</span>
                <strong className="text-amber-50">{exam.title}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Duration:</span>
                <span className="font-mono text-amber-100">{exam.duration_minutes} Minutes</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Questions:</span>
                <span className="font-mono text-amber-100">{exam.total_questions} Questions</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">UPSC Marking Scheme:</span>
                <span className="text-emerald-400 font-mono">+{exam.positive_marks} / -{exam.negative_marking}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-indigo-950/40 border border-amber-500/20 text-xs text-amber-100/90 text-left space-y-1.5">
              <p className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">
                Commission Instructions to Candidates:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11px]">
                <li>You are connected to the live UPSC examination channel. Do not close this browser tab.</li>
                <li>When the Controller of Examinations initiates the test, your question paper will open automatically.</li>
                <li>Network disconnection recovery is active: all OMR responses are saved locally and synced to the server.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
