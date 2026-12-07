import { FC, useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { EducatorAssignment, LessonNote } from '../../types/userManagement';
import { GraduationCap, BookOpen, Edit3, ShieldAlert, CheckCircle2, Award, FileText, ArrowRight, Sparkles, Layers, Flag } from 'lucide-react';
import { EducatorModulesTab } from '../modules/EducatorModulesTab';
import { ContentReportsQueueModal } from '../study/ContentReportsQueueModal';
import { EducatorClassroomTab } from '../classroom/EducatorClassroomTab';
import confetti from 'canvas-confetti';

interface EducatorDashboardViewProps {
  onNavigate: (route: string, metadata?: any) => void;
}

export const EducatorDashboardView: FC<EducatorDashboardViewProps> = ({ onNavigate }) => {
  const { user, sessionToken } = useAuth();
  const [assignments, setAssignments] = useState<EducatorAssignment[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<EducatorAssignment | null>(null);
  const [notes, setNotes] = useState<LessonNote[]>([]);
  const [activeTab, setActiveTab] = useState<'learners' | 'modules' | 'classroom'>('modules');
  const [showModerationModal, setShowModerationModal] = useState(false);
  
  // New note state
  const [topicId, setTopicId] = useState('cell_biology');
  const [summaryText, setSummaryText] = useState('');
  const [misconceptions, setMisconceptions] = useState('');
  const [homework, setHomework] = useState('');
  const [visibility, setVisibility] = useState<'shared_with_learner' | 'educator_only'>('shared_with_learner');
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
    fetchEducatorData();
  }, [sessionToken]);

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
          visibility,
        }),
      });

      if (res.ok) {
        setSummaryText('');
        setMisconceptions('');
        setHomework('');
        setSaveSuccess(true);
        const targetId = selectedAssignment.learnerProfileId || selectedAssignment.memberProfileId;
        await fetchNotesForLearner(targetId);
        confetti({ particleCount: 35, spread: 45 });
      }
    } catch (err) {
      console.error('Error saving note:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-50 text-purple-700 border border-purple-200">
              <GraduationCap className="w-5 h-5" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900">
              Educator & Tutor Console
            </h1>
          </div>
          <p className="text-xs text-gray-500">
            Signed in as <strong className="text-gray-800">{user?.firstName} {user?.lastName}</strong> ({user?.email}) &bull; Active Assigned Learners: {assignments.length}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowModerationModal(true)}
            className="px-4 py-2.5 rounded-xl bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <Flag className="w-4 h-4 text-rose-600" />
            <span>Moderation Queue</span>
          </button>

          <button
            onClick={() => onNavigate('/pupil/dashboard')}
            className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition cursor-pointer"
          >
            <span>Preview Biology Socratic Tutor</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Privacy Notice Card */}
      <div className="p-4 rounded-2xl bg-purple-50/80 border border-purple-200 text-purple-950 text-xs flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed text-[11px]">
          <strong className="font-bold">Principle of Least Privilege (UK GDPR Article 5):</strong> You have academic access strictly to the pedagogical progress and misconception history of your assigned GCSE learners. Billing and guardian authentication data are restricted.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2 text-xs font-extrabold">
        <button
          onClick={() => setActiveTab('modules')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 ${
            activeTab === 'modules' ? 'bg-purple-900 text-white' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>My Custom Modules</span>
        </button>
        <button
          onClick={() => setActiveTab('classroom')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 ${activeTab === 'classroom' ? 'bg-purple-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Live Classroom</span>
        </button>
        <button
          onClick={() => setActiveTab('learners')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 ${
            activeTab === 'learners' ? 'bg-purple-900 text-white' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Assigned Learners & Notes ({assignments.length})</span>
        </button>
      </div>

      {/* Tab 1: Modules */}
      {activeTab === 'modules' && (
        <EducatorModulesTab sessionToken={sessionToken} assignedPupils={assignments} />
      )}

      {activeTab === 'classroom' && <EducatorClassroomTab sessionToken={sessionToken} />}

      {/* Tab 2: Learners & Notes */}
      {activeTab === 'learners' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Assigned Pupils List */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-purple-600" />
              <span>Assigned Learners ({assignments.length})</span>
            </h2>

            <div className="space-y-3">
              {assignments.map((assignment) => {
                const targetProfileId = assignment.learnerProfileId || assignment.memberProfileId;
                return (
                  <div
                    key={assignment.id}
                    onClick={() => {
                      setSelectedAssignment(assignment);
                      fetchNotesForLearner(targetProfileId);
                    }}
                    className={`p-5 rounded-2xl border cursor-pointer transition space-y-2 ${
                      selectedAssignment?.id === assignment.id
                        ? 'bg-purple-50/70 border-purple-400 ring-2 ring-purple-400/20 shadow-xs'
                        : 'bg-white border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-sm text-gray-900">{assignment.pupilName}</span>
                      <span className="text-[10px] px-2 py-0.5 bg-purple-200/70 text-purple-900 font-bold rounded-md">
                        Assigned Learner
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">{assignment.subjectScope}</p>
                    <div className="text-[10px] text-gray-400">
                      Assigned by Parent ID: {assignment.assignedByUserId}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Add Lesson Note & Historical Feed */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Create Lesson Note Form */}
            {selectedAssignment ? (
              <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-purple-600" />
                    <span>Log Pedagogical Note for {selectedAssignment.pupilName}</span>
                  </h3>
                  <span className="text-xs text-gray-400 font-mono">Assignment: {selectedAssignment.id}</span>
                </div>

                {saveSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Lesson observation successfully saved and synced to student profile!</span>
                  </div>
                )}

                <form onSubmit={handleSaveNote} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Topic Module</label>
                      <select
                        value={topicId}
                        onChange={(e) => setTopicId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold bg-white"
                      >
                        <option value="cell_biology">B1: Cell Biology (Osmosis & Transport)</option>
                        <option value="infection_response">B3: Infection & Response (Monoclonal Antibodies)</option>
                        <option value="bioenergetics">B4: Bioenergetics (Photosynthesis RP)</option>
                        <option value="inheritance_variation">B6: Inheritance & Evolution</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Note Audience / Visibility</label>
                      <select
                        value={visibility}
                        onChange={(e: any) => setVisibility(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold bg-white"
                      >
                        <option value="shared_with_learner">Shared with Pupil & Parent</option>
                        <option value="educator_only">Educator-Only Private Note</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Diagnostic Observation / Pedagogical Note</label>
                    <textarea
                      required
                      rows={3}
                      value={summaryText}
                      onChange={(e) => setSummaryText(e.target.value)}
                      placeholder="e.g. Student demonstrated clear recall on animal organelles, but struggled with calculating percentage change in mass during osmosis practicals."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-purple-600 font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Misconceptions Identified (comma-separated)</label>
                      <input
                        type="text"
                        value={misconceptions}
                        onChange={(e) => setMisconceptions(e.target.value)}
                        placeholder="e.g. Osmosis water gradient, Magnification units"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Recommended Follow-up / Homework</label>
                      <input
                        type="text"
                        value={homework}
                        onChange={(e) => setHomework(e.target.value)}
                        placeholder="e.g. Complete 3 Exam Arena calculation questions"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isSaving || !summaryText.trim()}
                      className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      <FileText className="w-4 h-4" />
                      <span>{isSaving ? 'Recording Observation...' : 'Save Lesson Note'}</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="p-12 text-center bg-gray-50 border border-gray-200 rounded-3xl text-gray-400 text-xs">
                Select an assigned pupil from the list to view notes and log observations.
              </div>
            )}

            {/* Historical Lesson Notes Feed */}
            {selectedAssignment && (
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">
                  Pedagogical History for {selectedAssignment.pupilName} ({notes.length})
                </h4>

                {notes.length === 0 ? (
                  <div className="p-6 bg-white border border-gray-200 rounded-2xl text-center text-xs text-gray-400">
                    No lesson notes logged yet for this student.
                  </div>
                ) : (
                  notes.map((note) => (
                    <div key={note.id} className="p-5 rounded-2xl bg-white border border-gray-200 shadow-2xs space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-purple-700">{note.educatorName}</span>
                          <span className="text-[10px] px-2 py-0.5 bg-gray-100 rounded-md text-gray-600 font-mono">
                            {note.topicId}
                          </span>
                          {note.visibility === 'educator_only' && (
                            <span className="text-[10px] px-2 py-0.5 bg-amber-100 text-amber-800 rounded-md font-bold">
                              Educator Only
                            </span>
                          )}
                        </div>
                        <span className="text-gray-400 text-[11px]">
                          {new Date(note.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <p className="text-xs text-gray-700 leading-relaxed font-medium">
                        {note.summaryText}
                      </p>

                      {note.identifiedMisconceptions && note.identifiedMisconceptions.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {note.identifiedMisconceptions.map((m, idx) => (
                            <span key={idx} className="text-[10px] px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-md font-semibold">
                              Misconception: {m}
                            </span>
                          ))}
                        </div>
                      )}

                      {note.recommendedHomework && (
                        <div className="p-2.5 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-[11px] text-emerald-950 font-bold flex items-center gap-2">
                          <Award className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>Homework: {note.recommendedHomework}</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

          </div>
        </div>
      )}

      {/* Moderation Queue Modal */}
      <ContentReportsQueueModal
        isOpen={showModerationModal}
        onClose={() => setShowModerationModal(false)}
      />
    </div>
  );
};
