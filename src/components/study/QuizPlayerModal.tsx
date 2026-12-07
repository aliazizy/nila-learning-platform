import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  ArrowLeft,
  Send,
  Flag,
  Award,
  BookOpen,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { Quiz, QuizQuestion, QuizAttempt } from '../../types/studyManagement';
import { ReportItemModal } from './ReportItemModal';
import { useAuth } from '../../context/AuthContext';

interface QuizPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  quiz: Quiz;
  learnerProfileId?: string;
}

export const QuizPlayerModal: React.FC<QuizPlayerModalProps> = ({
  isOpen,
  onClose,
  quiz,
  learnerProfileId: propLearnerProfileId,
}) => {
  const { sessionToken, activeProfile } = useAuth();
  const learnerProfileId = propLearnerProfileId || activeProfile?.id;

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, any>>({});
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});
  const [instantFeedbacks, setInstantFeedbacks] = useState<Record<string, any>>({});
  const [reportQuestionId, setReportQuestionId] = useState<string | null>(null);
  const [showUnansweredWarning, setShowUnansweredWarning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const attemptInitRef = useRef<{ quizId: string; learnerProfileId?: string; inProgress: boolean }>({
    quizId: '',
    learnerProfileId: undefined,
    inProgress: false,
  });

  // Initialize Quiz & Attempt
  useEffect(() => {
    if (!isOpen) {
      attemptInitRef.current = { quizId: '', learnerProfileId: undefined, inProgress: false };
      return;
    }

    if (
      attemptInitRef.current.inProgress &&
      attemptInitRef.current.quizId === quiz.id &&
      attemptInitRef.current.learnerProfileId === learnerProfileId
    ) {
      return;
    }

    attemptInitRef.current = {
      quizId: quiz.id,
      learnerProfileId,
      inProgress: true,
    };

    const initQuiz = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const headers: Record<string, string> = {};
        if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

        const res = await fetch(`/api/v1/quizzes/${quiz.id}`, { headers });
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          setErrorMessage('Unexpected server response format.');
          setIsLoading(false);
          return;
        }

        if (res.ok) {
          const data = await res.json();
          setQuestions(data.questions || []);
          setCurrentIndex(0);
          setUserAnswers({});
          setInstantFeedbacks({});
          setIsCompleted(false);

          if (quiz.config.timeLimitMinutes && quiz.config.mode === 'exam') {
            setTimeRemainingSeconds(quiz.config.timeLimitMinutes * 60);
          }

          // Start attempt
          if (learnerProfileId && sessionToken) {
            const aRes = await fetch(`/api/v1/quizzes/${quiz.id}/attempts/start`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${sessionToken}`,
              },
              body: JSON.stringify({
                learnerProfileId,
                mode: quiz.config.mode,
              }),
            });
            if (aRes.ok) {
              const aData = await aRes.json();
              setAttempt(aData.attempt);
            }
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          setErrorMessage(errData.error || 'Failed to load assessment.');
        }
      } catch (err: any) {
        console.error('Error initializing quiz:', err);
        setErrorMessage(err.message || 'Network error.');
      } finally {
        setIsLoading(false);
      }
    };

    initQuiz();
  }, [isOpen, quiz.id, quiz.config.mode, quiz.config.timeLimitMinutes, learnerProfileId, sessionToken]);

  // Countdown timer for timed exam mode
  useEffect(() => {
    if (!isOpen || isCompleted || timeRemainingSeconds === null || timeRemainingSeconds <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setTimeRemainingSeconds((prev) => {
        if (prev !== null && prev <= 1) {
          clearInterval(timer);
          handleSubmitQuiz();
          return 0;
        }
        return prev !== null ? prev - 1 : null;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, isCompleted, timeRemainingSeconds]);

  const currentQ = questions[currentIndex];

  const handleAnswerChange = async (qId: string, answer: any) => {
    setUserAnswers((prev) => ({ ...prev, [qId]: answer }));

    // In Practice Mode, submit to server for instant grading feedback
    if (attempt && quiz.config.mode === 'practice') {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

        const res = await fetch(`/api/v1/quizzes/attempts/${attempt.id}/answer`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ questionId: qId, answer }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.instantFeedback) {
            setInstantFeedbacks((prev) => ({ ...prev, [qId]: data.instantFeedback }));
          }
        }
      } catch (err) {
        console.error('Error saving answer:', err);
      }
    }
  };

  const handleSubmitQuiz = async () => {
    if (!attempt) return;
    setIsSubmitting(true);
    setShowUnansweredWarning(false);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

      // Save any remaining answers in exam mode first
      for (const [qId, ans] of Object.entries(userAnswers)) {
        await fetch(`/api/v1/quizzes/attempts/${attempt.id}/answer`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ questionId: qId, answer: ans }),
        });
      }

      // Final submit and scoring
      const res = await fetch(`/api/v1/quizzes/attempts/${attempt.id}/submit`, {
        method: 'POST',
        headers,
      });

      if (res.ok) {
        const data = await res.json();
        setAttempt(data.attempt);
        setIsCompleted(true);
      }
    } catch (err) {
      console.error('Error submitting quiz attempt:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const unansweredCount = questions.filter((q) => userAnswers[q.id] === undefined || userAnswers[q.id] === '').length;

  if (!isOpen) return null;

  // Format time display (MM:SS)
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`${quiz.title} Assessment`}
    >
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full flex flex-col max-h-[92vh] shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4 bg-slate-900/90">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-100 truncate">{quiz.title}</h2>
              <p className="text-[11px] text-slate-400">
                {quiz.config.mode === 'exam' ? 'Exam Mode (Strict Assessment)' : 'Practice Mode (Instant Socratic Feedback)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {timeRemainingSeconds !== null && (
              <div
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-1.5 ${
                  timeRemainingSeconds < 120
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 animate-pulse'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTime(timeRemainingSeconds)}</span>
              </div>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800 transition"
              aria-label="Close Quiz"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {isLoading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-10 h-10 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-slate-400">Preparing assessment questions...</p>
            </div>
          ) : isCompleted && attempt ? (
            /* Results Breakdown Screen */
            <div className="space-y-6 max-w-2xl mx-auto py-2">
              <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-950/80 border border-indigo-500/30 text-center space-y-3">
                <div
                  className={`w-16 h-16 rounded-3xl flex items-center justify-center mx-auto text-2xl font-black ${
                    attempt.passed
                      ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-400'
                      : 'bg-amber-500/20 border border-amber-500/40 text-amber-400'
                  }`}
                >
                  {attempt.scorePercentage}%
                </div>
                <h3 className="text-xl font-bold text-white">
                  {attempt.passed ? 'Assessment Passed!' : 'Assessment Completed'}
                </h3>
                <p className="text-xs text-slate-300">
                  Total Score: {attempt.score} of {attempt.maxScore} marks (Pass mark:{' '}
                  {quiz.config.passingScorePercentage}%)
                </p>
              </div>

              {/* Question-by-Question Review with Model Answers */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Detailed Examiner Mark Scheme & Breakdown
                </h4>

                {questions.map((q, idx) => {
                  const graded = attempt.gradedAnswers?.[q.id];
                  const isQCorrect = graded?.isCorrect;

                  return (
                    <div
                      key={q.id}
                      className={`p-4 rounded-2xl border text-xs space-y-3 ${
                        isQCorrect
                          ? 'bg-emerald-950/20 border-emerald-800/40'
                          : 'bg-rose-950/20 border-rose-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 font-bold text-slate-200">
                          {isQCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                          )}
                          <span>
                            Q{idx + 1}: {q.prompt}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-slate-300 flex-shrink-0">
                          {graded?.score || 0}/{q.marks || 1} M
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                        <div className="p-2.5 bg-slate-900/60 rounded-xl border border-slate-800">
                          <span className="text-slate-500 font-bold block mb-1">Your Submitted Response:</span>
                          <span className="text-slate-200">
                            {typeof userAnswers[q.id] === 'object'
                              ? JSON.stringify(userAnswers[q.id])
                              : String(userAnswers[q.id] || 'None')}
                          </span>
                        </div>
                        <div className="p-2.5 bg-indigo-950/40 rounded-xl border border-indigo-800/50">
                          <span className="text-indigo-400 font-bold block mb-1">Model / Accepted Answer:</span>
                          <span className="text-indigo-200 font-medium">
                            {typeof graded?.correctAnswer === 'object'
                              ? JSON.stringify(graded.correctAnswer)
                              : String(graded?.correctAnswer || 'See explanation')}
                          </span>
                        </div>
                      </div>

                      {graded?.explanation && (
                        <div className="p-2.5 bg-slate-900/40 rounded-xl text-[11px] text-slate-400 border border-slate-800 flex items-start gap-2">
                          <BookOpen className="w-3.5 h-3.5 text-slate-500 flex-shrink-0 mt-0.5" />
                          <span>{graded.explanation}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 text-center">
                <button
                  onClick={onClose}
                  className="w-full sm:w-auto px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 transition"
                >
                  Finish Review
                </button>
              </div>
            </div>
          ) : currentQ ? (
            /* Active Question Interface */
            <div className="space-y-6">
              {/* Question Meta Bar */}
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-bold tracking-wider text-slate-300">
                  QUESTION {currentIndex + 1} OF {questions.length} • {currentQ.marks || 1} MARKS
                </span>
                <button
                  onClick={() => setReportQuestionId(currentQ.id)}
                  className="flex items-center gap-1 hover:text-rose-400 transition"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report</span>
                </button>
              </div>

              {/* Question Prompt */}
              <div className="p-5 rounded-2xl bg-slate-800/70 border border-slate-700/80 space-y-2">
                <p className="text-base font-semibold text-slate-100 leading-relaxed">{currentQ.prompt}</p>
                {currentQ.examinerTip && (
                  <p className="text-xs text-amber-300/90 font-medium">💡 Examiner Tip: {currentQ.examinerTip}</p>
                )}
              </div>

              {/* 8 Question Type Renderers */}
              <div className="space-y-3">
                {/* 1. Multiple Choice */}
                {currentQ.type === 'multiple_choice' && currentQ.options && (
                  <div className="space-y-2">
                    {currentQ.options.map((opt) => {
                      const isSelected = userAnswers[currentQ.id] === opt.id || userAnswers[currentQ.id] === opt.text;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => handleAnswerChange(currentQ.id, opt.id)}
                          className={`w-full p-4 rounded-2xl border text-left text-sm font-medium transition flex items-center justify-between ${
                            isSelected
                              ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md'
                              : 'bg-slate-800/40 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <span>{opt.text}</span>
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs ${
                              isSelected ? 'border-indigo-400 bg-indigo-500 text-white' : 'border-slate-600'
                            }`}
                          >
                            {isSelected ? '✓' : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 2. Multiple Select */}
                {currentQ.type === 'multiple_select' && currentQ.options && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400 mb-1">Select all options that apply:</p>
                    {currentQ.options.map((opt) => {
                      const selectedList: string[] = Array.isArray(userAnswers[currentQ.id])
                        ? userAnswers[currentQ.id]
                        : [];
                      const isSelected = selectedList.includes(opt.id);

                      return (
                        <button
                          key={opt.id}
                          onClick={() => {
                            const next = isSelected
                              ? selectedList.filter((id) => id !== opt.id)
                              : [...selectedList, opt.id];
                            handleAnswerChange(currentQ.id, next);
                          }}
                          className={`w-full p-4 rounded-2xl border text-left text-sm font-medium transition flex items-center justify-between ${
                            isSelected
                              ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md'
                              : 'bg-slate-800/40 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span>{opt.text}</span>
                          <span
                            className={`w-5 h-5 rounded-lg border flex items-center justify-center text-xs ${
                              isSelected ? 'border-indigo-400 bg-indigo-500 text-white' : 'border-slate-600'
                            }`}
                          >
                            {isSelected ? '✓' : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 3. True / False */}
                {currentQ.type === 'true_false' && (
                  <div className="grid grid-cols-2 gap-3">
                    {['True', 'False'].map((tf) => {
                      const isSelected = String(userAnswers[currentQ.id]).toLowerCase() === tf.toLowerCase();
                      return (
                        <button
                          key={tf}
                          onClick={() => handleAnswerChange(currentQ.id, tf.toLowerCase())}
                          className={`p-5 rounded-2xl border text-center font-bold text-sm transition ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                              : 'bg-slate-800/40 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {tf}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 4. Fill in the blank */}
                {currentQ.type === 'fill_in_the_blank' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5">Missing Word / Term:</label>
                    <input
                      type="text"
                      value={userAnswers[currentQ.id] || ''}
                      onChange={(e) => handleAnswerChange(currentQ.id, e.target.value)}
                      placeholder="Type the exact scientific term..."
                      className="w-full text-sm border border-slate-700 rounded-xl p-3.5 bg-slate-800/90 text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                    />
                  </div>
                )}

                {/* 5. Short written answer */}
                {currentQ.type === 'short_answer' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5">
                      Your Written Response (GCSE Model Mark Scheme Evaluation):
                    </label>
                    <textarea
                      value={userAnswers[currentQ.id] || ''}
                      onChange={(e) => handleAnswerChange(currentQ.id, e.target.value)}
                      rows={4}
                      placeholder="Explain using key scientific vocabulary and clear cause-and-effect reasoning..."
                      className="w-full text-sm border border-slate-700 rounded-xl p-3.5 bg-slate-800/90 text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                    />
                  </div>
                )}

                {/* 6. Calculation */}
                {currentQ.type === 'calculation' && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-slate-400 mb-1.5">
                          Calculated Numerical Value:
                        </label>
                        <input
                          type="number"
                          step="any"
                          value={userAnswers[currentQ.id] || ''}
                          onChange={(e) => handleAnswerChange(currentQ.id, e.target.value)}
                          placeholder="e.g. 500"
                          className="w-full text-sm border border-slate-700 rounded-xl p-3.5 bg-slate-800/90 text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                        />
                      </div>
                      {currentQ.calculationSpec?.requiredUnits && (
                        <div className="w-24">
                          <label className="block text-xs font-bold text-slate-400 mb-1.5">Units:</label>
                          <div className="p-3.5 bg-slate-800 border border-slate-700 rounded-xl text-center font-bold text-indigo-300 text-sm">
                            {currentQ.calculationSpec.requiredUnits}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 7. Ordering / Sequencing */}
                {currentQ.type === 'ordering' && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400 mb-1">
                      Use the Up and Down arrows to arrange the procedure in chronological order:
                    </p>
                    {(() => {
                      const currentSeq: string[] =
                        userAnswers[currentQ.id] || currentQ.orderingSequence || [];

                      const moveItem = (idx: number, dir: -1 | 1) => {
                        const target = idx + dir;
                        if (target < 0 || target >= currentSeq.length) return;
                        const copy = [...currentSeq];
                        const temp = copy[idx];
                        copy[idx] = copy[target];
                        copy[target] = temp;
                        handleAnswerChange(currentQ.id, copy);
                      };

                      return currentSeq.map((item, idx) => (
                        <div
                          key={item}
                          className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-slate-700 font-bold flex items-center justify-center text-[10px]">
                              {idx + 1}
                            </span>
                            <span className="text-slate-200 font-medium">{item}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => moveItem(idx, -1)}
                              disabled={idx === 0}
                              className="p-1 rounded-lg bg-slate-700 text-slate-300 hover:text-white disabled:opacity-30"
                              title="Move step up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => moveItem(idx, 1)}
                              disabled={idx === currentSeq.length - 1}
                              className="p-1 rounded-lg bg-slate-700 text-slate-300 hover:text-white disabled:opacity-30"
                              title="Move step down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                )}

                {/* 8. Matching Pairs */}
                {currentQ.type === 'matching' && currentQ.matchingPairs && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-400">Select the matching scientific definition for each component:</p>
                    {(() => {
                      const rights = currentQ.matchingPairs.map((p) => p.right);
                      const currentMap: Record<string, string> = userAnswers[currentQ.id] || {};

                      return currentQ.matchingPairs.map((pair) => (
                        <div
                          key={pair.id}
                          className="p-3.5 rounded-2xl bg-slate-800/50 border border-slate-700/80 space-y-2 text-xs"
                        >
                          <span className="font-bold text-indigo-300">{pair.left}</span>
                          <select
                            value={currentMap[pair.left] || ''}
                            onChange={(e) => {
                              const next = { ...currentMap, [pair.left]: e.target.value };
                              handleAnswerChange(currentQ.id, next);
                            }}
                            className="w-full text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-900 text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                          >
                            <option value="">-- Choose matching description --</option>
                            {rights.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>
                      ));
                    })()}
                  </div>
                )}

                {/* Instant Feedback in Practice Mode */}
                {quiz.config.mode === 'practice' && instantFeedbacks[currentQ.id] && (
                  <div
                    className={`p-4 rounded-2xl border text-xs space-y-2 mt-4 ${
                      instantFeedbacks[currentQ.id].isCorrect
                        ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-300'
                        : 'bg-rose-950/30 border-rose-700/50 text-rose-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      {instantFeedbacks[currentQ.id].isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400" />
                      )}
                      <span>{instantFeedbacks[currentQ.id].feedback}</span>
                    </div>
                    {instantFeedbacks[currentQ.id].explanation && (
                      <p className="text-slate-300 leading-relaxed">
                        {instantFeedbacks[currentQ.id].explanation}
                      </p>
                    )}
                  </div>
                )}

                {/* Optional Hint Toggle */}
                {quiz.config.allowHints && currentQ.hint && (
                  <div className="pt-2">
                    {showHint[currentQ.id] ? (
                      <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-300 flex items-start gap-2">
                        <Lightbulb className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        <span>{currentQ.hint}</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowHint((prev) => ({ ...prev, [currentQ.id]: true }))}
                        className="text-xs text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 transition"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span>Need a hint?</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Unanswered Questions Warning Banner */}
              {showUnansweredWarning && unansweredCount > 0 && (
                <div className="p-4 bg-amber-950/40 border border-amber-600/50 rounded-2xl text-xs text-amber-300 space-y-2">
                  <div className="flex items-center gap-2 font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Unanswered Questions Alert</span>
                  </div>
                  <p>
                    You have {unansweredCount} unanswered question{unansweredCount > 1 ? 's' : ''}. Are you sure you
                    want to submit your exam now?
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={handleSubmitQuiz}
                      disabled={isSubmitting}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg transition"
                    >
                      {isSubmitting ? 'Submitting...' : 'Yes, Submit Now'}
                    </button>
                    <button
                      onClick={() => setShowUnansweredWarning(false)}
                      className="px-3 py-1.5 bg-slate-800 text-slate-300 hover:bg-slate-700 rounded-lg transition"
                    >
                      Review Questions
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Navigation */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-800 gap-3">
                <button
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  disabled={currentIndex === 0}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-40"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                {currentIndex + 1 < questions.length ? (
                  <button
                    onClick={() => setCurrentIndex((i) => i + 1)}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition flex items-center gap-2"
                  >
                    <span>Next Question</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (unansweredCount > 0 && !showUnansweredWarning) {
                        setShowUnansweredWarning(true);
                      } else {
                        handleSubmitQuiz();
                      }
                    }}
                    disabled={isSubmitting}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition flex items-center gap-2 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSubmitting ? 'Submitting...' : 'Submit Assessment'}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="py-16 text-center text-slate-400">No questions found in this assessment.</div>
          )}
        </div>
      </div>

      {/* Pupil Report Modal */}
      {reportQuestionId && (
        <ReportItemModal
          isOpen={Boolean(reportQuestionId)}
          onClose={() => setReportQuestionId(null)}
          itemType="quiz_question"
          itemId={reportQuestionId}
          moduleId={quiz.moduleId}
          quizId={quiz.id}
          learnerProfileId={learnerProfileId}
        />
      )}
    </div>
  );
};
