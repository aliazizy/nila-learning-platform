import { FC, useState, useEffect } from 'react';
import { LearningModule, ModuleAggregateMetrics, ModuleLifecycleStatus } from '../../types/moduleManagement';
import { ModuleEditorModal } from './ModuleEditorModal';
import { AccessLinksModal } from './AccessLinksModal';
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  Eye,
  Film,
  HelpCircle,
  Edit,
  Copy,
  CheckCircle,
  XCircle,
  Archive,
  RotateCcw,
  Trash2,
  Link2,
  ShieldAlert,
  BarChart3,
  Download,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface AdminModulesTabProps {
  sessionToken?: string | null;
}

export const AdminModulesTab: FC<AdminModulesTabProps> = ({ sessionToken }) => {
  const [modules, setModules] = useState<LearningModule[]>([]);
  const [metrics, setMetrics] = useState<ModuleAggregateMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedTier, setSelectedTier] = useState<string>('all');

  // Modals
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<LearningModule | null>(null);
  const [linksModule, setLinksModule] = useState<LearningModule | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fetchModulesAndMetrics = async () => {
    if (!sessionToken) return;
    setIsLoading(true);
    try {
      const [modsRes, metricsRes] = await Promise.all([
        fetch('/api/v1/admin/modules', {
          headers: { Authorization: `Bearer ${sessionToken}` },
        }),
        fetch('/api/v1/admin/modules/analytics', {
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
      console.error('Failed to load admin module data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchModulesAndMetrics();
  }, [sessionToken]);

  // Actions
  const handleSaveModule = async (payload: Partial<LearningModule>, publishNow: boolean) => {
    if (!sessionToken) return;
    try {
      if (editingModule) {
        // Update existing
        await fetch(`/api/v1/admin/modules/${editingModule.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify(payload),
        });

        if (publishNow) {
          await fetch(`/api/v1/admin/modules/${editingModule.id}/enable`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${sessionToken}` },
          });
        }
        setStatusMessage(`Module "${payload.title}" updated successfully.`);
      } else {
        // Create new
        const res = await fetch('/api/v1/admin/modules', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify(payload),
        });

        if (res.ok && publishNow) {
          const createdData = await res.json();
          await fetch(`/api/v1/admin/modules/${createdData.module.id}/enable`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${sessionToken}` },
          });
        }
        setStatusMessage(`New platform module "${payload.title}" created.`);
      }

      await fetchModulesAndMetrics();
    } catch (err) {
      console.error('Module save error:', err);
    }
  };

  const handleDuplicate = async (moduleId: string) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/v1/admin/modules/${moduleId}/duplicate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.ok) {
        setStatusMessage('Module duplicated as draft.');
        await fetchModulesAndMetrics();
        confetti({ particleCount: 25, spread: 35 });
      }
    } catch (err) {
      console.error('Duplicate failed:', err);
    }
  };

  const handleToggleLifecycle = async (moduleId: string, action: 'enable' | 'disable' | 'archive' | 'restore') => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/v1/admin/modules/${moduleId}/${action}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.ok) {
        setStatusMessage(`Module status updated (${action}).`);
        await fetchModulesAndMetrics();
      }
    } catch (err) {
      console.error(`Failed to ${action} module:`, err);
    }
  };

  const handleAdministrativeRestrict = async (moduleId: string) => {
    if (!sessionToken) return;
    const reason = prompt('Enter administrative restriction reason (e.g. Content under curriculum review):');
    if (!reason) return;

    try {
      const res = await fetch(`/api/v1/admin/modules/${moduleId}/restrict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) {
        setStatusMessage('Administrative restriction applied.');
        await fetchModulesAndMetrics();
      }
    } catch (err) {
      console.error('Restriction failed:', err);
    }
  };

  const handleDelete = async (moduleId: string, title: string) => {
    if (!sessionToken) return;
    if (!confirm(`Are you sure you want to delete module "${title}"? If pupil activities exist, it will be safely archived to preserve learning records.`)) return;

    try {
      const res = await fetch(`/api/v1/admin/modules/${moduleId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMessage(data.message);
        await fetchModulesAndMetrics();
      }
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const handleExportAnalytics = () => {
    if (!metrics) return;
    const exportData = {
      exportTimestamp: new Date().toISOString(),
      platformScope: 'All Platform & Educator Modules',
      metrics,
      modulesCount: modules.length,
      modulesSummary: modules.map((m) => ({
        id: m.id,
        title: m.title,
        ownerType: m.ownerType,
        ownerName: m.ownerName,
        subject: m.subject,
        examBoard: m.examBoard,
        tier: m.tier,
        lifecycleStatus: m.lifecycleStatus,
        createdAt: m.createdAt,
      })),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nila-module-analytics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Filtered module list
  const filteredModules = modules.filter((m) => {
    if (selectedStatus !== 'all' && m.lifecycleStatus !== selectedStatus) return false;
    if (selectedSubject !== 'all' && m.subject.toLowerCase() !== selectedSubject.toLowerCase()) return false;
    if (selectedTier !== 'all' && m.tier !== selectedTier && m.tier !== 'All') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        m.title.toLowerCase().includes(q) ||
        m.shortDescription.toLowerCase().includes(q) ||
        m.topicId.toLowerCase().includes(q) ||
        (m.ownerName && m.ownerName.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* ---------------- SERVER AGGREGATE SUMMARY CARDS ---------------- */}
      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Modules</div>
            <div className="text-2xl font-black text-gray-900">{metrics.totalModules}</div>
            <div className="text-[11px] text-gray-400 font-medium">
              {metrics.platformOwnedModules} Plat &bull; {metrics.educatorOwnedModules} Edu
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Enabled / Live</div>
            <div className="text-2xl font-black text-emerald-800">{metrics.enabledModules}</div>
            <div className="text-[11px] text-gray-400 font-medium">{metrics.draftModules} in draft status</div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Launches</div>
            <div className="text-2xl font-black text-gray-900">{metrics.totalLaunches}</div>
            <div className="text-[11px] text-gray-400 font-medium">{metrics.activeLearnersCount} active pupils</div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Avg Completion</div>
            <div className="text-2xl font-black text-gray-900">{metrics.averageCompletionRate}%</div>
            <div className="text-[11px] text-gray-400 font-medium">Avg time: {metrics.averageTimeSpentMinutes}m</div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Average Score</div>
            <div className="text-2xl font-black text-gray-900">{metrics.averageScorePercentage}%</div>
            <div className="text-[11px] text-emerald-700 font-bold">AQA GCSE Higher</div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-1">
            <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Access Links</div>
            <div className="text-2xl font-black text-amber-900">{metrics.activeAccessLinks}</div>
            <div className="text-[11px] text-amber-700 font-semibold">
              {metrics.expiringSoonLinks > 0 ? `${metrics.expiringSoonLinks} expiring soon` : 'All active'}
            </div>
          </div>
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

      {/* ---------------- CONTROLS & FILTER BAR ---------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search title, topic, or owner..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold focus:outline-none focus:border-gray-900"
            />
          </div>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold bg-gray-50"
          >
            <option value="all">All Statuses</option>
            <option value="enabled">Enabled / Live</option>
            <option value="draft">Drafts</option>
            <option value="disabled">Disabled</option>
            <option value="archived">Archived</option>
          </select>

          {/* Subject Filter */}
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold bg-gray-50"
          >
            <option value="all">All Subjects</option>
            <option value="Biology">Biology</option>
            <option value="Chemistry">Chemistry</option>
            <option value="Physics">Physics</option>
          </select>

          {/* Tier Filter */}
          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold bg-gray-50"
          >
            <option value="all">All Tiers</option>
            <option value="Higher">Higher Tier</option>
            <option value="Foundation">Foundation Tier</option>
          </select>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportAnalytics}
            className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export Report</span>
          </button>

          <button
            onClick={() => {
              setEditingModule(null);
              setIsEditorOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-extrabold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Add Platform Module</span>
          </button>
        </div>
      </div>

      {/* ---------------- MODULES TABLE ---------------- */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-black uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Module</th>
                <th className="px-4 py-3.5">Alignment</th>
                <th className="px-4 py-3.5">Type & Tier</th>
                <th className="px-4 py-3.5">Owner</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {filteredModules.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-gray-400 font-bold">
                    No modules match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredModules.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50/80 transition">
                    
                    {/* Title & Description */}
                    <td className="px-5 py-4 max-w-xs">
                      <div className="font-extrabold text-gray-900 text-xs mb-0.5 line-clamp-1">{m.title}</div>
                      <div className="text-gray-400 text-[11px] line-clamp-1">{m.shortDescription}</div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <span className="font-mono text-[10px] text-gray-400">ID: {m.id}</span>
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

                    {/* Alignment */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="font-bold text-gray-800">{m.subject} &bull; {m.examBoard}</div>
                      <div className="text-[11px] text-gray-400">{m.topicId}</div>
                    </td>

                    {/* Type & Tier */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="font-bold text-gray-800 capitalize">{m.moduleType.replace(/_/g, ' ')}</div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-bold">
                        {m.tier} Tier ({m.estimatedMinutes}m)
                      </span>
                    </td>

                    {/* Owner */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      {m.ownerType === 'platform' ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-extrabold text-[11px] border border-emerald-200">
                          Platform Curated
                        </span>
                      ) : (
                        <div className="text-gray-800 text-[11px] font-bold">
                          Educator: {m.ownerName || m.ownerUserId}
                        </div>
                      )}
                    </td>

                    {/* Status & Restrictions */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      {m.administrativeRestriction ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-red-100 text-red-800 border border-red-200 flex items-center gap-1 w-fit">
                          <ShieldAlert className="w-3 h-3" />
                          <span>Restricted</span>
                        </span>
                      ) : m.lifecycleStatus === 'enabled' ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
                          Live / Enabled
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

                    {/* Actions Menu */}
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        
                        {/* Edit */}
                        <button
                          onClick={() => {
                            setEditingModule(m);
                            setIsEditorOpen(true);
                          }}
                          title="Edit module"
                          className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        {/* Duplicate */}
                        <button
                          onClick={() => handleDuplicate(m.id)}
                          title="Duplicate module"
                          className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>

                        {/* Access Links */}
                        <button
                          onClick={() => setLinksModule(m)}
                          title="Manage short-link access tokens"
                          className="p-1.5 text-gray-400 hover:text-emerald-700 rounded-lg hover:bg-emerald-50 transition cursor-pointer"
                        >
                          <Link2 className="w-4 h-4" />
                        </button>

                        {/* Enable / Disable */}
                        {m.lifecycleStatus === 'enabled' ? (
                          <button
                            onClick={() => handleToggleLifecycle(m.id, 'disable')}
                            title="Disable module"
                            className="p-1.5 text-gray-400 hover:text-amber-700 rounded-lg hover:bg-amber-50 transition cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleLifecycle(m.id, 'enable')}
                            title="Enable module"
                            className="p-1.5 text-gray-400 hover:text-emerald-700 rounded-lg hover:bg-emerald-50 transition cursor-pointer"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}

                        {/* Archive / Restore */}
                        {m.lifecycleStatus === 'archived' ? (
                          <button
                            onClick={() => handleToggleLifecycle(m.id, 'restore')}
                            title="Restore module"
                            className="p-1.5 text-gray-400 hover:text-blue-700 rounded-lg hover:bg-blue-50 transition cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleLifecycle(m.id, 'archive')}
                            title="Archive module"
                            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                          >
                            <Archive className="w-4 h-4" />
                          </button>
                        )}

                        {/* Administrative Restrict */}
                        <button
                          onClick={() => handleAdministrativeRestrict(m.id)}
                          title="Apply administrative restriction"
                          className="p-1.5 text-gray-400 hover:text-red-700 rounded-lg hover:bg-red-50 transition cursor-pointer"
                        >
                          <ShieldAlert className="w-4 h-4" />
                        </button>

                        {/* Delete */}
                        <button
                          onClick={() => handleDelete(m.id, m.title)}
                          title="Delete module"
                          className="p-1.5 text-gray-400 hover:text-red-700 rounded-lg hover:bg-red-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- MODALS ---------------- */}
      <ModuleEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        moduleToEdit={editingModule}
        onSave={handleSaveModule}
        isPlatformOwner={true}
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
