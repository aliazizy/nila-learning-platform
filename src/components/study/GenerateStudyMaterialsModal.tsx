import React, { useState } from 'react';
import {
  Sparkles,
  X,
  CheckCircle,
  AlertTriangle,
  Layers,
  Award,
  BookOpen,
} from 'lucide-react';
import { FlashcardDifficulty, GeneratedContentJob } from '../../types/studyManagement';
import { useAuth } from '../../context/AuthContext';

interface GenerateStudyMaterialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  moduleId: string;
  onGeneratedSuccess?: () => void;
}

export const GenerateStudyMaterialsModal: React.FC<GenerateStudyMaterialsModalProps> = ({
  isOpen,
  onClose,
  moduleId,
  onGeneratedSuccess,
}) => {
  const { sessionToken } = useAuth();
  const [generateType, setGenerateType] = useState<'flashcards' | 'quiz' | 'both'>('both');
  const [itemCount, setItemCount] = useState(6);
  const [difficulty, setDifficulty] = useState<FlashcardDifficulty>('Higher');
  const [includeCalculations, setIncludeCalculations] = useState(true);
  const [includeMisconceptions, setIncludeMisconceptions] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedJob, setGeneratedJob] = useState<GeneratedContentJob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [moderationNotes, setModerationNotes] = useState('');

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    setError(null);
    setGeneratedJob(null);

    try {
      const res = await fetch('/api/v1/study-materials/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}) },
        body: JSON.stringify({
          moduleId,
          generateType,
          itemCount,
          difficulty,
          includeCalculations,
          includeMisconceptions,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to generate materials');
      }

      const data = await res.json();
      setGeneratedJob(data.job);
      if (onGeneratedSuccess) onGeneratedSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const moderate = async (decision: 'approved' | 'changes_requested' | 'rejected') => {
    if (!generatedJob) return;
    setIsGenerating(true); setError(null);
    try {
      const response = await fetch(`/api/v1/study-materials/generation-jobs/${generatedJob.id}/moderate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}) },
        body: JSON.stringify({ decision, notes: moderationNotes }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Moderation decision failed');
      setGeneratedJob(data.job);
      if (decision === 'approved' && onGeneratedSuccess) onGeneratedSuccess();
    } catch (err: any) { setError(err.message); } finally { setIsGenerating(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-6 text-slate-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5 text-violet-400">
            <Sparkles className="w-5 h-5" />
            <h3 className="font-bold text-white text-base">Generate Study Materials from Module</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-950/40 border border-rose-700/50 rounded-xl flex items-center gap-2 text-xs text-rose-300">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {generatedJob ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-3xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-white">Study Materials Generated as Drafts!</h4>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Created {generatedJob.generatedFlashcards.length} flashcards and{' '}
                {generatedJob.generatedQuestions.length} quiz questions. They are saved in{' '}
                <span className="text-amber-400 font-bold">Draft</span> status and ready for educator review.
              </p>
            </div>

            <div className="p-3 bg-slate-800 rounded-2xl border border-slate-700 text-xs text-slate-300 text-left space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-violet-300">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Safeguarding & Quality Control:</span>
              </div>
              <p className="text-[11px] text-slate-400">
                All AI-generated items require manual verification before being published to pupils.
              </p>
            </div>

            <div className="p-4 bg-slate-950/60 rounded-2xl border border-violet-500/30 text-left space-y-3">
              <div className="flex items-center justify-between gap-2"><h5 className="text-xs font-bold text-violet-300">Trusted evidence panel</h5><span className="text-[10px] text-slate-400">{generatedJob.grounding.evidenceCount} passages · {generatedJob.grounding.provider}</span></div>
              <p className="text-[11px] text-slate-400">Every draft item must cite one of these approved passages:</p>
              <div className="flex flex-wrap gap-1.5">{generatedJob.grounding.evidenceCitationIds.map((id) => <span key={id} className="px-2 py-1 rounded-lg bg-violet-500/10 border border-violet-500/30 text-[10px] font-mono text-violet-200">{id}</span>)}</div>
              <div className={`text-[11px] font-bold ${generatedJob.grounding.validated ? 'text-emerald-400' : 'text-rose-400'}`}>{generatedJob.grounding.validated ? '✓ Citation validation passed' : '✕ Citation validation failed'}</div>
              <div className="max-h-56 overflow-y-auto space-y-2 pt-1">{[...generatedJob.generatedFlashcards.map((item) => ({ id: item.id, label: item.front, references: item.sourceReferences })), ...generatedJob.generatedQuestions.map((item) => ({ id: item.id, label: item.prompt, references: item.sourceReferences || [] }))].map((item) => <div key={item.id} className="p-2.5 rounded-xl bg-slate-900 border border-slate-700"><p className="text-[11px] font-semibold text-slate-200 line-clamp-2">{item.label}</p>{item.references.filter((reference) => reference.type === 'trusted_knowledge').map((reference) => <div key={`${item.id}-${reference.citationId}`} className="mt-2 pl-2 border-l-2 border-violet-500"><div className="text-[10px] font-mono text-violet-300">{reference.citationId} · {reference.title}{reference.pageNumber ? ` · page ${reference.pageNumber}` : ''}</div><p className="text-[10px] text-slate-400 line-clamp-3">{reference.excerpt}</p></div>)}</div>)}</div>
            </div>

            {generatedJob.moderationStatus === 'awaiting_review' || generatedJob.moderationStatus === 'changes_requested' ? <div className="space-y-2 text-left"><label className="text-[11px] font-bold text-slate-300">Educator moderation notes</label><textarea value={moderationNotes} onChange={(event) => setModerationNotes(event.target.value)} placeholder="Record checks, corrections, or requested changes…" className="w-full min-h-20 p-3 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white" /><div className="grid grid-cols-3 gap-2"><button disabled={isGenerating} onClick={() => void moderate('rejected')} className="py-2 rounded-xl bg-rose-950 text-rose-300 border border-rose-800 text-xs font-bold">Reject</button><button disabled={isGenerating} onClick={() => void moderate('changes_requested')} className="py-2 rounded-xl bg-amber-950 text-amber-300 border border-amber-800 text-xs font-bold">Request changes</button><button disabled={isGenerating || !generatedJob.grounding.validated} onClick={() => void moderate('approved')} className="py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold disabled:opacity-40">Approve & publish</button></div></div> : <div className={`p-3 rounded-xl text-xs font-bold ${generatedJob.moderationStatus === 'approved' ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'}`}>Moderation status: {generatedJob.moderationStatus.replace('_', ' ')}</div>}

            <button
              onClick={onClose}
              className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-violet-600/30 transition"
            >
              Review in Module Editor
            </button>
          </div>
        ) : (
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                What would you like to generate?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'flashcards', label: 'Flashcards', icon: Layers },
                  { id: 'quiz', label: 'Quiz Questions', icon: Award },
                  { id: 'both', label: 'Both', icon: Sparkles },
                ].map((type) => {
                  const Icon = type.icon;
                  const isSel = generateType === type.id;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setGenerateType(type.id as any)}
                      className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                        isSel
                          ? 'bg-violet-600 text-white border-violet-500 shadow-md'
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{type.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Item Count:
                </label>
                <select
                  value={itemCount}
                  onChange={(e) => setItemCount(parseInt(e.target.value))}
                  className="w-full text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-800 text-white"
                >
                  <option value={4}>4 Items (Quick Drill)</option>
                  <option value={6}>6 Items (Standard Deck)</option>
                  <option value={10}>10 Items (Comprehensive)</option>
                  <option value={15}>15 Items (Full Topic Mastery)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Difficulty Tier:
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as FlashcardDifficulty)}
                  className="w-full text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-800 text-white"
                >
                  <option value="Foundation">Foundation Tier</option>
                  <option value="Higher">Higher Tier</option>
                  <option value="Mixed">Mixed Tiers</option>
                </select>
              </div>
            </div>

            <div className="p-4 bg-slate-800/60 rounded-2xl border border-slate-800 space-y-3">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                GCSE Curriculum Constraints:
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCalculations}
                  onChange={(e) => setIncludeCalculations(e.target.checked)}
                  className="rounded-sm border-slate-700 text-violet-600 focus:ring-violet-500"
                />
                <span>Include formula calculations (with standard numerical units & tolerance)</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeMisconceptions}
                  onChange={(e) => setIncludeMisconceptions(e.target.checked)}
                  className="rounded-sm border-slate-700 text-violet-600 focus:ring-violet-500"
                />
                <span>Address common examiner traps & student misconceptions</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isGenerating}
                className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-violet-600/30 flex items-center gap-2 transition disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isGenerating ? 'Generating Drafts...' : 'Start AI Generation'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
