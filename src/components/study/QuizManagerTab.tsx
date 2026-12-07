import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  Eye,
  Award,
  Sparkles,
  Settings,
  XCircle,
} from 'lucide-react';
import { Quiz, QuizQuestion, QuizQuestionType } from '../../types/studyManagement';
import { QuizPlayerModal } from './QuizPlayerModal';

interface QuizManagerTabProps {
  moduleId: string;
  onOpenAIGenerator: () => void;
}

export const QuizManagerTab: React.FC<QuizManagerTabProps> = ({
  moduleId,
  onOpenAIGenerator,
}) => {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [editingQuestion, setEditingQuestion] = useState<Partial<QuizQuestion>>({
    type: 'multiple_choice',
    prompt: '',
    marks: 1,
    difficulty: 'Mixed',
    status: 'enabled',
    options: [
      { id: 'opt_1', text: '', isCorrect: true },
      { id: 'opt_2', text: '', isCorrect: false },
      { id: 'opt_3', text: '', isCorrect: false },
      { id: 'opt_4', text: '', isCorrect: false },
    ],
  });
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [previewQuiz, setPreviewQuiz] = useState<Quiz | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [showNewQuizForm, setShowNewQuizForm] = useState(false);

  // Fetch quizzes
  const fetchQuizzes = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/v1/modules/${moduleId}/quizzes`);
      if (res.ok) {
        const data = await res.json();
        setQuizzes(data.quizzes || []);
        if (data.quizzes && data.quizzes.length > 0 && !selectedQuiz) {
          setSelectedQuiz(data.quizzes[0]);
        }
      }
    } catch (err) {
      console.error('Error fetching quizzes:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQuizzes();
  }, [moduleId]);

  // Fetch questions for selected quiz
  useEffect(() => {
    if (!selectedQuiz) return;
    const fetchQuestions = async () => {
      try {
        const res = await fetch(`/api/v1/quizzes/${selectedQuiz.id}`);
        if (res.ok) {
          const data = await res.json();
          setQuestions(data.questions || []);
        }
      } catch (err) {
        console.error('Error fetching questions:', err);
      }
    };
    fetchQuestions();
  }, [selectedQuiz?.id]);

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuizTitle.trim()) return;

    try {
      const res = await fetch(`/api/v1/modules/${moduleId}/quizzes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newQuizTitle.trim(),
          config: {
            mode: 'practice',
            passingScorePercentage: 70,
          },
          status: 'enabled',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setQuizzes((prev) => [...prev, data.quiz]);
        setSelectedQuiz(data.quiz);
        setNewQuizTitle('');
        setShowNewQuizForm(false);
      }
    } catch (err) {
      console.error('Error creating quiz:', err);
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuiz || !editingQuestion.prompt) return;

    try {
      if (editingQuestion.id) {
        // Update
        const res = await fetch(`/api/v1/questions/${editingQuestion.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingQuestion),
        });
        if (res.ok) {
          const data = await res.json();
          setQuestions((prev) => prev.map((q) => (q.id === data.question.id ? data.question : q)));
          setShowQuestionModal(false);
        }
      } else {
        // Create
        const res = await fetch(`/api/v1/quizzes/${selectedQuiz.id}/questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...editingQuestion, moduleId }),
        });
        if (res.ok) {
          const data = await res.json();
          setQuestions((prev) => [...prev, data.question]);
          setShowQuestionModal(false);
        }
      }
    } catch (err) {
      console.error('Error saving question:', err);
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!confirm('Are you sure you want to delete this assessment question?')) return;
    try {
      const res = await fetch(`/api/v1/questions/${qId}`, { method: 'DELETE' });
      if (res.ok) {
        setQuestions((prev) => prev.filter((q) => q.id !== qId));
      }
    } catch (err) {
      console.error('Error deleting question:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Generation CTA */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-900/40 via-blue-900/30 to-slate-900 border border-indigo-700/40 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-600/30 rounded-2xl text-indigo-300 border border-indigo-500/40">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-white text-base">Module Quizzes & Assessments</h4>
            <p className="text-xs text-indigo-200/80">
              Configure 8 question types with practice feedback or strict exam mode timers and mark schemes.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAIGenerator}
          className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Generate Assessment with AI</span>
        </button>
      </div>

      {/* Quiz Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2 overflow-x-auto">
          {quizzes.map((q) => (
            <button
              key={q.id}
              onClick={() => setSelectedQuiz(q)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                selectedQuiz?.id === q.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span>{q.title}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-slate-900/60 text-[10px]">
                {q.questionCount || 0} Qs
              </span>
            </button>
          ))}

          <button
            onClick={() => setShowNewQuizForm(true)}
            className="px-3 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-dashed border-slate-700 text-xs font-bold flex items-center gap-1 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Quiz</span>
          </button>
        </div>

        {selectedQuiz && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPreviewQuiz(selectedQuiz)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview Quiz</span>
            </button>
          </div>
        )}
      </div>

      {/* New Quiz Form */}
      {showNewQuizForm && (
        <form onSubmit={handleCreateQuiz} className="p-4 bg-slate-800/80 rounded-2xl border border-slate-700 space-y-3">
          <h5 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Create New Quiz</h5>
          <div className="flex gap-2">
            <input
              type="text"
              value={newQuizTitle}
              onChange={(e) => setNewQuizTitle(e.target.value)}
              placeholder="e.g. End-of-Topic Mastery Assessment"
              className="flex-1 text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-900 text-white focus:outline-hidden focus:border-indigo-500"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition"
            >
              Create Quiz
            </button>
            <button
              type="button"
              onClick={() => setShowNewQuizForm(false)}
              className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 font-bold text-xs rounded-xl transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Selected Quiz Question List */}
      {selectedQuiz && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Questions ({questions.length}) • Total Marks:{' '}
                {questions.reduce((acc, q) => acc + (q.marks || 1), 0)}
              </h5>
              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[11px] text-slate-300 font-medium capitalize">
                Mode: {selectedQuiz.config.mode}
              </span>
            </div>

            <button
              onClick={() => {
                setEditingQuestion({
                  type: 'multiple_choice',
                  prompt: '',
                  marks: 1,
                  difficulty: 'Mixed',
                  status: 'enabled',
                  options: [
                    { id: 'opt_1', text: '', isCorrect: true },
                    { id: 'opt_2', text: '', isCorrect: false },
                    { id: 'opt_3', text: '', isCorrect: false },
                    { id: 'opt_4', text: '', isCorrect: false },
                  ],
                });
                setShowQuestionModal(true);
              }}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Question</span>
            </button>
          </div>

          <div className="space-y-3">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800 hover:border-slate-700 transition flex items-start justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-700 text-slate-300">
                      Q#{idx + 1}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 capitalize">
                      {q.type.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold">{q.marks || 1} Marks</span>
                  </div>
                  <p className="text-xs font-bold text-slate-100">{q.prompt}</p>
                  {q.explanation && (
                    <p className="text-[11px] text-slate-400 italic">Explanation: {q.explanation}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => {
                      setEditingQuestion(q);
                      setShowQuestionModal(true);
                    }}
                    className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-700/60 rounded-lg transition"
                    title="Edit question"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-700/60 rounded-lg transition"
                    title="Delete question"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Question Builder Modal */}
      {showQuestionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <form
            onSubmit={handleSaveQuestion}
            className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 text-slate-100 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h4 className="font-bold text-sm text-white">
                {editingQuestion.id ? 'Edit Assessment Question' : 'Add New Question'}
              </h4>
              <button
                type="button"
                onClick={() => setShowQuestionModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Question Type:</label>
                <select
                  value={editingQuestion.type || 'multiple_choice'}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      type: e.target.value as QuizQuestionType,
                    })
                  }
                  className="w-full text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-800 text-white"
                >
                  <option value="multiple_choice">Multiple Choice (Single)</option>
                  <option value="multiple_select">Multiple Select</option>
                  <option value="true_false">True / False</option>
                  <option value="fill_in_the_blank">Fill in the Blank</option>
                  <option value="short_answer">Short Written Answer</option>
                  <option value="calculation">Calculation (Formula & Tolerance)</option>
                  <option value="ordering">Ordering / Sequencing</option>
                  <option value="matching">Matching Pairs</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Marks:</label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={editingQuestion.marks || 1}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, marks: parseInt(e.target.value) || 1 })
                  }
                  className="w-full text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-800 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Question Prompt:</label>
              <textarea
                value={editingQuestion.prompt || ''}
                onChange={(e) => setEditingQuestion({ ...editingQuestion, prompt: e.target.value })}
                rows={3}
                required
                className="w-full text-xs border border-slate-700 rounded-xl p-3 bg-slate-800 text-white focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            {/* Dynamic Options for Multiple Choice */}
            {editingQuestion.type === 'multiple_choice' && (
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400">Options (Select the correct one):</label>
                {(editingQuestion.options || []).map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correct_option"
                      checked={Boolean(opt.isCorrect)}
                      onChange={() => {
                        const next = (editingQuestion.options || []).map((o, i) => ({
                          ...o,
                          isCorrect: i === idx,
                        }));
                        setEditingQuestion({ ...editingQuestion, options: next });
                      }}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) => {
                        const next = [...(editingQuestion.options || [])];
                        next[idx] = { ...next[idx], text: e.target.value };
                        setEditingQuestion({ ...editingQuestion, options: next });
                      }}
                      placeholder={`Option ${idx + 1}`}
                      className="flex-1 text-xs border border-slate-700 rounded-xl p-2 bg-slate-800 text-white"
                    />
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Examiner Explanation & Mark Scheme:</label>
              <textarea
                value={editingQuestion.explanation || ''}
                onChange={(e) => setEditingQuestion({ ...editingQuestion, explanation: e.target.value })}
                rows={2}
                className="w-full text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-800 text-white focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowQuestionModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30"
              >
                Save Question
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pupil Preview Modal */}
      {previewQuiz && (
        <QuizPlayerModal
          isOpen={Boolean(previewQuiz)}
          onClose={() => setPreviewQuiz(null)}
          quiz={previewQuiz}
        />
      )}
    </div>
  );
};
