import { FC, useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LearnerProfile, EducatorAssignment } from '../../types/userManagement';
import { Users, Plus, ShieldCheck, HeartHandshake, BookOpen, Award, ArrowRight, UserPlus, CheckCircle2, ChevronRight, GraduationCap } from 'lucide-react';
import confetti from 'canvas-confetti';

interface ParentDashboardViewProps {
  onNavigate: (route: string, metadata?: any) => void;
}

export const ParentDashboardView: FC<ParentDashboardViewProps> = ({ onNavigate }) => {
  const { user, sessionToken, activeProfile, setActiveProfile } = useAuth();
  const [profiles, setProfiles] = useState<LearnerProfile[]>([]);
  const [newLearnerName, setNewLearnerName] = useState('');
  const [newExamBoard, setNewExamBoard] = useState<'AQA' | 'Edexcel' | 'OCR'>('AQA');
  const [newTargetGrade, setNewTargetGrade] = useState<number>(8);
  const [isCreating, setIsCreating] = useState(false);
  const [approvalTokenInput, setApprovalTokenInput] = useState('');
  const [approvalStatusMessage, setApprovalStatusMessage] = useState<string | null>(null);

  const fetchFamilyProfiles = async () => {
    if (!sessionToken) return;
    try {
      const res = await fetch('/api/v1/learner-profiles', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProfiles(data.profiles || []);
      }
    } catch (err) {
      console.error('Failed to fetch family learner profiles:', err);
    }
  };

  useEffect(() => {
    fetchFamilyProfiles();
  }, [sessionToken]);

  const handleCreateProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!newLearnerName.trim() || !sessionToken) return;

    setIsCreating(true);
    try {
      const res = await fetch('/api/v1/learner-profiles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          displayName: newLearnerName.trim(),
          examBoard: newExamBoard,
          targetGrade: newTargetGrade,
        }),
      });

      if (res.ok) {
        setNewLearnerName('');
        await fetchFamilyProfiles();
        confetti({ particleCount: 35, spread: 45 });
      }
    } catch (err) {
      console.error('Error creating learner profile:', err);
    } finally {
      setIsCreating(false);
    }
  };

  const handleApproveConsent = async (token: string) => {
    try {
      const res = await fetch('/api/v1/guardian/consent/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consentToken: token.trim(),
          parentName: user ? `${user.firstName} ${user.lastName}` : 'Sarah Davies',
          relationshipType: 'mother',
          allowEducators: true,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setApprovalStatusMessage(data.message);
        setApprovalTokenInput('');
        await fetchFamilyProfiles();
        confetti({ particleCount: 45, spread: 50 });
      } else {
        setApprovalStatusMessage(`Error: ${data.error}`);
      }
    } catch (err: any) {
      setApprovalStatusMessage(`Network error: ${err.message}`);
    }
  };

  const handleSelectLearnerAndLaunch = (profile: LearnerProfile) => {
    setActiveProfile(profile);
    onNavigate('/pupil/dashboard');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Users className="w-5 h-5" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900">
              Parent & Guardian Family Hub
            </h1>
          </div>
          <p className="text-xs text-gray-500">
            Signed in as <strong className="text-gray-800">{user?.firstName} {user?.lastName}</strong> ({user?.email}) &bull; Family ID: {user?.id}
          </p>
        </div>

        <button
          onClick={() => onNavigate('/pupil/dashboard')}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition cursor-pointer"
        >
          <span>Launch Pupil Learning Suite</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Verifiable Parental Consent Manager Card */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-950 font-black text-sm">
            <HeartHandshake className="w-5 h-5 text-amber-600" />
            <span>Verifiable Parental Consent (VPC) Manager</span>
          </div>
          <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-200/60 text-amber-900 font-bold">
            Learner access controls demonstration
          </span>
        </div>
        <p className="text-xs text-amber-900 leading-relaxed max-w-2xl">
          If your child created an account under 13, approve their consent below to unlock their Socratic AI learning access.
        </p>

        {approvalStatusMessage && (
          <div className="p-3 bg-white/90 border border-amber-300 rounded-xl text-xs font-bold text-amber-950 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{approvalStatusMessage}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center gap-2 max-w-xl">
          <input
            type="text"
            value={approvalTokenInput}
            onChange={(e) => setApprovalTokenInput(e.target.value)}
            placeholder="Paste child verification token (e.g. vpc_demo_token_leo_2026)"
            className="w-full bg-white border border-amber-300 focus:border-amber-500 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none"
          />
          <button
            onClick={() => handleApproveConsent(approvalTokenInput || 'vpc_demo_token_leo_2026')}
            className="w-full sm:w-auto px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-xs whitespace-nowrap cursor-pointer"
          >
            Approve Consent
          </button>
        </div>
      </div>

      {/* Multi-Learner Profile Cards (Select a child profile) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            <span>Learner Profiles in Your Family ({profiles.length})</span>
          </h2>
          <span className="text-xs text-gray-400 font-medium">Click any profile to select or launch</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className={`p-6 rounded-3xl border transition shadow-sm space-y-4 ${
                activeProfile?.id === profile.id
                  ? 'bg-emerald-50/50 border-emerald-400 ring-2 ring-emerald-400/20'
                  : 'bg-white border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white font-black text-base flex items-center justify-center">
                    {profile.displayName.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-gray-900">{profile.displayName}</h3>
                    <p className="text-xs text-gray-500">{profile.examBoard} GCSE Biology &bull; {profile.tier}</p>
                  </div>
                </div>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">
                  Target: Grade {profile.targetGrade}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-gray-100">
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Estimated Grade</span>
                  <span className="font-black text-emerald-700 text-sm">
                    {profile.currentGradeEstimate.toFixed(1)} / 9.0
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">AI Engine</span>
                  <span className="font-bold text-gray-800 text-xs">
                    {profile.aiProvider === 'mistral' ? '🌪️ Mistral' : '✨ Gemini'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                <button
                  onClick={() => handleSelectLearnerAndLaunch(profile)}
                  className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span>Launch {profile.displayName}'s Session</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add New Child Learner Profile Form */}
      <form onSubmit={handleCreateProfile} className="p-6 sm:p-8 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-gray-900 font-black text-sm">
          <UserPlus className="w-5 h-5 text-indigo-600" />
          <span>Add a New Child / Learner Profile</span>
        </div>
        <p className="text-xs text-gray-500">
          Create an independent GCSE learning persona for your child with custom target grade and exam board.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">Child's First Name:</label>
            <input
              type="text"
              required
              value={newLearnerName}
              onChange={(e) => setNewLearnerName(e.target.value)}
              placeholder="e.g. Leo"
              className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-indigo-500 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">Exam Board:</label>
            <select
              value={newExamBoard}
              onChange={(e) => setNewExamBoard(e.target.value as any)}
              className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-indigo-500 rounded-xl px-3.5 py-2 text-xs font-semibold text-gray-900 focus:outline-none"
            >
              <option value="AQA">AQA</option>
              <option value="Edexcel">Edexcel</option>
              <option value="OCR">OCR</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-700 block mb-1">Target Grade:</label>
            <select
              value={newTargetGrade}
              onChange={(e) => setNewTargetGrade(Number(e.target.value))}
              className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-indigo-500 rounded-xl px-3.5 py-2 text-xs font-semibold text-gray-900 focus:outline-none"
            >
              {[9, 8, 7, 6, 5, 4].map((g) => (
                <option key={g} value={g}>Grade {g}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={isCreating}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>{isCreating ? 'Creating Profile...' : 'Add Learner Profile'}</span>
        </button>
      </form>
    </div>
  );
};
