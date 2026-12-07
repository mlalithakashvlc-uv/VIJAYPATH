import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api';
import { recoveryService } from '../../services/recoveryService';
import { Question, SavedAnswer, Examination } from '../../types';
import { CountdownTimer } from '../../components/CountdownTimer';
import { QuestionPalette } from '../../components/QuestionPalette';
import { ConfirmModal } from '../../components/ConfirmModal';
import { DisconnectionBanner } from '../../components/DisconnectionBanner';
import { AshokaEmblem } from '../../components/AshokaEmblem';
import {
  ChevronLeft,
  ChevronRight,
  Bookmark,
  RotateCcw,
  Send,
  WifiOff,
  Loader2,
  Check
} from 'lucide-react';

interface ExamInterfaceProps {
  examId: string;
  participantId: string;
  onSubmitted: (examId: string) => void;
}

export const ExamInterface: React.FC<ExamInterfaceProps> = ({
  examId,
  participantId,
  onSubmitted
}) => {
  const [exam, setExam] = useState<Examination | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<number, SavedAnswer>>({});

  // Authoritative remaining seconds
  const [remainingSeconds, setRemainingSeconds] = useState<number>(1800);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // Connection and saving states
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'offline_queued'>('saved');
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [pendingOfflineCount, setPendingOfflineCount] = useState<number>(0);

  // Submission modal state
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Time tracking per question
  const lastActiveTimestamp = useRef<number>(Date.now());
  const wsRef = useRef<WebSocket | null>(null);
  const isPausedRef = useRef<boolean>(false);
  const hasAutoSubmittedRef = useRef<boolean>(false);

  useEffect(() => {
    async function initSession() {
      try {
        setLoading(true);
        const [entryData, qData, stateData] = await Promise.all([
          api.enterExamSession(examId),
          api.getExamQuestions(examId),
          api.getExamState(examId),
        ]);

        setExam(entryData.exam);
        setQuestions(qData.questions);
        setRemainingSeconds(entryData.remaining_seconds);
        const paused = entryData.is_paused;
        setIsPaused(paused);
        isPausedRef.current = paused;

        const restoredAnswers: Record<number, SavedAnswer> = {};
        Object.entries(stateData.answers || {}).forEach(([numStr, ans]: [string, any]) => {
          restoredAnswers[parseInt(numStr)] = {
            selected_option: ans.selected_option,
            is_marked_for_review: ans.is_marked_for_review,
            time_spent_seconds: ans.time_spent_seconds,
            change_count: ans.change_count,
            saved_at: ans.saved_at,
          };
        });

        const localQueue = recoveryService.getQueuedAnswers(examId, participantId);
        setPendingOfflineCount(localQueue.length);
        localQueue.forEach((q) => {
          restoredAnswers[q.question_number] = {
            selected_option: q.selected_option,
            is_marked_for_review: !!q.is_marked_for_review,
            time_spent_seconds: (restoredAnswers[q.question_number]?.time_spent_seconds || 0) + q.time_spent_delta,
          };
        });

        setAnswers(restoredAnswers);
        if (stateData.current_question_index !== undefined) {
          setCurrentIndex(stateData.current_question_index);
        }

        if (localQueue.length > 0 && navigator.onLine) {
          triggerSyncOfflineQueue(localQueue);
        }
      } catch (err: any) {
        console.error('Init session error', err);
      } finally {
        setLoading(false);
      }
    }

    initSession();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/participant/${participantId}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.event === 'exam_paused') {
          setIsPaused(true);
          isPausedRef.current = true;
        } else if (msg.event === 'exam_resumed') {
          setIsPaused(false);
          isPausedRef.current = false;
          if (msg.deadline) {
            const rem = (new Date(msg.deadline).getTime() - Date.now()) / 1000;
            setRemainingSeconds(Math.max(0, rem));
          }
        } else if (msg.event === 'deadline_extended' || msg.event === 'time_extension_granted') {
          setRemainingSeconds((prev) => prev + (msg.extension_minutes || 0) * 60);
          setSyncSuccessMsg(`Time extension granted: +${msg.extension_minutes} minutes`);
          setTimeout(() => setSyncSuccessMsg(null), 4000);
        } else if (msg.event === 'exam_ended') {
          handleFinalSubmit();
        }
      } catch {
        // ignore
      }
    };

    const handleOnline = () => {
      setIsOffline(false);
      const queue = recoveryService.getQueuedAnswers(examId, participantId);
      if (queue.length > 0) {
        triggerSyncOfflineQueue(queue);
      }
    };

    const handleOffline = () => {
      setIsOffline(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const clockInterval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (isPausedRef.current) return prev;
        if (prev <= 1) {
          if (!hasAutoSubmittedRef.current) {
            hasAutoSubmittedRef.current = true;
            handleFinalSubmit();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(clockInterval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [examId, participantId]);

  const triggerSyncOfflineQueue = async (queue = recoveryService.getQueuedAnswers(examId, participantId)) => {
    if (queue.length === 0 || !navigator.onLine) return;
    setIsSyncing(true);
    try {
      const res = await api.syncOfflineAnswers(examId, queue);
      recoveryService.clearQueue(examId, participantId);
      setPendingOfflineCount(0);
      setSaveStatus('saved');
      setSyncSuccessMsg(`Synchronized with server (${res.synced_count} offline answers confirmed)`);
      setTimeout(() => setSyncSuccessMsg(null), 3000);
    } catch (e) {
      console.error('Offline sync failed', e);
    } finally {
      setIsSyncing(false);
    }
  };

  const saveCurrentAnswerToBackend = async (
    qNum: number,
    opt: string | null,
    isMarked: boolean
  ) => {
    const now = Date.now();
    const timeSpentDelta = Math.max(0.5, (now - lastActiveTimestamp.current) / 1000);
    lastActiveTimestamp.current = now;

    setAnswers((prev) => ({
      ...prev,
      [qNum]: {
        selected_option: opt,
        is_marked_for_review: isMarked,
        time_spent_seconds: (prev[qNum]?.time_spent_seconds || 0) + timeSpentDelta,
      },
    }));

    if (navigator.onLine && !isOffline) {
      setSaveStatus('saving');
      try {
        await api.saveAnswer(examId, {
          question_number: qNum,
          selected_option: opt,
          is_marked_for_review: isMarked,
          time_spent_delta: timeSpentDelta,
        });
        setSaveStatus('saved');
      } catch (err) {
        recoveryService.enqueueAnswer(examId, participantId, {
          question_number: qNum,
          selected_option: opt,
          is_marked_for_review: isMarked,
          time_spent_delta: timeSpentDelta,
          queued_at: Date.now(),
        });
        setPendingOfflineCount(recoveryService.getQueuedAnswers(examId, participantId).length);
        setSaveStatus('offline_queued');
      }
    } else {
      recoveryService.enqueueAnswer(examId, participantId, {
        question_number: qNum,
        selected_option: opt,
        is_marked_for_review: isMarked,
        time_spent_delta: timeSpentDelta,
        queued_at: Date.now(),
      });
      setPendingOfflineCount(recoveryService.getQueuedAnswers(examId, participantId).length);
      setSaveStatus('offline_queued');
    }
  };

  const currentQuestion = questions[currentIndex];
  const currentQNum = currentQuestion?.question_number || 1;
  const currentAns = answers[currentQNum];

  const handleSelectOption = (optLetter: string) => {
    const isMarked = !!currentAns?.is_marked_for_review;
    saveCurrentAnswerToBackend(currentQNum, optLetter, isMarked);
  };

  const handleClearResponse = () => {
    const isMarked = !!currentAns?.is_marked_for_review;
    saveCurrentAnswerToBackend(currentQNum, null, isMarked);
  };

  const handleToggleMarkForReview = () => {
    const newMarked = !currentAns?.is_marked_for_review;
    const opt = currentAns?.selected_option || null;
    saveCurrentAnswerToBackend(currentQNum, opt, newMarked);
  };

  const handleNavigateQuestion = (newIndex: number) => {
    if (newIndex < 0 || newIndex >= questions.length) return;
    lastActiveTimestamp.current = Date.now();
    setCurrentIndex(newIndex);
  };

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    try {
      const queue = recoveryService.getQueuedAnswers(examId, participantId);
      if (queue.length > 0 && navigator.onLine) {
        await api.syncOfflineAnswers(examId, queue);
        recoveryService.clearQueue(examId, participantId);
      }
      await api.submitExam(examId);
      setShowConfirmModal(false);
      onSubmitted(examId);
    } catch (err: any) {
      alert(err.message || 'Failed to submit examination');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading || !currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent text-amber-100">
        <div className="flex items-center space-x-3">
          <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
          <span className="text-sm font-semibold font-royal tracking-wide">
            Preparing UPSC Examination Hall...
          </span>
        </div>
      </div>
    );
  }

  let answeredCount = 0;
  let markedCount = 0;
  questions.forEach((q) => {
    const a = answers[q.question_number];
    if (a?.selected_option) answeredCount++;
    if (a?.is_marked_for_review) markedCount++;
  });
  const unansweredCount = questions.length - answeredCount;
  const progressPct = Math.round((answeredCount / questions.length) * 100);

  return (
    <div className="min-h-screen bg-transparent flex flex-col text-slate-100">
      {/* Network Disconnection Recovery Banner */}
      <DisconnectionBanner
        isOffline={isOffline}
        isSyncing={isSyncing}
        syncSuccessMessage={syncSuccessMsg}
        pendingCount={pendingOfflineCount}
        onManualSync={() => triggerSyncOfflineQueue()}
      />

      {/* UPSC Examination Hall Header */}
      <header className="sticky top-0 z-30 border-b border-amber-500/25 bg-[#070e22]/95 backdrop-blur-md px-4 sm:px-6 py-3 shadow-lg shadow-black/40">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/35 p-1">
              <AshokaEmblem className="w-8 h-8" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block">
                UPSC Examination Hall
              </span>
              <h1 className="font-royal text-base font-bold text-amber-50 leading-tight">
                {exam?.title || 'Examination Session'}
              </h1>
              <div className="flex items-center space-x-3 text-xs text-slate-300 mt-0.5">
                <span>Roll ID: <strong className="text-amber-300 font-mono">{participantId}</strong></span>
                <span>&bull;</span>
                <span>Marking: <strong className="text-emerald-400 font-mono">+{currentQuestion.marks} / -{currentQuestion.negative_marks}</strong></span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Answer Saving Status Indicator */}
            <div className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#0c1733] border border-amber-500/20 text-[11px]">
              {saveStatus === 'saving' ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin text-amber-400" />
                  <span className="text-amber-200">Saving...</span>
                </>
              ) : saveStatus === 'offline_queued' ? (
                <>
                  <WifiOff className="h-3 w-3 text-amber-400" />
                  <span className="text-amber-300">Saved Locally (Queued)</span>
                </>
              ) : (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span className="text-slate-200">Server Synced</span>
                </>
              )}
            </div>

            {/* Authoritative Countdown Timer */}
            <CountdownTimer remainingSeconds={remainingSeconds} isPaused={isPaused} />

            {/* Final Submit Button */}
            <button
              onClick={() => setShowConfirmModal(true)}
              className="inline-flex items-center space-x-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-600/25 transition"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Submit Exam</span>
            </button>
          </div>
        </div>

        {/* Royal Gold Progress bar */}
        <div className="max-w-7xl mx-auto mt-2.5 w-full bg-[#0e1b3c] rounded-full h-1.5 overflow-hidden border border-amber-500/15">
          <div
            className="bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 h-1.5 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Examination Body */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 flex-1 grid lg:grid-cols-3 gap-6">
        {/* Left Column: Question & Options (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl royal-card p-6 sm:p-7">
            {/* Question Top Info */}
            <div className="flex items-center justify-between border-b border-amber-500/20 pb-3.5 mb-5">
              <div className="flex items-center space-x-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300 font-bold font-mono text-sm border border-amber-400/35">
                  {currentQNum}
                </span>
                <div>
                  <span className="text-xs font-bold text-amber-100 uppercase tracking-wider">
                    Question {currentQNum} of {questions.length}
                  </span>
                  <span className="text-xs text-amber-300/80 ml-2 font-mono">
                    [{currentQuestion.topic || 'General Studies'}]
                  </span>
                </div>
              </div>

              {currentAns?.is_marked_for_review && (
                <span className="inline-flex items-center space-x-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-400/30">
                  <Bookmark className="h-3 w-3 fill-purple-400" />
                  <span>Marked for Review</span>
                </span>
              )}
            </div>

            {/* Question Statement */}
            <p className="text-base sm:text-lg text-amber-50 font-medium leading-relaxed mb-6 whitespace-pre-line">
              {currentQuestion.question_text}
            </p>

            {/* Options List */}
            <div className="space-y-3">
              {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                const optText = currentQuestion[`option_${letter.toLowerCase()}` as keyof Question] as string;
                const isSelected = currentAns?.selected_option === letter;

                return (
                  <div
                    key={letter}
                    onClick={() => handleSelectOption(letter)}
                    className={`cursor-pointer rounded-2xl border p-4 flex items-center justify-between transition-all duration-200 ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500/15 text-amber-50 shadow-lg shadow-amber-950/40 ring-1 ring-amber-400/60'
                        : 'border-amber-500/15 bg-[#081129]/75 text-slate-200 hover:border-amber-400/40 hover:bg-[#101e42]/80'
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-bold font-mono text-xs border transition ${
                          isSelected
                            ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 border-amber-300'
                            : 'bg-[#0e1b3c] text-amber-200/80 border-amber-500/25'
                        }`}
                      >
                        {letter}
                      </div>
                      <span className="text-sm font-medium">{optText}</span>
                    </div>

                    <div
                      className={`h-4 w-4 shrink-0 rounded-full border flex items-center justify-center ${
                        isSelected ? 'border-amber-400 bg-amber-400' : 'border-amber-500/40'
                      }`}
                    >
                      {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-slate-950" />}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Question Action Controls (Clear, Mark for review) */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-6 mt-6 border-t border-amber-500/20">
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleClearResponse}
                  disabled={!currentAns?.selected_option}
                  className="inline-flex items-center space-x-1.5 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] text-slate-200 border border-amber-500/20 px-3 py-1.5 text-xs font-semibold transition disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
                  <span>Clear Response</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleMarkForReview}
                  className={`inline-flex items-center space-x-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    currentAns?.is_marked_for_review
                      ? 'bg-purple-900/70 border-purple-500 text-purple-100'
                      : 'bg-[#0e1b3c] hover:bg-[#162754] border-amber-500/20 text-slate-200'
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${currentAns?.is_marked_for_review ? 'fill-purple-300 text-purple-300' : 'text-amber-300'}`} />
                  <span>{currentAns?.is_marked_for_review ? 'Unmark Review' : 'Mark for Review'}</span>
                </button>
              </div>

              {/* Prev / Next buttons */}
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  disabled={currentIndex === 0 || !exam?.allow_return_previous}
                  onClick={() => handleNavigateQuestion(currentIndex - 1)}
                  className="inline-flex items-center space-x-1 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] border border-amber-500/25 px-3.5 py-1.5 text-xs font-semibold text-amber-100 transition disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  disabled={currentIndex === questions.length - 1}
                  onClick={() => handleNavigateQuestion(currentIndex + 1)}
                  className="inline-flex items-center space-x-1 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 px-4 py-1.5 text-xs font-extrabold text-slate-950 transition disabled:opacity-30"
                >
                  <span>Save &amp; Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Palette & Legend (1 col) */}
        <div>
          <QuestionPalette
            totalQuestions={questions.length}
            currentIndex={currentIndex}
            answers={answers}
            onSelectQuestion={handleNavigateQuestion}
            allowReturnPrevious={exam?.allow_return_previous}
          />
        </div>
      </main>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={showConfirmModal}
        totalQuestions={questions.length}
        answeredCount={answeredCount}
        unansweredCount={unansweredCount}
        markedCount={markedCount}
        isSubmitting={isSubmitting}
        onConfirm={handleFinalSubmit}
        onCancel={() => setShowConfirmModal(false)}
      />
    </div>
  );
};
