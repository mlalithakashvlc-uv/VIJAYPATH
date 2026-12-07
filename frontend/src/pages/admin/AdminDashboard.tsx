import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Navbar } from '../../components/Navbar';
import { AshokaEmblem } from '../../components/AshokaEmblem';
import { QuestionPapers } from './QuestionPapers';
import { PaperValidationPreview } from './PaperValidationPreview';
import { CreateExam } from './CreateExam';
import { LiveExamMonitoring } from './LiveExamMonitoring';
import { ComparisonAnalytics } from './ComparisonAnalytics';
import { ExamHistory } from './ExamHistory';
import { ExamLogs } from './ExamLogs';
import { ParticipantsManagement } from './ParticipantsManagement';
import {
  LayoutDashboard,
  FileText,
  Calendar,
  Activity,
  Award,
  History,
  ClipboardList,
  Users,
  ArrowRight,
  Landmark
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [previewPaperId, setPreviewPaperId] = useState<string | null>(null);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);

  const [stats, setStats] = useState({
    papersCount: 0,
    examsCount: 0,
    liveExamsCount: 0,
    completedExamsCount: 0,
  });

  const loadStats = async () => {
    try {
      const [papers, exams] = await Promise.all([api.getPapers(), api.getExams()]);
      setStats({
        papersCount: papers.length,
        examsCount: exams.length,
        liveExamsCount: exams.filter((e) => e.status === 'live' || e.status === 'paused').length,
        completedExamsCount: exams.filter((e) => e.status === 'ended' || e.status === 'results_released').length,
      });
      if (!selectedExamId && exams.length > 0) {
        setSelectedExamId(exams[0].id);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadStats();
  }, [activeTab]);

  const handleOpenPaperPreview = (paperId: string) => {
    setPreviewPaperId(paperId);
    setActiveTab('preview_paper');
  };

  const handleCreateExamFromPaper = (paperId: string) => {
    setPreviewPaperId(paperId);
    setActiveTab('create_exam');
  };

  const handleOpenLiveMonitoring = (examId: string) => {
    setSelectedExamId(examId);
    setActiveTab('live_monitoring');
  };

  const handleOpenComparison = (examId: string) => {
    setSelectedExamId(examId);
    setActiveTab('comparison');
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'papers', label: 'Question Paper Archive', icon: FileText },
    { id: 'create_exam', label: 'Schedule Exam', icon: Calendar },
    { id: 'live_monitoring', label: 'Live Monitoring', icon: Activity },
    { id: 'comparison', label: 'Merit & Analytics', icon: Award },
    { id: 'history', label: 'Exam Archive', icon: History },
    { id: 'exam_logs', label: 'Exam Logs', icon: ClipboardList },
    { id: 'participants', label: 'Aspirants', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-transparent flex flex-col text-slate-100">
      <Navbar onNavigate={() => setActiveTab('overview')} />

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Navigation Tabs */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-4 mb-6 border-b border-amber-500/20 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-slate-950 shadow-md shadow-amber-600/25'
                    : 'text-slate-300 hover:text-amber-100 hover:bg-[#0e1b3c] border border-transparent hover:border-amber-500/20'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic View Content */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Hero Welcome */}
            <div className="rounded-3xl royal-card-elevated overflow-hidden relative">
              <div className="h-[3px] w-full tricolor-bar" />
              <div className="absolute right-8 top-6 opacity-[0.14] pointer-events-none hidden md:block">
                <AshokaEmblem className="w-36 h-36" variant="watermark" />
              </div>
              <div className="p-8 relative z-10 max-w-2xl">
                <span className="inline-flex items-center space-x-1.5 text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30 mb-3">
                  <Landmark className="h-3.5 w-3.5 text-amber-400" />
                  <span>UPSC Controller of Examinations Console</span>
                </span>
                <h1 className="font-royal text-2xl sm:text-3xl font-extrabold text-amber-50 mb-2">
                  Commission Examination Command Hub
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-6">
                  Upload and validate UPSC question papers, schedule simultaneous sessions for aspirants IAS001–IAS004,
                  monitor live examination halls with disconnection recovery, and publish official merit lists.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setActiveTab('papers')}
                    className="inline-flex items-center space-x-2 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-400 hover:to-yellow-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-600/25 transition"
                  >
                    <span>Upload &amp; Manage Papers</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setActiveTab('create_exam')}
                    className="inline-flex items-center space-x-2 rounded-xl bg-[#0e1b3c] hover:bg-[#162754] border border-amber-500/30 px-4 py-2.5 text-xs font-semibold text-amber-100 transition"
                  >
                    <span>Schedule New Exam</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Metric Summary Cards */}
            <div className="grid sm:grid-cols-4 gap-4">
              <div className="rounded-2xl royal-card p-5">
                <div className="flex items-center justify-between text-amber-200/80 text-xs mb-2">
                  <span>Question Papers</span>
                  <FileText className="h-4 w-4 text-amber-400" />
                </div>
                <div className="text-2xl font-bold font-mono text-amber-50">{stats.papersCount}</div>
                <p className="text-[11px] text-slate-400 mt-1">PDF, CSV, Word, TXT</p>
              </div>

              <div className="rounded-2xl royal-card p-5">
                <div className="flex items-center justify-between text-amber-200/80 text-xs mb-2">
                  <span>Total Examinations</span>
                  <Calendar className="h-4 w-4 text-indigo-300" />
                </div>
                <div className="text-2xl font-bold font-mono text-amber-50">{stats.examsCount}</div>
                <p className="text-[11px] text-slate-400 mt-1">Permanently stored</p>
              </div>

              <div className="rounded-2xl royal-card p-5">
                <div className="flex items-center justify-between text-amber-200/80 text-xs mb-2">
                  <span>Live Examinations</span>
                  <Activity className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold font-mono text-emerald-400">{stats.liveExamsCount}</div>
                <p className="text-[11px] text-slate-400 mt-1">Simultaneous active</p>
              </div>

              <div className="rounded-2xl royal-card p-5">
                <div className="flex items-center justify-between text-amber-200/80 text-xs mb-2">
                  <span>Completed Sessions</span>
                  <Award className="h-4 w-4 text-amber-300" />
                </div>
                <div className="text-2xl font-bold font-mono text-amber-300">{stats.completedExamsCount}</div>
                <p className="text-[11px] text-slate-400 mt-1">Evaluated &amp; archived</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'papers' && (
          <QuestionPapers
            onOpenPreview={handleOpenPaperPreview}
            onCreateExam={handleCreateExamFromPaper}
          />
        )}

        {activeTab === 'preview_paper' && previewPaperId && (
          <PaperValidationPreview
            paperId={previewPaperId}
            onBack={() => setActiveTab('papers')}
            onCreateExam={handleCreateExamFromPaper}
          />
        )}

        {activeTab === 'create_exam' && (
          <CreateExam
            initialPaperId={previewPaperId || undefined}
            onBack={() => setActiveTab('overview')}
            onSuccess={(examId) => handleOpenLiveMonitoring(examId)}
          />
        )}

        {activeTab === 'live_monitoring' && (
          <LiveExamMonitoring
            examId={selectedExamId || ''}
            onViewComparison={(id) => handleOpenComparison(id)}
          />
        )}

        {activeTab === 'comparison' && (
          <ComparisonAnalytics
            examId={selectedExamId || ''}
            onSelectExam={(id) => setSelectedExamId(id)}
          />
        )}

        {activeTab === 'history' && (
          <ExamHistory
            onSelectExam={(id) => handleOpenComparison(id)}
            onMonitorExam={(id) => handleOpenLiveMonitoring(id)}
          />
        )}

        {activeTab === 'exam_logs' && <ExamLogs />}

        {activeTab === 'participants' && <ParticipantsManagement />}
      </div>
    </div>
  );
};
