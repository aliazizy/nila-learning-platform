import { FC, useState, useEffect } from 'react';
import { EducatorSummary, EducatorAuditEvent } from '../../types/educatorManagement';
import { LearningModule, ModuleAccessLink } from '../../types/moduleManagement';
import { EducatorAssignment } from '../../types/userManagement';
import {
  X,
  UserCheck,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  Users,
  Clock,
  Ban,
  CheckCircle2,
  AlertTriangle,
  History,
  ArrowRightLeft,
  Mail,
  Phone,
  Calendar,
  Sparkles,
  Link2,
} from 'lucide-react';

interface EducatorDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  educatorId: string | null;
  sessionToken: string;
  onRefreshList: () => void;
  onOpenAssignModal: (educator: EducatorSummary) => void;
  onOpenTransferModal: (mod: LearningModule, educator: EducatorSummary) => void;
}

export const EducatorDetailDrawer: FC<EducatorDetailDrawerProps> = ({
  isOpen,
  onClose,
  educatorId,
  sessionToken,
  onRefreshList,
  onOpenAssignModal,
  onOpenTransferModal,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'assignments' | 'modules' | 'links' | 'audit'>('profile');
  const [educatorData, setEducatorData] = useState<{
    user: any;
    profile: any;
    invitation?: any;
    assignments: EducatorAssignment[];
    ownedModules: LearningModule[];
    accessLinks: ModuleAccessLink[];
    auditEvents: EducatorAuditEvent[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (isOpen && educatorId) {
      fetchEducatorDetail(educatorId);
    }
  }, [isOpen, educatorId]);

  const fetchEducatorDetail = async (id: string) => {
    setIsLoading(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await fetch(`/api/v1/admin/educators/${id}`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setEducatorData(data);
      } else {
        setActionError(data.error || 'Failed to load educator details');
      }
    } catch (err: any) {
      setActionError(err.message || 'Network error');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !educatorId) return null;

  const handleAction = async (endpoint: string, method: string = 'POST', body?: any) => {
    setActionLoading(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await fetch(`/api/v1/admin/educators/${educatorId}/${endpoint}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Action failed');
      }

      setActionSuccess(data.message || 'Operation succeeded');
      await fetchEducatorDetail(educatorId);
      onRefreshList();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const user = educatorData?.user;
  const profile = educatorData?.profile;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end animate-in fade-in">
      <div className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col border-l border-gray-200">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
              {user ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}` : 'ED'}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-gray-900">
                {profile?.professionalDisplayName || (user ? `${user.firstName} ${user.lastName}` : 'Educator')}
              </h2>
              <p className="text-xs text-gray-500 font-mono">
                ID: {user?.id} &bull; {user?.email}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-gray-200 text-gray-400 hover:text-gray-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Messages */}
        {actionError && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{actionError}</span>
          </div>
        )}
        {actionSuccess && (
          <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200 px-6 gap-2 text-xs font-bold text-gray-600 bg-white">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3 border-b-2 transition cursor-pointer ${
              activeTab === 'profile'
                ? 'border-purple-600 text-purple-700 font-extrabold'
                : 'border-transparent hover:text-gray-900'
            }`}
          >
            Overview & Status
          </button>
          <button
            onClick={() => setActiveTab('assignments')}
            className={`py-3 border-b-2 transition cursor-pointer ${
              activeTab === 'assignments'
                ? 'border-purple-600 text-purple-700 font-extrabold'
                : 'border-transparent hover:text-gray-900'
            }`}
          >
            Assignments ({educatorData?.assignments?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('modules')}
            className={`py-3 border-b-2 transition cursor-pointer ${
              activeTab === 'modules'
                ? 'border-purple-600 text-purple-700 font-extrabold'
                : 'border-transparent hover:text-gray-900'
            }`}
          >
            Modules ({educatorData?.ownedModules?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('links')}
            className={`py-3 border-b-2 transition cursor-pointer ${
              activeTab === 'links'
                ? 'border-purple-600 text-purple-700 font-extrabold'
                : 'border-transparent hover:text-gray-900'
            }`}
          >
            Access Links ({educatorData?.accessLinks?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`py-3 border-b-2 transition cursor-pointer ${
              activeTab === 'audit'
                ? 'border-purple-600 text-purple-700 font-extrabold'
                : 'border-transparent hover:text-gray-900'
            }`}
          >
            Audit Log ({educatorData?.auditEvents?.length || 0})
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-gray-800">
          {isLoading ? (
            <div className="p-8 text-center text-gray-400">Loading complete administrative profile...</div>
          ) : !user ? (
            <div className="p-8 text-center text-gray-400">Educator not found.</div>
          ) : (
            <>
              {/* TAB 1: PROFILE OVERVIEW */}
              {activeTab === 'profile' && (
                <div className="space-y-5">
                  {/* Status Pills */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-2xl">
                      <span className="text-[10px] text-gray-500 font-bold uppercase block">Account Status</span>
                      <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                        user.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : user.status === 'invited'
                          ? 'bg-blue-100 text-blue-800'
                          : user.status === 'suspended'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-gray-200 text-gray-800'
                      }`}>
                        {user.status}
                      </span>
                    </div>

                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-2xl">
                      <span className="text-[10px] text-gray-500 font-bold uppercase block">Safeguarding</span>
                      <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                        profile?.safeguardingStatus === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {profile?.safeguardingStatus || 'unreviewed'}
                      </span>
                    </div>

                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-2xl">
                      <span className="text-[10px] text-gray-500 font-bold uppercase block">Email Verified</span>
                      <span className="font-bold text-gray-900 block mt-1">
                        {user.isEmailVerified ? '✓ Verified' : '✗ Pending'}
                      </span>
                    </div>

                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-2xl">
                      <span className="text-[10px] text-gray-500 font-bold uppercase block">Qualifications</span>
                      <span className="font-bold text-gray-900 block mt-1 capitalize">
                        {profile?.qualificationStatus || 'unreviewed'}
                      </span>
                    </div>
                  </div>

                  {/* Professional Details Card */}
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
                    <h4 className="font-bold text-gray-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-purple-600" />
                      <span>Professional Profile</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-gray-500 font-medium block">Educator Type:</span>
                        <strong className="text-gray-900 capitalize">{profile?.educatorType?.replace(/_/g, ' ') || 'Teacher'}</strong>
                      </div>
                      <div>
                        <span className="text-gray-500 font-medium block">DBS Reference:</span>
                        <strong className="text-gray-900 font-mono">{profile?.safeguardingDbsReference || 'None on record'}</strong>
                      </div>
                      <div className="sm:col-span-2">
                        <span className="text-gray-500 font-medium block">Subjects Taught:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {profile?.subjects?.map((s: string) => (
                            <span key={s} className="px-2 py-0.5 bg-purple-100 text-purple-900 rounded-md font-bold text-[11px]">
                              {s}
                            </span>
                          )) || <span className="text-gray-400">None specified</span>}
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <span className="text-gray-500 font-medium block">Exam Boards:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {profile?.examBoards?.map((b: string) => (
                            <span key={b} className="px-2 py-0.5 bg-emerald-100 text-emerald-900 rounded-md font-bold text-[11px]">
                              {b}
                            </span>
                          )) || <span className="text-gray-400">None specified</span>}
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <span className="text-gray-500 font-medium block">Qualifications Summary:</span>
                        <p className="mt-1 text-gray-800 bg-white p-2.5 rounded-xl border border-gray-200">
                          {profile?.qualificationSummary || 'No qualification summary entered.'}
                        </p>
                      </div>
                      {profile?.internalNotes && (
                        <div className="sm:col-span-2">
                          <span className="text-gray-500 font-medium block text-rose-800">Internal Admin Notes (Restricted):</span>
                          <p className="mt-1 text-gray-800 bg-amber-50/50 p-2.5 rounded-xl border border-amber-200 font-mono text-[11px]">
                            {profile.internalNotes}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Administrative Lifecycle Actions */}
                  <div className="p-4 bg-white border border-gray-200 rounded-2xl space-y-3">
                    <h4 className="font-bold text-gray-900 text-xs uppercase tracking-wider">
                      Administrative Lifecycle Actions
                    </h4>
                    
                    <div className="flex flex-wrap gap-2">
                      {user.status !== 'active' && (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleAction('enable')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Enable Account</span>
                        </button>
                      )}

                      {user.status === 'active' && (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => {
                            const reason = prompt('Please enter administrative reason for disabling:');
                            if (reason) handleAction('disable', 'POST', { reason });
                          }}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Disable Account</span>
                        </button>
                      )}

                      {user.status !== 'suspended' && (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => {
                            const reason = prompt('Please enter mandatory reason for immediate suspension:');
                            if (reason) handleAction('suspend', 'POST', { reason });
                          }}
                          className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Suspend Account</span>
                        </button>
                      )}

                      {user.status !== 'archived' && (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleAction('archive', 'POST', { reason: 'Archived by administrator' })}
                          className="px-3 py-1.5 bg-gray-700 hover:bg-gray-800 text-white font-bold rounded-xl transition cursor-pointer disabled:opacity-50"
                        >
                          Archive
                        </button>
                      )}

                      {(user.status === 'archived' || user.status === 'disabled') && (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleAction('restore')}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition cursor-pointer disabled:opacity-50"
                        >
                          Restore to Active
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleAction('revoke-sessions')}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl border border-gray-300 transition cursor-pointer disabled:opacity-50"
                      >
                        Revoke All Sessions
                      </button>

                      {user.status === 'invited' && (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleAction('resend-invitation')}
                          className="px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-900 font-bold rounded-xl border border-purple-300 transition cursor-pointer disabled:opacity-50"
                        >
                          Resend Invitation
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: ASSIGNMENTS */}
              {activeTab === 'assignments' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900 text-xs">Active Learner Assignments</span>
                    <button
                      onClick={() => onOpenAssignModal({ user, profile } as any)}
                      className="px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Assign New Learner</span>
                    </button>
                  </div>

                  {educatorData?.assignments?.length === 0 ? (
                    <div className="p-8 text-center bg-gray-50 border border-gray-200 rounded-2xl text-gray-400">
                      No learner profiles are currently assigned to this educator.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {educatorData?.assignments?.map((asn: any) => (
                        <div key={asn.id} className="p-3.5 bg-white border border-gray-200 rounded-2xl flex items-center justify-between shadow-2xs">
                          <div>
                            <strong className="text-gray-900 text-xs block">{asn.learner?.displayName || asn.learnerProfileId}</strong>
                            <span className="text-gray-500 text-[11px]">
                              {asn.subject} &bull; Course: {asn.courseId} &bull; Assigned: {new Date(asn.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {asn.isActive ? (
                              <button
                                onClick={() => handleAction(`assignments/${asn.id}/revoke`)}
                                className="px-2.5 py-1 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg font-bold text-[11px] border border-red-200 transition cursor-pointer"
                              >
                                Revoke
                              </button>
                            ) : (
                              <span className="text-gray-400 text-[11px] font-bold">Revoked</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: OWNED MODULES */}
              {activeTab === 'modules' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900 text-xs">Educator-Owned Learning Modules</span>
                  </div>

                  {educatorData?.ownedModules?.length === 0 ? (
                    <div className="p-8 text-center bg-gray-50 border border-gray-200 rounded-2xl text-gray-400">
                      This educator has not created any custom platform modules yet.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {educatorData?.ownedModules?.map((mod) => (
                        <div key={mod.id} className="p-3.5 bg-white border border-gray-200 rounded-2xl flex items-center justify-between shadow-2xs">
                          <div>
                            <strong className="text-gray-900 text-xs block">{mod.title}</strong>
                            <span className="text-gray-500 text-[11px]">
                              {mod.subject} &bull; {mod.examBoard} &bull; {mod.moduleType} &bull; Status: <strong className="uppercase">{mod.lifecycleStatus}</strong>
                            </span>
                          </div>

                          <button
                            onClick={() => onOpenTransferModal(mod, { user, profile } as any)}
                            className="px-2.5 py-1 bg-amber-50 text-amber-900 hover:bg-amber-100 rounded-lg font-bold text-[11px] border border-amber-200 transition cursor-pointer flex items-center gap-1"
                          >
                            <ArrowRightLeft className="w-3 h-3" />
                            <span>Transfer</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: ACCESS LINKS */}
              {activeTab === 'links' && (
                <div className="space-y-3">
                  <span className="font-bold text-gray-900 text-xs block">Active Short-Link Tokens</span>
                  {educatorData?.accessLinks?.length === 0 ? (
                    <div className="p-8 text-center bg-gray-50 border border-gray-200 rounded-2xl text-gray-400">
                      No active access links found for this educator&apos;s modules.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {educatorData?.accessLinks?.map((link) => (
                        <div key={link.id} className="p-3 bg-white border border-gray-200 rounded-xl flex items-center justify-between">
                          <div>
                            <span className="font-mono font-bold text-gray-900">/m/{link.shortCode}</span>
                            <p className="text-[11px] text-gray-500">
                              Mode: {link.accessMode} &bull; Uses: {link.useCount} &bull; Expires: {new Date(link.expiresAt).toLocaleDateString()}
                            </p>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            link.revokedAt ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {link.revokedAt ? 'Revoked' : 'Active'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: AUDIT LOG */}
              {activeTab === 'audit' && (
                <div className="space-y-3">
                  <span className="font-bold text-gray-900 text-xs block">Immutable Administrative Audit History</span>
                  {educatorData?.auditEvents?.length === 0 ? (
                    <div className="p-8 text-center bg-gray-50 border border-gray-200 rounded-2xl text-gray-400">
                      No administrative changes recorded for this educator yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {educatorData?.auditEvents?.map((evt) => (
                        <div key={evt.id} className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs space-y-0.5">
                          <div className="flex items-center justify-between font-bold text-gray-900">
                            <span className="font-mono">{evt.action}</span>
                            <span className="text-[10px] text-gray-500 font-normal">{new Date(evt.occurredAt).toLocaleString()}</span>
                          </div>
                          {evt.reason && (
                            <p className="text-[11px] text-gray-600">Reason: {evt.reason}</p>
                          )}
                          <span className="text-[10px] text-gray-400 font-mono block">By Admin: {evt.performedByUserId}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
