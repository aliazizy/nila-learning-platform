import { FC, useState, useEffect, FormEvent } from 'react';
import { LearningModule, ModuleAggregateMetrics } from '../../types/moduleManagement';
import { ModuleEditorModal } from './ModuleEditorModal';
import { AccessLinksModal } from './AccessLinksModal';
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  Film,
  HelpCircle,
  Eye,
  Edit,
  Copy,
  CheckCircle,
  XCircle,
  Archive,
  Trash2,
  Link2,
  ShieldAlert,
  Users,
  Send,
  Sparkles,
  Clock,
  Check,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface EducatorModulesTabProps {
  sessionToken?: string | null;
  assignedPupils?: any[];
}

export const EducatorModulesTab: FC<EducatorModulesTabProps> = ({
  sessionToken,
  assignedPupils = [],
}) => {
  const [modules, setModules] = useState<LearningModule[]>([]);
  const [metrics, setMetrics] = useState<ModuleAggregateMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Modals
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<LearningModule | null>(null);
  const [linksModule, setLinksModule] = useState<LearningModule | null>(null);
  const [assigningModule, setAssigningModule] = useState<LearningModule | null>(null);
  const [selectedPupilId, setSelectedPupilId] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchEducatorModules = async () => {
    if (!sessionToken) return;
    setIsLoading(true);
    try {
      const [modsRes, metricsRes] = await Promise.all([
        fetch('/api/v1/educator/modules', {
          headers: { Authorization: `Bearer ${sessionToken}` },
        }),
        fetch('/api/v1/educator/modules/analytics', {
          headers: { Authorization: `Bearer ${sessionToken}` },
        }),
      ]);

      if (modsRes.ok) {
        const data = await modsRes.json();
        setModules(data.modules || []);
      }
      if (metricsRes.ok) {
        const data = await metricsRes.json();
        setMetrics(data.metrics || null);
      }
    } catch (err) {
      console.error('Failed to load educator module data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEducatorModules();
  }, [sessionToken]);

  // Actions
  const handleSaveModule = async (payload: Partial<LearningModule>, publishNow: boolean) => {
    if (!sessionToken) return;
    setErrorMessage(null);
    try {
      if (editingModule) {
        const res = await fetch(`/api/v1/educator/modules/${editingModule.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errData = await res.json();
          setErrorMessage(errData.error || 'Failed to update module');
          return;
        }

        if (publishNow) {
          await fetch(`/api/v1/educator/modules/${editingModule.id}/enable`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${sessionToken}` },
          });
        }
        setStatusMessage(`Module "${payload.title}" updated.`);
      } else {
        const res = await fetch('/api/v1/educator/modules', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const createdData = await res.json();
          if (publishNow) {
            await fetch(`/api/v1/educator/modules/${createdData.module.id}/enable`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${sessionToken}` },
            });
          }
          setStatusMessage(`New educator module "${payload.title}" created.`);
        }
      }

      await fetchEducatorModules();
    } catch (err: any) {
      setErrorMessage(err.message || 'Error saving module');
    }
  };

  const handleDuplicate = async (moduleId: string) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/v1/educator/modules/${moduleId}/duplicate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.ok) {
        setStatusMessage('Module duplicated as draft.');
        await fetchEducatorModules();
        confetti({ particleCount: 25, spread: 35 });
      }
    } catch (err) {
      console.error('Duplicate failed:', err);
    }
  };

  const handleToggleLifecycle = async (moduleId: string, action: 'enable' | 'disable' | 'archive') => {
    if (!sessionToken) return;
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/v1/educator/modules/${moduleId}/${action}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();

      if (res.ok) {
        setStatusMessage(`Module status updated (${action}).`);
        await fetchEducatorModules();
      } else {
        setErrorMessage(data.error || `Cannot ${action} module`);
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  const handleDelete = async (moduleId: string, title: string) => {
    if (!sessionToken) return;
    if (!confirm(`Are you sure you want to delete draft module "${title}"?`)) return;

    try {
      const res = await fetch(`/api/v1/educator/modules/${moduleId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMessage('Draft module deleted.');
        await fetchEducatorModules();
      } else {
        setErrorMessage(data.error || 'Cannot delete module');
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  const handleAssignModule = async (e: FormEvent) => {
    e.preventDefault();
    if (!sessionToken || !assigningModule || !selectedPupilId) return;

    try {
      const res = await fetch(`/api/v1/educator/modules/${assigningModule.id}/assignments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ learnerProfileId: selectedPupilId }),
      });

      if (res.ok) {
        setStatusMessage(`Module successfully assigned to learner.`);
        setAssigningModule(null);
        setSelectedPupilId('');
        confetti({ particleCount: 30, spread: 45 });
      } else {
        const data = await res.json();
        setErrorMessage(data.error || 'Assignment failed');
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  const filteredModules = modules.filter((m) => {
    if (selectedStatus !== 'all' && m.lifecycleStatus !== selectedStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        m.title.toLowerCase().includes(q) ||
        m.shortDescription.toLowerCase().includes(q) ||
        m.topicId.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* ---------------- EDUCATOR SCOPED SUMMARY METRICS ---------------- */}
      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">My Modules</div>
            <div className="text-2xl font-black text-gray-900">{metrics.totalModules}</div>
            <div className="text-[11px] text-gray-400 font-medium">
              {metrics.enabledModules} live &bull; {metrics.draftModules} draft
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Assigned Learners</div>
            <div className="text-2xl font-black text-emerald-800">{assignedPupils.length}</div>
            <div className="text-[11px] text-gray-400 font-medium">Active tutoring scope</div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Learner Starts</div>
            <div className="text-2xl font-black text-gray-900">{metrics.totalLaunches}</div>
            <div className="text-[11px] text-gray-400 font-medium">{metrics.averageCompletionRate}% completed</div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Average Score</div>
            <div className="text-2xl font-black text-gray-900">{metrics.averageScorePercentage}%</div>
            <div className="text-[11px] text-emerald-700 font-bold">AQA Biology</div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Support Focus</div>
            <div className="text-2xl font-black text-amber-900">{metrics.learnersRequiringSupportCount || 0}</div>
            <div className="text-[11px] text-amber-700 font-bold">May need support</div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Active Links</div>
            <div className="text-2xl font-black text-gray-900">{metrics.activeAccessLinks}</div>
            <div className="text-[11px] text-gray-400 font-medium">{metrics.expiringSoonLinks} expiring soon</div>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 bg-red-50 border border-red-300 rounded-2xl text-red-950 font-bold text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-red-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {statusMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-950 font-bold text-xs flex items-center justify-between">
          <span>{statusMessage}</span>
          <button onClick={() => setStatusMessage(null)} className="text-emerald-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* ---------------- FILTER BAR & ACTIONS ---------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search my custom modules..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold focus:outline-none focus:border-gray-900"
            />
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold bg-gray-50"
          >
            <option value="all">All Statuses</option>
            <option value="enabled">Live / Enabled</option>
            <option value="draft">Drafts</option>
            <option value="disabled">Disabled</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <button
          onClick={() => {
            setEditingModule(null);
            setIsEditorOpen(true);
          }}
          className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Create Educator Module</span>
        </button>
      </div>

      {/* ---------------- EDUCATOR MODULES TABLE ---------------- */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-black uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">My Resource</th>
                <th className="px-4 py-3.5">Syllabus Topic</th>
                <th className="px-4 py-3.5">Type & Level</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {filteredModules.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-gray-400 font-bold">
                    You haven&apos;t created any custom modules yet. Click &quot;Create Educator Module&quot; to build tailored learning materials for your assigned students.
                  </td>
                </tr>
              ) : (
                filteredModules.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50/80 transition">
                    
                    {/* Title */}
                    <td className="px-5 py-4 max-w-xs">
                      <div className="font-extrabold text-gray-900 text-xs mb-0.5">{m.title}</div>
                      <div className="text-gray-400 text-[11px] line-clamp-1">{m.shortDescription}</div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        {(m.youtubeVideoId || m.content?.youtubeVideoId) && (
                          <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 text-[10px] font-bold flex items-center gap-1 border border-violet-200">
                            <Film className="w-2.5 h-2.5 text-violet-600" />
                            <span>Video</span>
                          </span>
                        )}
                        {m.content?.questions?.length ? (
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold flex items-center gap-1 border border-blue-200">
                            <HelpCircle className="w-2.5 h-2.5 text-blue-600" />
                            <span>{m.content.questions.length} Qs</span>
                          </span>
                        ) : null}
                        {m.diagramType && m.diagramType !== 'none' ? (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold flex items-center gap-1 border border-emerald-200">
                            <Eye className="w-2.5 h-2.5 text-emerald-600" />
                            <span>Diagram</span>
                          </span>
                        ) : null}
                      </div>
                    </td>

                    {/* Topic */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="font-bold text-gray-800">{m.subject} &bull; {m.examBoard}</div>
                      <div className="text-[11px] text-gray-400">{m.topicId}</div>
                    </td>

                    {/* Type */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="font-bold text-gray-800 capitalize">{m.moduleType.replace(/_/g, ' ')}</div>
                      <span className="text-[10px] text-gray-500 font-semibold">{m.difficulty.replace(/_/g, ' ')} &bull; {m.estimatedMinutes}m</span>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      {m.administrativeRestriction ? (
                        <div className="space-y-0.5">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-red-100 text-red-800 border border-red-200 flex items-center gap-1 w-fit">
                            <ShieldAlert className="w-3 h-3" />
                            <span>Restricted by Admin</span>
                          </span>
                          <div className="text-[10px] text-red-700 max-w-xs">
                            {m.administrativeRestrictionReason || 'Administrative hold active'}
                          </div>
                        </div>
                      ) : m.lifecycleStatus === 'enabled' ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
                          Live / Active
                        </span>
                      ) : m.lifecycleStatus === 'draft' ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-gray-100 text-gray-700">
                          Draft
                        </span>
                      ) : m.lifecycleStatus === 'archived' ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800">
                          Archived
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-100 text-rose-800">
                          Disabled
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        
                        {/* Assign to Learner */}
                        <button
                          onClick={() => setAssigningModule(m)}
                          disabled={m.lifecycleStatus !== 'enabled' || Boolean(m.administrativeRestriction)}
                          title="Assign to learner"
                          className="px-2.5 py-1 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg flex items-center gap-1 transition cursor-pointer disabled:opacity-40"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Assign</span>
                        </button>

                        {/* Access Links */}
                        <button
                          onClick={() => setLinksModule(m)}
                          title="Short link access"
                          className="p-1.5 text-gray-400 hover:text-emerald-700 rounded-lg hover:bg-emerald-50 transition cursor-pointer"
                        >
                          <Link2 className="w-4 h-4" />
                        </button>

                        {/* Edit */}
                        <button
                          onClick={() => {
                            setEditingModule(m);
                            setIsEditorOpen(true);
                          }}
                          title="Edit"
                          className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        {/* Duplicate */}
                        <button
                          onClick={() => handleDuplicate(m.id)}
                          title="Duplicate"
                          className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>

                        {/* Enable/Disable */}
                        {m.lifecycleStatus === 'enabled' ? (
                          <button
                            onClick={() => handleToggleLifecycle(m.id, 'disable')}
                            title="Disable"
                            className="p-1.5 text-gray-400 hover:text-amber-700 rounded-lg hover:bg-amber-50 transition cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleLifecycle(m.id, 'enable')}
                            disabled={Boolean(m.administrativeRestriction)}
                            title={m.administrativeRestriction ? 'Restricted by administrator' : 'Enable'}
                            className="p-1.5 text-gray-400 hover:text-emerald-700 rounded-lg hover:bg-emerald-50 transition cursor-pointer disabled:opacity-40"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}

                        {/* Archive */}
                        {m.lifecycleStatus !== 'archived' && (
                          <button
                            onClick={() => handleToggleLifecycle(m.id, 'archive')}
                            title="Archive"
                            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                          >
                            <Archive className="w-4 h-4" />
                          </button>
                        )}

                        {/* Delete Draft */}
                        {m.lifecycleStatus === 'draft' && (
                          <button
                            onClick={() => handleDelete(m.id, m.title)}
                            title="Delete draft"
                            className="p-1.5 text-gray-400 hover:text-red-700 rounded-lg hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- ASSIGN MODULE MODAL ---------------- */}
      {assigningModule && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send className="w-5 h-5 text-emerald-700" />
                <h3 className="text-base font-black text-gray-900">Assign Module to Student</h3>
              </div>
              <button onClick={() => setAssigningModule(null)} className="text-gray-400 hover:text-gray-700">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl text-xs font-semibold text-gray-800">
              Module: <strong>{assigningModule.title}</strong>
            </div>

            <form onSubmit={handleAssignModule} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Select Assigned Learner Profile</label>
                {assignedPupils.length === 0 ? (
                  <p className="text-xs text-amber-800 p-2 bg-amber-50 rounded-xl">
                    No assigned learners found with active educator assignments.
                  </p>
                ) : (
                  <select
                    required
                    value={selectedPupilId}
                    onChange={(e) => setSelectedPupilId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs font-bold bg-white"
                  >
                    <option value="">Select student...</option>
                    {assignedPupils.map((p) => {
                      const profileId = p.learnerProfileId || p.memberProfileId;
                      return (
                        <option key={p.id} value={profileId}>
                          {p.pupilName} &bull; {p.subjectScope}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssigningModule(null)}
                  className="px-4 py-2 rounded-xl text-gray-600 font-bold text-xs hover:bg-gray-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedPupilId}
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50"
                >
                  Assign to Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- MODALS ---------------- */}
      <ModuleEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        moduleToEdit={editingModule}
        onSave={handleSaveModule}
        isPlatformOwner={false}
      />

      {linksModule && (
        <AccessLinksModal
          isOpen={Boolean(linksModule)}
          onClose={() => setLinksModule(null)}
          module={linksModule}
          sessionToken={sessionToken}
        />
      )}

    </div>
  );
};
