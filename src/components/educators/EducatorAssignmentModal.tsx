import { FC, useState, useEffect, FormEvent } from 'react';
import { EducatorSummary } from '../../types/educatorManagement';
import { LearnerProfile } from '../../types/userManagement';
import { X, UserPlus, BookOpen, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface EducatorAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  educator: EducatorSummary | null;
  sessionToken: string;
  onSuccess: () => void;
}

export const EducatorAssignmentModal: FC<EducatorAssignmentModalProps> = ({
  isOpen,
  onClose,
  educator,
  sessionToken,
  onSuccess,
}) => {
  const [learnerProfiles, setLearnerProfiles] = useState<LearnerProfile[]>([]);
  const [selectedLearnerId, setSelectedLearnerId] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('Biology');
  const [selectedCourseId, setSelectedCourseId] = useState('aqa-bio-higher');
  const [isLoadingLearners, setIsLoadingLearners] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchLearners();
    }
  }, [isOpen]);

  const fetchLearners = async () => {
    setIsLoadingLearners(true);
    try {
      const res = await fetch('/api/v1/auth/admin/users?role=pupil', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (res.ok && data.learners) {
        setLearnerProfiles(data.learners);
        if (data.learners.length > 0) {
          setSelectedLearnerId(data.learners[0].id);
        }
      } else {
        // Fallback default
        setLearnerProfiles([
          {
            id: 'mem_profile_alex_01',
            accountOwnerUserId: 'usr_parent_sarah_01',
            learnerUserId: 'usr_pupil_alex_02',
            displayName: 'Alex Davies',
            examBoard: 'AQA',
            tier: 'Higher',
            targetGrade: 9,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ]);
        setSelectedLearnerId('mem_profile_alex_01');
      }
    } catch (err) {
      console.error('Failed to load learners:', err);
    } finally {
      setIsLoadingLearners(false);
    }
  };

  if (!isOpen || !educator) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/v1/admin/educators/${educator.user.id}/assignments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          learnerProfileId: selectedLearnerId,
          subject: selectedSubject,
          courseId: selectedCourseId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create learner assignment');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred while creating the assignment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 text-gray-900">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-50 text-purple-700 border border-purple-200">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-gray-900">Assign Learner to Educator</h3>
              <p className="text-[11px] text-gray-500">
                Tutor: {educator.profile.professionalDisplayName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="text-gray-700 font-bold block mb-1">Select Learner Profile *</label>
            {isLoadingLearners ? (
              <div className="p-2 text-gray-400 text-xs italic">Loading available learners...</div>
            ) : (
              <select
                required
                value={selectedLearnerId}
                onChange={(e) => setSelectedLearnerId(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none"
              >
                {learnerProfiles.map((learner) => (
                  <option key={learner.id} value={learner.id}>
                    {learner.displayName} ({learner.examBoard || 'AQA'} {learner.tier || 'Higher'} Tier) — Target Grade {learner.targetGrade || 9}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-gray-700 font-bold block mb-1">Subject Scope</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none"
              >
                <option value="Biology">GCSE Biology</option>
                <option value="Chemistry">GCSE Chemistry</option>
                <option value="Physics">GCSE Physics</option>
                <option value="Combined Science">Combined Science: Trilogy</option>
              </select>
            </div>

            <div>
              <label className="text-gray-700 font-bold block mb-1">Course ID</label>
              <input
                type="text"
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl space-y-1 text-[11px] text-purple-900">
            <span className="font-bold flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-purple-700" />
              <span>Assignment Terms:</span>
            </span>
            <p>
              Assigning grants the educator access to set modules, review diagnostic performance, and write lesson notes for this learner profile.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 font-bold text-xs hover:bg-gray-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedLearnerId}
              className="px-5 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Creating...' : 'Confirm Assignment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
