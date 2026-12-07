import { FC, useState } from 'react';
import { StudentModel, AppView } from '../types';
import { GCSE_TOPICS } from '../data/curriculum';
import { MISCONCEPTIONS_DATABASE } from '../data/misconceptions';
import { 
  Brain, 
  Target, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Play, 
  Sparkles, 
  BookOpen, 
  Layers, 
  Check,
  ChevronRight,
  ArrowUpRight,
  ShieldAlert,
  Award,
  RefreshCw,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { FlashcardPlayerModal } from './study/FlashcardPlayerModal';
import { QuizPlayerModal } from './study/QuizPlayerModal';
import { FlashcardDeck, Quiz } from '../types/studyManagement';
import { useAuth } from '../context/AuthContext';
import { fetchDecksForTopic, resolveModulesForTopic } from '../services/studyService';

interface BiologyBrainDashboardProps {
  student: StudentModel;
  onUpdateStudent: (updated: StudentModel) => void;
  onNavigate: (view: AppView, metadata?: any) => void;
}

export const BiologyBrainDashboard: FC<BiologyBrainDashboardProps> = ({
  student,
  onUpdateStudent,
  onNavigate,
}) => {
  const { user, sessionToken, activeProfile } = useAuth();

  const [sessionCompletedModal, setSessionCompletedModal] = useState(false);
  const [activeDeck, setActiveDeck] = useState<FlashcardDeck | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    student.dailySession?.steps?.[0]?.topicId || 'cell_biology'
  );
  const [studyError, setStudyError] = useState<string | null>(null);
  const [loadingStudy, setLoadingStudy] = useState<'flashcards' | 'quiz' | null>(null);

  const currentTopic = GCSE_TOPICS.find((t) => t.id === selectedTopicId) || GCSE_TOPICS[0];

  const handleLaunchFlashcards = async (topicIdOverride?: string) => {
    const topicId = topicIdOverride || selectedTopicId;
    const topicObj = GCSE_TOPICS.find((t) => t.id === topicId);
    const topicTitle = topicObj?.title || topicId;

    setStudyError(null);
    setLoadingStudy('flashcards');

    try {
      const { decks, error } = await fetchDecksForTopic(topicId, sessionToken);
      if (error) {
        setStudyError(error.message);
        return;
      }

      if (decks && decks.length > 0) {
        setActiveDeck(decks[0]);
      } else {
        setStudyError(`No active flashcard decks found for "${topicTitle}".`);
      }
    } catch (err: any) {
      console.error('Error opening flashcards:', err);
      setStudyError(err.message || 'Network error occurred while fetching flashcards.');
    } finally {
      setLoadingStudy(null);
    }
  };

  const handleLaunchQuiz = async (topicIdOverride?: string) => {
    const topicId = topicIdOverride || selectedTopicId;
    const topicObj = GCSE_TOPICS.find((t) => t.id === topicId);
    const topicTitle = topicObj?.title || topicId;

    setStudyError(null);
    setLoadingStudy('quiz');

    try {
      const moduleIds = await resolveModulesForTopic(topicId);
      const targetModuleId = moduleIds[0] || 'mod_plat_microscopy_calc';
      const headers: Record<string, string> = {};
      if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

      const res = await fetch(`/api/v1/modules/${targetModuleId}/quizzes`, { headers });
      const contentType = res.headers.get('content-type') || '';

      // Check Content-Type before attempting JSON parsing
      if (!contentType.includes('application/json')) {
        setStudyError(
          'The server returned an unexpected response (non-JSON format). This occurs when API routes are not reached or backend service is updating.'
        );
        return;
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setStudyError(errData.error || `Unable to load assessment (HTTP ${res.status}).`);
        return;
      }

      const data = await res.json();
      if (data.quizzes && data.quizzes.length > 0) {
        setActiveQuiz(data.quizzes[0]);
      } else {
        setStudyError(`No active quizzes found for "${topicTitle}".`);
      }
    } catch (err: any) {
      console.error('Error opening quiz:', err);
      setStudyError(err.message || 'Network error occurred while fetching assessments.');
    } finally {
      setLoadingStudy(null);
    }
  };

  // Calculate overall mastery
  const topicsList = GCSE_TOPICS;
  const masteryValues = Object.values(student.topicMastery) as number[];
  const avgMastery = Math.round(
    masteryValues.reduce((a, b) => a + b, 0) / (masteryValues.length || 1)
  );

  // Cards due for spaced repetition review today
  const dueCardsCount = student.spacedCards.filter(
    (c) => new Date(c.nextReviewDue) <= new Date()
  ).length;

  // Active misconceptions
  const activeMisconceptions = student.misconceptions.filter((m) => m.status !== 'cleared');

  // Handle completing a step in Today's 12-minute session
  const handleToggleStep = (index: number) => {
    const updatedSteps = [...student.dailySession.steps];
    updatedSteps[index].completed = !updatedSteps[index].completed;
    
    const allDone = updatedSteps.every((s) => s.completed);
    
    const updatedStudent: StudentModel = {
      ...student,
      dailySession: {
        ...student.dailySession,
        completed: allDone,
        steps: updatedSteps
      },
      completedQuestionsCount: student.completedQuestionsCount + 1,
      totalMarksScored: student.totalMarksScored + 2,
      totalMarksPossible: student.totalMarksPossible + 2,
    };

    if (allDone && !sessionCompletedModal) {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 }
      });
      setSessionCompletedModal(true);
    }

    onUpdateStudent(updatedStudent);
  };

  const handleLaunchStep = (index: number) => {
    const step = student.dailySession.steps[index];
    if (step.type === 'retrieval') {
      handleLaunchFlashcards(step.topicId);
    } else if (step.type === 'practical') {
      onNavigate('practical');
    } else if (step.type === 'exam_6_marker' || step.type === 'calculation') {
      handleLaunchQuiz(step.topicId);
    } else if (step.type === 'misconception_remediation') {
      onNavigate('teach', { topicId: step.topicId, misconceptionId: step.misconceptionId });
    } else {
      onNavigate('teach', { topicId: step.topicId });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 Cols): Daily Session & Core Study Activities */}
        <div className="lg:col-span-5 space-y-6">
          {/* Today's 12-Minute Precision Workout Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-gray-900">Today’s 12-Minute Session</h2>
                  <p className="text-xs text-gray-500">Adaptive daily workout targeting high-probability marks</p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                {student.dailySession.steps.filter((s) => s.completed).length}/5 Done
              </span>
            </div>

            {/* Step List */}
            <div className="space-y-2.5">
              {student.dailySession.steps.map((step, idx) => (
                <div
                  key={step.id}
                  className={`flex items-start justify-between gap-3 p-3 rounded-xl border transition ${
                    step.completed
                      ? 'bg-emerald-50/50 border-emerald-200 text-gray-500'
                      : 'bg-gray-50 border-gray-200 hover:border-gray-300 text-gray-900'
                  }`}
                >
                  <button
                    onClick={() => handleToggleStep(idx)}
                    className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-md flex items-center justify-center border transition ${
                      step.completed
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-gray-300 hover:border-emerald-500 bg-white text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </button>

                  <div className="flex-1 cursor-pointer" onClick={() => handleLaunchStep(idx)}>
                    <h4 className={`text-xs font-bold ${step.completed ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                      {step.title}
                    </h4>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">{step.description}</p>
                  </div>

                  <button
                    onClick={() => handleLaunchStep(idx)}
                    className="p-1 rounded-md bg-white hover:bg-gray-900 hover:text-white text-gray-500 border border-gray-200 transition flex-shrink-0"
                    title="Launch step"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Quick Action Button */}
            <button
              onClick={() => {
                const firstIncomplete = student.dailySession.steps.findIndex((s) => !s.completed);
                if (firstIncomplete !== -1) {
                  handleLaunchStep(firstIncomplete);
                } else {
                  handleLaunchQuiz();
                }
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Start Daily 12-Min Precision Drill</span>
            </button>
          </div>

          {/* Interactive Study Modules: Flashcards & Quiz Assessment */}
          <div className="space-y-3">
            {/* Topic Switcher Bar */}
            <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Active Study Topic</span>
                <span className="text-[11px] font-semibold text-emerald-700">{currentTopic.title}</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                {GCSE_TOPICS.map((topic) => {
                  const isSelected = topic.id === selectedTopicId;
                  return (
                    <button
                      key={topic.id}
                      onClick={() => {
                        setSelectedTopicId(topic.id);
                        setStudyError(null);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                        isSelected
                          ? 'bg-violet-700 text-white shadow-xs'
                          : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                      }`}
                    >
                      {topic.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Error message banner if backend API returns non-JSON or fails */}
            {studyError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start justify-between gap-3 shadow-xs">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-red-950">Unable to load study materials</p>
                    <p className="text-red-800 mt-0.5 leading-relaxed">{studyError}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => onNavigate('teach', { topicId: selectedTopicId })}
                    className="px-2 py-1 bg-white hover:bg-red-100 text-red-900 border border-red-300 rounded-md font-semibold text-[11px] transition"
                  >
                    Teach Me
                  </button>
                  <button
                    onClick={() => setStudyError(null)}
                    className="p-1 hover:bg-red-200/60 rounded text-red-700 transition"
                    title="Dismiss"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Flashcards Activity Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-violet-900 via-slate-900 to-indigo-950 text-white shadow-sm border border-violet-800/60 flex flex-col justify-between space-y-4">
                <div className="flex items-start justify-between">
                  <div className="p-2.5 bg-violet-600/30 rounded-xl text-violet-300 border border-violet-500/40">
                    <Layers className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                    Spaced Repetition
                  </span>
                </div>
                <div>
                  <h4 className="font-bold text-sm text-white">Interactive Flashcards</h4>
                  <p className="text-xs text-violet-200/80 mt-1">
                    Master key concepts for <strong>{currentTopic.title}</strong> with SM-2 spaced repetition, 3D flip card and keyboard shortcuts.
                  </p>
                </div>
                <button
                  onClick={() => handleLaunchFlashcards()}
                  disabled={loadingStudy === 'flashcards'}
                  className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2"
                >
                  {loadingStudy === 'flashcards' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Layers className="w-3.5 h-3.5" />
                  )}
                  <span>Launch Flashcards ({dueCardsCount} due)</span>
                </button>
              </div>

              {/* Quiz Assessment Activity Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-900 via-slate-900 to-blue-950 text-white shadow-sm border border-indigo-800/60 flex flex-col justify-between space-y-4">
                <div className="flex items-start justify-between">
                  <div className="p-2.5 bg-indigo-600/30 rounded-xl text-indigo-300 border border-indigo-500/40">
                    <Award className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    Practice & Exam Modes
                  </span>
                </div>
                <div>
                  <h4 className="font-bold text-sm text-white">Assessment & Quizzes</h4>
                  <p className="text-xs text-indigo-200/80 mt-1">
                    Test mastery in <strong>{currentTopic.title}</strong> across 8 question types with instant Socratic feedback or timed exam conditions.
                  </p>
                </div>
                <button
                  onClick={() => handleLaunchQuiz()}
                  disabled={loadingStudy === 'quiz'}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2"
                >
                  {loadingStudy === 'quiz' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Award className="w-3.5 h-3.5" />
                  )}
                  <span>Start Assessment</span>
                </button>
              </div>
            </div>
          </div>

          {/* Misconception Tracker Card (Soft Red Alert Theme) */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-red-50 text-red-700 border border-red-200">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900">Misconception Radar</h3>
                  <p className="text-xs text-gray-500">Examiner traps & conceptual confusion</p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-200">
                {activeMisconceptions.length} Active
              </span>
            </div>

            {/* Prominent Critical Misconception banner if available */}
            <div className="bg-[#FEF2F2] border border-[#FEE2E2] rounded-xl p-3.5 text-xs">
              <h4 className="font-bold text-[#991B1B] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                <span>Critical Misconception Found:</span>
              </h4>
              <p className="text-[#B91C1C] mt-1 leading-relaxed">
                Confusing <strong className="text-red-950">antibodies</strong> with <strong className="text-red-950">antibiotics</strong> in 6-mark responses (antibiotics only kill bacteria, not viruses!).
              </p>
            </div>

            <div className="space-y-2">
              {student.misconceptions.map((rec) => {
                const fullInfo = MISCONCEPTIONS_DATABASE.find((m) => m.id === rec.misconceptionId);
                const isCleared = rec.status === 'cleared';
                return (
                  <div
                    key={rec.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs transition ${
                      isCleared
                        ? 'bg-emerald-50/40 border-emerald-200 text-gray-700'
                        : rec.status === 'reviewing'
                        ? 'bg-amber-50/60 border-amber-200 text-gray-900'
                        : 'bg-red-50/40 border-red-200 text-gray-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {isCleared ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                      )}
                      <div>
                        <span className="font-semibold block text-gray-900">
                          {fullInfo?.title || rec.misconceptionId}
                        </span>
                        <span className="text-[11px] text-gray-500">
                          Status: <strong className={isCleared ? 'text-emerald-700' : 'text-amber-700'}>{rec.status}</strong> • Tested {rec.attemptsCount}x
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => onNavigate('teach', { topicId: rec.topicId, misconceptionId: rec.misconceptionId })}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-gray-900 hover:text-white text-gray-700 border border-gray-300 transition text-[11px] font-semibold flex items-center gap-1 shadow-2xs"
                    >
                      <span>Remediate</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Spaced Repetition Queue Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-gray-900">Spaced Repetition Deck</h4>
                <p className="text-xs text-gray-500">
                  <span className="text-indigo-700 font-bold">{dueCardsCount} cards</span> due for review today
                </p>
              </div>
            </div>

            <button
              onClick={() => handleLaunchFlashcards()}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition"
            >
              Start Recall Drill
            </button>
          </div>
        </div>

        {/* Right Column (7 Cols): Topic Mastery Breakdown & Exam Skills */}
        <div className="lg:col-span-7 space-y-6">
          {/* Topic Mastery Progress List */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Topic Mastery</h2>
                <p className="text-xs text-gray-500 mt-0.5">Overall curriculum coverage: <strong className="text-emerald-700">{avgMastery}%</strong></p>
              </div>
              <button 
                onClick={() => onNavigate('teach')}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
              >
                <span>View Detailed Spec</span>
                <span>→</span>
              </button>
            </div>

            <div className="space-y-3.5">
              {topicsList.map((topic) => {
                const mastery = student.topicMastery[topic.id] || 0;
                const isPriority = mastery < 60;
                const isSelected = topic.id === selectedTopicId;
                return (
                  <div
                    key={topic.id}
                    onClick={() => {
                      setSelectedTopicId(topic.id);
                      setStudyError(null);
                    }}
                    className={`group cursor-pointer p-3.5 rounded-xl border transition ${
                      isSelected
                        ? 'bg-violet-50/60 border-violet-300 ring-1 ring-violet-300'
                        : 'bg-gray-50 hover:bg-gray-100/90 border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2.5">
                        <span className={`font-bold text-xs sm:text-sm transition ${
                          isSelected ? 'text-violet-900 font-extrabold' : 'text-gray-900 group-hover:text-emerald-700'
                        }`}>
                          {topic.title}
                        </span>
                        {isPriority && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-red-100 text-red-700 border border-red-200">
                            Priority
                          </span>
                        )}
                        {isSelected && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-violet-200 text-violet-800">
                            Active Topic
                          </span>
                        )}
                      </div>
                      <span className="font-mono font-bold text-xs text-gray-700">
                        {mastery}%
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          mastery >= 75
                            ? 'bg-emerald-500'
                            : mastery >= 50
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${mastery}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Exam Skills & Assessment Breakdown */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-base text-gray-900">AQA Exam Skills Matrix</h3>
                <p className="text-xs text-gray-500">Diagnostic performance across GCSE Assessment Objectives</p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <Target className="w-4 h-4 text-violet-600" />
                <span>AO1 / AO2 / AO3</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'Recall (AO1)', value: student.examSkills.recall, desc: 'Facts & definitions' },
                { label: 'Application (AO2)', value: student.examSkills.application, desc: 'Novel scenarios' },
                { label: 'Calculations', value: student.examSkills.calculations, desc: 'Equations & units' },
                { label: '6-Mark Extended', value: student.examSkills.extendedWriting, desc: 'Structured prose' },
                { label: 'Data Analysis', value: student.examSkills.dataInterpretation, desc: 'Graphs & tables' },
                { label: 'Required Practicals', value: student.examSkills.requiredPracticals, desc: 'Methods & safety' },
              ].map((skill) => (
                <div key={skill.label} className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
                  <span className="text-xs font-bold text-gray-900 block">{skill.label}</span>
                  <p className="text-[11px] text-gray-500">{skill.desc}</p>
                  <div className="pt-2 flex items-baseline justify-between">
                    <span className="text-base font-black font-mono text-gray-900">{skill.value}%</span>
                    <span className={`text-[11px] font-bold ${
                      skill.value >= 70 ? 'text-emerald-600' : skill.value >= 50 ? 'text-amber-600' : 'text-red-600'
                    }`}>
                      {skill.value >= 70 ? 'Strong' : skill.value >= 50 ? 'Moderate' : 'Weak'}
                    </span>
                  </div>
                  {/* Mini bar */}
                  <div className="w-full bg-gray-200 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        skill.value >= 70 ? 'bg-emerald-500' : skill.value >= 50 ? 'bg-amber-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${skill.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Flashcard Player Modal */}
      {activeDeck && (
        <FlashcardPlayerModal
          isOpen={Boolean(activeDeck)}
          onClose={() => setActiveDeck(null)}
          deck={activeDeck}
          learnerProfileId={activeProfile?.id}
        />
      )}

      {/* Quiz Player Modal */}
      {activeQuiz && (
        <QuizPlayerModal
          isOpen={Boolean(activeQuiz)}
          onClose={() => setActiveQuiz(null)}
          quiz={activeQuiz}
          learnerProfileId={activeProfile?.id}
        />
      )}
    </div>
  );
};
