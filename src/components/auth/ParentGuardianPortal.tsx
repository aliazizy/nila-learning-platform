import { FC, useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LearnerProfile, GuardianConsent } from '../../types/userManagement';
import { Users, Plus, ShieldCheck, HeartHandshake, BookOpen, AlertCircle, Award, CheckCircle2, UserPlus, FileText } from 'lucide-react';
import confetti from 'canvas-confetti';

interface ParentGuardianPortalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ParentGuardianPortal: FC<ParentGuardianPortalProps> = ({ isOpen, onClose }) => {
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
    if (isOpen) {
      fetchFamilyProfiles();
    }
  }, [isOpen, sessionToken]);

  if (!isOpen || !user) return null;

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
        confetti({ particleCount: 30, spread: 40 });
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
          parentName: `${user.firstName} ${user.lastName}`,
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl space-y-6 text-gray-900 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">Parent & Guardian Family Hub</h2>
              <p className="text-xs text-gray-500">
                Manage learner profiles, verifiable consent, and assigned educators for your children.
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

        {/* Verifiable Parental Consent Quick Approval Card */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
              <HeartHandshake className="w-5 h-5 text-amber-600" />
              <span>Verifiable Parental Consent (VPC) Manager</span>
            </div>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-200/60 text-amber-900 font-bold">
              UK Children's Code
            </span>
          </div>
          <p className="text-xs text-amber-900 leading-relaxed">
            If your child registered with age under 13, paste their verification approval token below to grant lawful consent and unlock their AI tutoring access.
          </p>

          {approvalStatusMessage && (
            <div className="p-3 bg-white/90 border border-amber-300 rounded-xl text-xs font-bold text-amber-950 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{approvalStatusMessage}</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={approvalTokenInput}
              onChange={(e) => setApprovalTokenInput(e.target.value)}
              placeholder="Paste Consent Approval Token (e.g. vpc_demo_token_leo_2026)"
              className="flex-1 bg-white border border-amber-300 focus:border-amber-500 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none"
            />
            <button
              onClick={() => handleApproveConsent(approvalTokenInput || 'vpc_demo_token_leo_2026')}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              Approve Consent
            </button>
          </div>
        </div>

        {/* Existing Learner Profiles List */}
        <div className="space-y-3">
          <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span>Learner Profiles in Your Family ({profiles.length})</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {profiles.map((profile) => (
              <div
                key={profile.id}
                className={`p-4 rounded-2xl border transition space-y-3 ${
                  activeProfile?.id === profile.id
                    ? 'bg-emerald-50/50 border-emerald-300 ring-2 ring-emerald-400/20'
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-bold text-sm flex items-center justify-center">
                      {profile.displayName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-gray-900">{profile.displayName}</h4>
                      <p className="text-[11px] text-gray-500">{profile.examBoard} &bull; {profile.tier} Tier</p>
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold">
                    Target: Grade {profile.targetGrade}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-gray-200/60">
                  <div>
                    <span className="text-gray-500 block">AI Engine:</span>
                    <span className="font-bold text-gray-800">
                      {profile.aiProvider === 'mistral' ? '🌪️ Mistral Medium' : '✨ Gemini Flash'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Estimated Grade:</span>
                    <span className="font-bold text-emerald-700">{profile.currentGradeEstimate.toFixed(1)} / 9.0</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => setActiveProfile(profile)}
                    className="px-3 py-1 bg-white hover:bg-gray-100 border border-gray-300 rounded-lg text-xs font-bold text-gray-800 transition cursor-pointer"
                  >
                    {activeProfile?.id === profile.id ? '✓ Selected Profile' : 'Select for Session'}
                  </button>
                  <span className="text-[10px] text-gray-400 font-medium">ID: {profile.id.substring(0, 10)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add New Learner Profile Form */}
        <form onSubmit={handleCreateProfile} className="p-5 rounded-2xl bg-gray-50 border border-gray-200 space-y-4">
          <div className="flex items-center gap-2 text-gray-900 font-extrabold text-xs">
            <UserPlus className="w-4 h-4 text-indigo-600" />
            <span>Add a New Child / Learner Profile</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-bold text-gray-700 block mb-1">Child's Name:</label>
              <input
                type="text"
                required
                value={newLearnerName}
                onChange={(e) => setNewLearnerName(e.target.value)}
                placeholder="e.g. Leo"
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-gray-700 block mb-1">Exam Board:</label>
              <select
                value={newExamBoard}
                onChange={(e) => setNewExamBoard(e.target.value as any)}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-900 focus:outline-none focus:border-indigo-500"
              >
                <option value="AQA">AQA</option>
                <option value="Edexcel">Edexcel</option>
                <option value="OCR">OCR</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-gray-700 block mb-1">Target Grade:</label>
              <select
                value={newTargetGrade}
                onChange={(e) => setNewTargetGrade(Number(e.target.value))}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-900 focus:outline-none focus:border-indigo-500"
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
            className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isCreating ? 'Creating Profile...' : 'Add Learner Profile'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
