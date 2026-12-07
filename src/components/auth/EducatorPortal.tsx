import { FC, useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EducatorAssignment, LessonNote } from '../../types/userManagement';
import { GraduationCap, BookOpen, Edit3, ShieldAlert, CheckCircle2, Award, FileText } from 'lucide-react';
import confetti from 'canvas-confetti';

interface EducatorPortalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EducatorPortal: FC<EducatorPortalProps> = ({ isOpen, onClose }) => {
  const { user, sessionToken } = useAuth();
  const [assignments, setAssignments] = useState<EducatorAssignment[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<EducatorAssignment | null>(null);
  const [notes, setNotes] = useState<LessonNote[]>([]);
  
  // New note state
  const [topicId, setTopicId] = useState('cell_biology');
  const [summaryText, setSummaryText] = useState('');
  const [misconceptions, setMisconceptions] = useState('');
  const [homework, setHomework] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchEducatorData = async () => {
    if (!sessionToken) return;
    try {
      const res = await fetch('/api/v1/educators/pupils', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAssignments(data.assignments || []);
        if (data.assignments && data.assignments.length > 0) {
          setSelectedAssignment(data.assignments[0]);
          const targetId = data.assignments[0].learnerProfileId || data.assignments[0].memberProfileId;
          fetchNotesForLearner(targetId);
        }
      }
    } catch (err) {
      console.error('Failed to fetch educator assignments:', err);
    }
  };

  const fetchNotesForLearner = async (learnerProfileId: string) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/v1/learner-profiles/${learnerProfileId}/lesson-notes`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || []);
      }
    } catch (err) {
      console.error('Failed to fetch lesson notes:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchEducatorData();
    }
  }, [isOpen, sessionToken]);

  if (!isOpen || !user) return null;

  const handleSaveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment || !summaryText.trim() || !sessionToken) return;

    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const res = await fetch('/api/v1/educators/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          assignmentId: selectedAssignment.id,
          topicId,
          summaryText: summaryText.trim(),
          identifiedMisconceptions: misconceptions
            .split(',')
            .map((m) => m.trim())
            .filter(Boolean),
          recommendedHomework: homework.trim() || undefined,
        }),
      });

      if (res.ok) {
        setSummaryText('');
        setMisconceptions('');
        setHomework('');
        setSaveSuccess(true);
        const targetId = selectedAssignment.learnerProfileId || selectedAssignment.memberProfileId;
        await fetchNotesForLearner(targetId);
        confetti({ particleCount: 30, spread: 40 });
      }
    } catch (err) {
      console.error('Error saving note:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl space-y-6 text-gray-900 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-purple-50 text-purple-700 border border-purple-200">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">Educator & Tutor Portal</h2>
              <p className="text-xs text-gray-500">
                Log lesson notes, track student misconceptions, and review assigned GCSE Biology learners.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Least Privilege Privacy Notice */}
        <div className="p-3.5 bg-purple-50/70 border border-purple-200 rounded-2xl flex items-start gap-2.5 text-purple-950 text-xs">
          <ShieldAlert className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed text-[11px]">
            <span className="font-bold">Strict Educational Scope (UK GDPR Principle 5)</span>: As an educator, you have access strictly to the academic progress and pedagogical notes of assigned pupils. Parent billing and authentication secrets are restricted.
          </p>
        </div>

        {/* Assigned Pupils List */}
        <div className="space-y-3">
          <h3 className="font-extrabold text-sm text-gray-900">
            Assigned Learners ({assignments.length})
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {assignments.map((assignment) => {
              const targetProfileId = assignment.learnerProfileId || assignment.memberProfileId;
              return (
                <div
                  key={assignment.id}
                  onClick={() => {
                    setSelectedAssignment(assignment);
                    fetchNotesForLearner(targetProfileId);
                  }}
                  className={`p-4 rounded-2xl border cursor-pointer transition space-y-1.5 ${
                    selectedAssignment?.id === assignment.id
                      ? 'bg-purple-50/70 border-purple-400 ring-2 ring-purple-400/20'
                      : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm text-gray-900">{assignment.pupilName}</span>
                    <span className="text-[10px] px-2 py-0.5 bg-purple-200/70 text-purple-900 font-bold rounded-md">
                      Active Assignment
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">{assignment.subjectScope}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Add Lesson Note Form */}
        {selectedAssignment && (
          <form onSubmit={handleSaveNote} className="p-5 rounded-2xl bg-gray-50 border border-gray-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-xs text-gray-900">
                <Edit3 className="w-4 h-4 text-purple-600" />
                <span>Log Lesson Note for {selectedAssignment.pupilName}</span>
              </div>
              {saveSuccess && (
                <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Note saved!</span>
                </span>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-bold text-gray-700 block mb-1">Topic Focus:</label>
                <select
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-semibold text-gray-900 focus:outline-none focus:border-purple-500"
                >
                  <option value="cell_biology">1. Cell Biology (Osmosis, Microscopy, Transport)</option>
                  <option value="organisation">2. Organisation (Digestive, Cardiovascular)</option>
                  <option value="infection_response">3. Infection & Response (Antibiotics, Immunity)</option>
                  <option value="bioenergetics">4. Bioenergetics (Photosynthesis, Respiration)</option>
                  <option value="homeostasis_response">5. Homeostasis & Response (Hormones, Nervous)</option>
                  <option value="inheritance_evolution">6. Inheritance, Variation & Evolution</option>
                  <option value="ecology">7. Ecology & Feeding Relationships</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-700 block mb-1">Lesson Diagnostic Summary:</label>
                <textarea
                  required
                  rows={3}
                  value={summaryText}
                  onChange={(e) => setSummaryText(e.target.value)}
                  placeholder="e.g. Diagnosed confusion between active transport and diffusion when concentration gradients are reversed."
                  className="w-full bg-white border border-gray-300 rounded-xl p-3 text-xs text-gray-900 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-700 block mb-1">Identified Misconceptions (Comma separated):</label>
                <input
                  type="text"
                  value={misconceptions}
                  onChange={(e) => setMisconceptions(e.target.value)}
                  placeholder="e.g. Water flow direction in osmosis, Magnification formula units"
                  className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-700 block mb-1">Recommended Practice / Homework:</label>
                <input
                  type="text"
                  value={homework}
                  onChange={(e) => setHomework(e.target.value)}
                  placeholder="e.g. Complete 4-mark Exam Arena calculation question on Osmosis RP2."
                  className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-purple-500"
                />
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Saving Lesson Note...' : 'Save Lesson Note'}
              </button>
            </div>
          </form>
        )}

        {/* Existing Notes Feed */}
        <div className="space-y-3">
          <h4 className="font-extrabold text-xs text-gray-900 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-purple-600" />
            <span>Pedagogical Lesson History ({notes.length})</span>
          </h4>

          <div className="space-y-2.5">
            {notes.map((note) => (
              <div key={note.id} className="p-3.5 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-purple-900">Topic: {note.topicId.replace('_', ' ').toUpperCase()}</span>
                  <span className="text-gray-400">{new Date(note.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-gray-700 leading-relaxed">{note.summaryText}</p>
                {note.identifiedMisconceptions.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {note.identifiedMisconceptions.map((m, i) => (
                      <span key={i} className="text-[10px] px-2 py-0.5 bg-amber-100 text-amber-900 rounded-md font-semibold">
                        ⚠️ {m}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
