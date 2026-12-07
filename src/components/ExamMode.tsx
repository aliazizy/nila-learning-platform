import { FC, useState } from 'react';
import { StudentModel, TopicId, AppView } from '../types';
import { EXAM_QUESTIONS_BANK } from '../data/examQuestions';
import { GCSE_TOPICS } from '../data/curriculum';
import { 
  PenTool, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Sparkles, 
  Eye, 
  Send, 
  FileText
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';

interface ExamModeProps {
  student: StudentModel;
  initialTopicId?: TopicId;
  initialQuestionId?: string;
  onUpdateStudent: (updated: StudentModel) => void;
  onNavigate: (view: AppView, metadata?: any) => void;
}

interface MarkResult {
  score: number;
  maxMarks: number;
  awardedPoints: string[];
  missingPoints: string[];
  examinerFeedback: string;
  commandWordGuidance: string;
  remediationQuestion?: {
    question: string;
    expectedTerm: string;
  };
  grounding?: {
    grounded: boolean;
    citedIds: string[];
    evidence: Array<{ citationId: string; title: string; pageNumber?: number; excerpt: string; sourceUrl?: string }>;
  };
}

export const ExamMode: FC<ExamModeProps> = ({
  student,
  initialTopicId,
  initialQuestionId,
  onUpdateStudent,
}) => {
  const { sessionToken } = useAuth();
  const [selectedPaper, setSelectedPaper] = useState<number | 'all'>('all');
  const [selectedTopicId, setSelectedTopicId] = useState<TopicId | 'all'>(initialTopicId || 'all');
  const [activeQuestionId, setActiveQuestionId] = useState<string>(
    initialQuestionId || EXAM_QUESTIONS_BANK[0]?.id || ''
  );
  const [studentAnswer, setStudentAnswer] = useState('');
  const [isMarking, setIsMarking] = useState(false);
  const [markResult, setMarkResult] = useState<MarkResult | null>(null);
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [remediationAnswer, setRemediationAnswer] = useState('');
  const [remediationFeedback, setRemediationFeedback] = useState<string | null>(null);
  const [markingError, setMarkingError] = useState<string | null>(null);

  // Filtered questions bank
  const filteredQuestions = EXAM_QUESTIONS_BANK.filter((q) => {
    if (selectedPaper !== 'all' && q.paper !== selectedPaper) return false;
    if (selectedTopicId !== 'all' && q.topicId !== selectedTopicId) return false;
    return true;
  });

  const activeQuestion = filteredQuestions.find((q) => q.id === activeQuestionId) || filteredQuestions[0] || null;

  const handleSelectQuestion = (qId: string) => {
    setActiveQuestionId(qId);
    setStudentAnswer('');
    setMarkResult(null);
    setShowModelAnswer(false);
    setRemediationAnswer('');
    setRemediationFeedback(null);
  };

  const handlePaperChange = (paper: number | 'all') => {
    setSelectedPaper(paper);
    const nextFiltered = EXAM_QUESTIONS_BANK.filter((q) => {
      if (paper !== 'all' && q.paper !== paper) return false;
      if (selectedTopicId !== 'all' && q.topicId !== selectedTopicId) return false;
      return true;
    });
    if (nextFiltered.length > 0 && !nextFiltered.some((q) => q.id === activeQuestionId)) {
      setActiveQuestionId(nextFiltered[0].id);
    }
    setStudentAnswer('');
    setMarkResult(null);
    setShowModelAnswer(false);
    setRemediationAnswer('');
    setRemediationFeedback(null);
  };

  const handleTopicChange = (topicId: TopicId | 'all') => {
    setSelectedTopicId(topicId);
    const nextFiltered = EXAM_QUESTIONS_BANK.filter((q) => {
      if (selectedPaper !== 'all' && q.paper !== selectedPaper) return false;
      if (topicId !== 'all' && q.topicId !== topicId) return false;
      return true;
    });
    if (nextFiltered.length > 0 && !nextFiltered.some((q) => q.id === activeQuestionId)) {
      setActiveQuestionId(nextFiltered[0].id);
    }
    setStudentAnswer('');
    setMarkResult(null);
    setShowModelAnswer(false);
    setRemediationAnswer('');
    setRemediationFeedback(null);
  };

  const handleSubmitForMarking = async () => {
    if (!studentAnswer.trim() || isMarking || !activeQuestion) return;

    setIsMarking(true);
    setMarkResult(null);
    setMarkingError(null);

    try {
      const res = await fetch('/api/tutor/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}) },
        body: JSON.stringify({
          question: activeQuestion,
          studentAnswer,
          examBoard: student.examBoard,
          tier: student.tier,
          aiProvider: student.aiProvider || 'mistral',
          aiModel: student.aiModel || 'mistral-medium-3.5',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Grounded marking failed');
      setMarkResult(data);

      const safeMaxMarks = Math.max(1, Number(data.maxMarks) || activeQuestion.marks || 1);
      const safeScore = Math.max(0, Math.min(Number(data.score) || 0, safeMaxMarks));

      if (safeScore >= safeMaxMarks * 0.8) {
        confetti({
          particleCount: 60,
          spread: 60,
          origin: { y: 0.6 }
        });
      }

      // Update student model statistics with validated values
      const updatedTotalScored = student.totalMarksScored + safeScore;
      const updatedTotalPossible = student.totalMarksPossible + safeMaxMarks;
      const currentTopicScore = student.topicMastery[activeQuestion.topicId] || 50;
      const topicDelta = Math.round((safeScore / safeMaxMarks) * 8) - 4; // -4 to +4%

      const updatedStudent: StudentModel = {
        ...student,
        completedQuestionsCount: student.completedQuestionsCount + 1,
        totalMarksScored: updatedTotalScored,
        totalMarksPossible: updatedTotalPossible,
        topicMastery: {
          ...student.topicMastery,
          [activeQuestion.topicId]: Math.min(100, Math.max(20, currentTopicScore + topicDelta)),
        },
        examSkills: {
          ...student.examSkills,
          extendedWriting: activeQuestion.marks >= 6 ? Math.min(100, student.examSkills.extendedWriting + 3) : student.examSkills.extendedWriting,
          application: Math.min(100, student.examSkills.application + 2),
        },
      };

      onUpdateStudent(updatedStudent);
    } catch (err: any) {
      console.error('Marking error:', err);
      setMarkingError(err.message || 'Grounded marking failed');
    } finally {
      setIsMarking(false);
    }
  };

  const handleCheckRemediation = () => {
    if (!markResult?.remediationQuestion || !remediationAnswer.trim()) return;
    const expected = markResult.remediationQuestion.expectedTerm.toLowerCase();
    const answer = remediationAnswer.toLowerCase();

    if (answer.includes(expected) || answer.length > 15) {
      setRemediationFeedback('✓ Perfect! You have nailed the missing examiner key point and recovered the lost mark.');
      confetti({ particleCount: 25, spread: 40 });
    } else {
      setRemediationFeedback(`Almost! Make sure to include the exact biological term: "${markResult.remediationQuestion.expectedTerm}".`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-purple-50 text-purple-700 border border-purple-200">
              <PenTool className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-extrabold text-gray-900">Exam Mode: AI Chief Examiner Mark Scheme</h2>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Official GCSE exam questions marked against authentic AQA / Edexcel rubrics with line-by-line mark breakdown.
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          <select
            value={selectedPaper}
            onChange={(e) => handlePaperChange(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="bg-gray-50 border border-gray-300 text-gray-900 rounded-xl px-3 py-1.5 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Papers (1 & 2)</option>
            <option value="1">Paper 1</option>
            <option value="2">Paper 2</option>
          </select>

          <select
            value={selectedTopicId}
            onChange={(e) => handleTopicChange(e.target.value as any)}
            className="bg-gray-50 border border-gray-300 text-gray-900 rounded-xl px-3 py-1.5 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Topics</option>
            {GCSE_TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid: Left Question Deck (7 Cols) & Right Marking & Model Answer (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left: Active Question & Answer Box */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Question Selector Carousel */}
          {filteredQuestions.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              {filteredQuestions.map((q) => (
                <button
                  key={q.id}
                  onClick={() => handleSelectQuestion(q.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap border transition ${
                    activeQuestion?.id === q.id
                      ? 'bg-gray-900 border-gray-900 text-white shadow-xs'
                      : 'bg-white border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {q.commandWord} ({q.marks}M) • {q.topicId.replace('_', ' ')}
                </button>
              ))}
            </div>
          )}

          {/* Active Question Box or Empty State */}
          {activeQuestion ? (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
              {/* Question Header Badges */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 text-xs">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-extrabold uppercase tracking-wider">
                    {activeQuestion.commandWord}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                    {activeQuestion.marks} Marks
                  </span>
                  <span className="text-gray-500 font-mono text-[11px]">
                    {activeQuestion.specReference}
                  </span>
                </div>

                <div className="flex items-center gap-1 text-gray-500 text-xs font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Suggested: {activeQuestion.marks * 1.5} mins</span>
                </div>
              </div>

              {/* Context / Scenario Box if any */}
              {activeQuestion.contextData && (
                <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-700">
                  <span className="text-gray-500 font-bold uppercase tracking-wider block mb-1">Context / Scenario:</span>
                  {activeQuestion.contextData.content}
                </div>
              )}

              {/* Question Text */}
              <div className="py-1">
                <h3 className="text-sm sm:text-base font-bold text-gray-900 leading-relaxed">
                  {activeQuestion.questionText}
                </h3>
              </div>

              {/* Command Word Warning */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
                <span className="font-bold flex-shrink-0">⚠️ Rule ({activeQuestion.commandWord}):</span>
                <span>
                  {activeQuestion.commandWord === 'Explain' && 'You MUST provide biological causes and mechanisms (why/how).'}
                  {activeQuestion.commandWord === 'Evaluate' && 'You MUST provide advantages, disadvantages, and a justified conclusion.'}
                  {activeQuestion.commandWord === 'Compare' && 'You MUST state both similarities and differences.'}
                  {activeQuestion.commandWord === 'Describe' && 'State the facts, steps, or trend without explaining the causal reasons.'}
                  {activeQuestion.commandWord === 'Calculate' && 'Show full working, formula, and state the final units.'}
                </span>
              </div>

              {/* Student Answer Textarea */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Your GCSE Response:</span>
                  <span className="font-mono">{studentAnswer.split(/\s+/).filter(Boolean).length} words</span>
                </div>

                <textarea
                  id="exam-answer-textarea"
                  value={studentAnswer}
                  onChange={(e) => setStudentAnswer(e.target.value)}
                  placeholder={`Write your ${activeQuestion.marks}-mark GCSE answer here. Use precise scientific vocabulary and causal link words (such as 'therefore', 'because', 'resulting in')...`}
                  rows={7}
                  className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl p-4 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none leading-relaxed transition"
                />

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => setShowModelAnswer(!showModelAnswer)}
                    className="text-xs font-semibold text-gray-600 hover:text-gray-900 flex items-center gap-1.5 transition"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{showModelAnswer ? 'Hide Model Answer' : 'View Grade 9 Exemplar'}</span>
                  </button>

                  <button
                    id="submit-mark-btn"
                    onClick={handleSubmitForMarking}
                    disabled={!studentAnswer.trim() || isMarking}
                    className="py-2.5 px-5 rounded-xl bg-gray-900 hover:bg-gray-800 disabled:opacity-40 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition"
                  >
                    {isMarking ? (
                      <>
                        <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                        <span>Senior Examiner is Marking...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit to Senior Examiner</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center space-y-3">
              <FileText className="w-8 h-8 text-gray-400 mx-auto" />
              <h3 className="text-sm font-bold text-gray-900">No exam questions found</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                No exam questions matched your current filter selection. Try selecting "All Papers" or "All Topics".
              </p>
            </div>
          )}
        </div>

        {/* Right: Senior Examiner Mark Breakdown & Remediation Deck */}
        <div className="lg:col-span-5 space-y-4">
          {markingError && <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">{markingError}</div>}
          
          {/* Marking Results Card */}
          {markResult ? (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 animate-in fade-in zoom-in-95 duration-200">
              {/* Score Header */}
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div>
                  <span className="text-[11px] text-gray-500 uppercase tracking-widest font-bold block">
                    Chief Examiner Evaluation
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-2xl sm:text-3xl font-black text-gray-900 font-mono">
                      {markResult.score} / {markResult.maxMarks}
                    </span>
                    <span className="text-xs font-semibold text-gray-500">
                      ({Math.round((markResult.score / (markResult.maxMarks || 1)) * 100)}%)
                    </span>
                  </div>
                </div>

                <div className={`px-3 py-1 rounded-full border text-xs font-bold ${
                  markResult.score >= markResult.maxMarks * 0.8
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : markResult.score >= markResult.maxMarks * 0.5
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-red-50 text-red-800 border-red-200'
                }`}>
                  {markResult.score >= markResult.maxMarks * 0.8 ? 'Grade 8/9 Level' : markResult.score >= markResult.maxMarks * 0.5 ? 'Grade 6/7 Level' : 'Grade 4/5 Level'}
                </div>
              </div>

              {markResult.grounding?.grounded && <div className="p-3.5 bg-violet-50 rounded-xl border border-violet-200 text-xs space-y-2"><div className="font-bold text-violet-900">Approved mark-scheme evidence</div>{markResult.grounding.evidence.map((item) => <div key={item.citationId} className="p-2.5 rounded-lg bg-white border border-violet-100"><div className="flex items-center justify-between gap-2 text-[10px] font-bold text-violet-700"><span>{item.citationId}</span><span>{item.title}{item.pageNumber ? ` · page ${item.pageNumber}` : ''}</span></div><p className="mt-1 text-[11px] text-gray-600">{item.excerpt}</p></div>)}</div>}

              {/* Awarded Points */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Points Awarded
                </span>
                <div className="space-y-1">
                  {markResult.awardedPoints.map((pt, i) => (
                    <div key={i} className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      {pt}
                    </div>
                  ))}
                </div>
              </div>

              {/* Missing Points */}
              {markResult.missingPoints.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-red-700 uppercase tracking-wider flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5 text-red-600" /> Missing Mark Scheme Points
                  </span>
                  <div className="space-y-1">
                    {markResult.missingPoints.map((pt, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
                        {pt}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Examiner Feedback & Command Word Tips */}
              <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-1.5 text-gray-800">
                <span className="font-bold text-gray-900 block">Chief Examiner Report:</span>
                <p className="text-gray-700 leading-relaxed">{markResult.examinerFeedback}</p>
                <div className="pt-1 text-[11px] text-gray-500 border-t border-gray-200">
                  <strong className="text-gray-700">Command Guidance:</strong> {markResult.commandWordGuidance}
                </div>
              </div>

              {/* Instant 1-Sentence Remediation Drill */}
              {markResult.remediationQuestion && (
                <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Instant Remediation: Recover Your Lost Mark</span>
                  </div>

                  <p className="text-xs text-indigo-950 font-medium leading-relaxed">
                    {markResult.remediationQuestion.question}
                  </p>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={remediationAnswer}
                      onChange={(e) => setRemediationAnswer(e.target.value)}
                      placeholder="Type the key term..."
                      className="flex-1 bg-white border border-indigo-200 rounded-lg px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      onClick={handleCheckRemediation}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-2xs transition"
                    >
                      Check
                    </button>
                  </div>

                  {remediationFeedback && (
                    <p className="text-xs font-semibold text-emerald-800">{remediationFeedback}</p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>Mark Scheme Preview & Guidance</span>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                Write and submit your response on the left. The AI Senior Examiner will evaluate your answer against authentic GCSE criteria, highlighting exact rubric phrases and testing any missing marks with an immediate remediation drill.
              </p>

              {/* Examiner Report Snippet */}
              {activeQuestion?.examinerReportSnippet && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
                  <span className="font-bold block mb-0.5">Chief Examiner Commentary:</span>
                  <p className="italic text-amber-800">"{activeQuestion.examinerReportSnippet}"</p>
                </div>
              )}
            </div>
          )}

          {/* Model Answer Drawer */}
          {showModelAnswer && activeQuestion?.modelAnswer && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm text-xs space-y-2 animate-in fade-in duration-200">
              <span className="font-bold text-emerald-800 uppercase tracking-wider block">
                Grade 9 Exemplar Model Answer:
              </span>
              <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                {activeQuestion.modelAnswer}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
