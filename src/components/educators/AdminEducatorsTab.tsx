import { FC, useState, useEffect, FormEvent } from 'react';
import { EducatorSummary, EducatorAggregateMetrics } from '../../types/educatorManagement';
import { LearningModule } from '../../types/moduleManagement';
import { AddEducatorModal } from './AddEducatorModal';
import { EducatorDetailDrawer } from './EducatorDetailDrawer';
import { EducatorAssignmentModal } from './EducatorAssignmentModal';
import { TransferModuleOwnershipModal } from './TransferModuleOwnershipModal';
import {
  Users,
  UserCheck,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  Search,
  Filter,
  Plus,
  MoreVertical,
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Ban,
  Archive,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowRightLeft,
  Sparkles,
} from 'lucide-react';

interface AdminEducatorsTabProps {
  sessionToken: string;
}

export const AdminEducatorsTab: FC<AdminEducatorsTabProps> = ({ sessionToken }) => {
  const [educators, setEducators] = useState<EducatorSummary[]>([]);
  const [metrics, setMetrics] = useState<EducatorAggregateMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [safeguardingFilter, setSafeguardingFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedEducatorId, setSelectedEducatorId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Assignment Modal
  const [assigningEducator, setAssigningEducator] = useState<EducatorSummary | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  // Transfer Modal
  const [transferringModule, setTransferringModule] = useState<{
    module: LearningModule;
    educator: EducatorSummary;
  } | null>(null);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  useEffect(() => {
    fetchMetrics();
    fetchEducators();
  }, [sessionToken, statusFilter, safeguardingFilter, subjectFilter, page]);

  const fetchMetrics = async () => {
    try {
      const res = await fetch('/api/v1/admin/educators/analytics', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (res.ok && data.metrics) {
        setMetrics(data.metrics);
      }
    } catch (err) {
      console.error('Failed to load educator metrics:', err);
    }
  };

  const fetchEducators = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const queryParams = new URLSearchParams({
        page: String(page),
        limit: '15',
        ...(statusFilter && { status: statusFilter }),
        ...(safeguardingFilter && { safeguardingStatus: safeguardingFilter }),
        ...(subjectFilter && { subject: subjectFilter }),
        ...(searchTerm && { search: searchTerm }),
      });

      const res = await fetch(`/api/v1/admin/educators?${queryParams.toString()}`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setEducators(data.educators || []);
        setTotalRecords(data.total || 0);
        setTotalPages(Math.ceil((data.total || 0) / 15) || 1);
      } else {
        setErrorMessage(data.error || 'Failed to load educators');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchEducators();
  };

  const handleOpenDrawer = (educatorId: string) => {
    setSelectedEducatorId(educatorId);
    setIsDrawerOpen(true);
  };

  const handleOpenAssignModal = (educator: EducatorSummary) => {
    setAssigningEducator(educator);
    setIsAssignModalOpen(true);
  };

  const handleOpenTransferModal = (module: LearningModule, educator: EducatorSummary) => {
    setTransferringModule({ module, educator });
    setIsTransferModalOpen(true);
  };

  const handleExportAnalytics = () => {
    if (!metrics) return;
    const blob = new Blob([JSON.stringify({ metrics, educators, exportedAt: new Date().toISOString() }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nila-educator-analytics-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* ---------------- 1. METRICS SUMMARY CARDS ---------------- */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-2xs">
          <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">Total Educators</span>
          <span className="text-2xl font-black text-gray-900 mt-1 block">
            {metrics ? metrics.totalEducators : '...'}
          </span>
          <span className="text-[10px] text-gray-400 font-medium">All registered accounts</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-2xs">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">Active Tutors</span>
          <span className="text-2xl font-black text-emerald-800 mt-1 block">
            {metrics ? metrics.activeEducators : '...'}
          </span>
          <span className="text-[10px] text-emerald-600 font-medium">Verified & approved</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-2xs">
          <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider block">Invited</span>
          <span className="text-2xl font-black text-blue-800 mt-1 block">
            {metrics ? metrics.invitedEducators : '...'}
          </span>
          <span className="text-[10px] text-blue-600 font-medium">Awaiting activation</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-2xs">
          <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">Safeguarding In Review</span>
          <span className="text-2xl font-black text-amber-800 mt-1 block">
            {metrics ? metrics.pendingSafeguardingCount : '...'}
          </span>
          <span className="text-[10px] text-amber-600 font-medium">Enhanced DBS pending</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-2xs">
          <span className="text-[11px] font-bold text-purple-700 uppercase tracking-wider block">Learner Assignments</span>
          <span className="text-2xl font-black text-purple-800 mt-1 block">
            {metrics ? metrics.totalLearnerAssignments : '...'}
          </span>
          <span className="text-[10px] text-purple-600 font-medium">
            Avg {metrics ? metrics.averageActiveLearnersPerEducator : 0} per educator
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-2xs">
          <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider block">Owned Modules</span>
          <span className="text-2xl font-black text-indigo-800 mt-1 block">
            {metrics ? metrics.educatorOwnedModulesTotal : '...'}
          </span>
          <span className="text-[10px] text-indigo-600 font-medium">
            {metrics ? metrics.enabledEducatorModulesTotal : 0} published
          </span>
        </div>
      </div>

      {/* ---------------- 2. SEARCH, FILTER & ACTION BAR ---------------- */}
      <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email, subject, or educator ID..."
              className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-purple-500 rounded-xl pl-9 pr-3 py-2 text-xs text-gray-900 focus:outline-none transition"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-700 font-medium focus:outline-none"
          >
            <option value="">All Account Statuses</option>
            <option value="active">Active</option>
            <option value="invited">Invited</option>
            <option value="disabled">Disabled</option>
            <option value="suspended">Suspended</option>
            <option value="archived">Archived</option>
          </select>

          {/* Safeguarding Filter */}
          <select
            value={safeguardingFilter}
            onChange={(e) => {
              setSafeguardingFilter(e.target.value);
              setPage(1);
            }}
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-700 font-medium focus:outline-none"
          >
            <option value="">All Safeguarding Statuses</option>
            <option value="approved">Approved (DBS Verified)</option>
            <option value="in_review">In Review</option>
            <option value="unreviewed">Unreviewed</option>
            <option value="rejected">Rejected</option>
          </select>

          {/* Subject Filter */}
          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setPage(1);
            }}
            className="bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-700 font-medium focus:outline-none"
          >
            <option value="">All Subjects</option>
            <option value="Biology">Biology</option>
            <option value="Chemistry">Chemistry</option>
            <option value="Physics">Physics</option>
            <option value="Maths">Maths</option>
          </select>

          {/* Add Educator Button */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Invite Educator</span>
          </button>

          {/* Export Report */}
          <button
            onClick={handleExportAnalytics}
            className="p-2 border border-gray-300 hover:bg-gray-50 rounded-xl text-gray-700 transition cursor-pointer"
            title="Export JSON Analytics Report"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* ---------------- 3. EDUCATORS TABLE ---------------- */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-700">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Educator / Professional</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Verified Email</th>
                <th className="py-3.5 px-4">Subjects & Boards</th>
                <th className="py-3.5 px-4">Safeguarding</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4 text-center">Learners</th>
                <th className="py-3.5 px-4 text-center">Modules</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-gray-400">
                    Loading educator and tutor records...
                  </td>
                </tr>
              ) : educators.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-gray-400">
                    No educators match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                educators.map((edu) => {
                  const u = edu.user;
                  const p = edu.profile;

                  return (
                    <tr key={u.id} className="hover:bg-gray-50/70 transition">
                      {/* Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-900 font-bold flex items-center justify-center text-[11px]">
                            {u.firstName?.[0] || 'E'}
                          </div>
                          <div>
                            <strong className="text-gray-900 block text-xs">
                              {p.professionalDisplayName || `${u.firstName} ${u.lastName}`}
                            </strong>
                            <span className="text-[10px] text-gray-400 font-mono">ID: {u.id}</span>
                          </div>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="py-3.5 px-4">
                        <span className="capitalize text-gray-800 text-[11px] font-semibold">
                          {p.educatorType.replace(/_/g, ' ')}
                        </span>
                      </td>

                      {/* Email */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-gray-800 text-[11px] block">{u.email}</span>
                        {u.isEmailVerified ? (
                          <span className="text-[10px] text-emerald-700 font-bold">✓ Verified</span>
                        ) : (
                          <span className="text-[10px] text-amber-700 font-bold">Pending Email</span>
                        )}
                      </td>

                      {/* Subjects & Boards */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[160px]">
                          {p.subjects.slice(0, 2).map((s) => (
                            <span key={s} className="px-1.5 py-0.5 bg-gray-100 text-gray-700 rounded text-[10px] font-bold">
                              {s}
                            </span>
                          ))}
                          {p.subjects.length > 2 && (
                            <span className="text-[10px] text-gray-400">+{p.subjects.length - 2}</span>
                          )}
                        </div>
                      </td>

                      {/* Safeguarding */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          p.safeguardingStatus === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.safeguardingStatus === 'in_review'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {p.safeguardingStatus}
                        </span>
                      </td>

                      {/* Account Status */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          u.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : u.status === 'invited'
                            ? 'bg-blue-100 text-blue-800'
                            : u.status === 'suspended'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-gray-200 text-gray-700'
                        }`}>
                          {u.status}
                        </span>
                      </td>

                      {/* Learners */}
                      <td className="py-3.5 px-4 text-center font-bold text-gray-900">
                        {edu.activeLearnersCount}
                      </td>

                      {/* Modules */}
                      <td className="py-3.5 px-4 text-center font-bold text-gray-900">
                        {edu.ownedModulesCount}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenDrawer(u.id)}
                            className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-900 font-bold rounded-lg transition text-xs cursor-pointer border border-purple-200"
                          >
                            Manage
                          </button>
                          <button
                            onClick={() => handleOpenAssignModal(edu)}
                            className="p-1 hover:bg-gray-100 rounded-lg text-gray-600 transition cursor-pointer"
                            title="Assign Learner"
                          >
                            <Users className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
          <span>
            Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalRecords} total educators)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition cursor-pointer disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition cursor-pointer disabled:opacity-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ---------------- 4. MODALS & DRAWERS ---------------- */}
      <AddEducatorModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        sessionToken={sessionToken}
        onSuccess={() => {
          fetchMetrics();
          fetchEducators();
        }}
      />

      <EducatorDetailDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        educatorId={selectedEducatorId}
        sessionToken={sessionToken}
        onRefreshList={() => {
          fetchMetrics();
          fetchEducators();
        }}
        onOpenAssignModal={(edu) => {
          setIsDrawerOpen(false);
          handleOpenAssignModal(edu);
        }}
        onOpenTransferModal={(mod, edu) => {
          setIsDrawerOpen(false);
          handleOpenTransferModal(mod, edu);
        }}
      />

      <EducatorAssignmentModal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        educator={assigningEducator}
        sessionToken={sessionToken}
        onSuccess={() => {
          fetchMetrics();
          fetchEducators();
        }}
      />

      <TransferModuleOwnershipModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        module={transferringModule?.module || null}
        currentEducator={transferringModule?.educator || null}
        allEducators={educators}
        sessionToken={sessionToken}
        onSuccess={() => {
          fetchMetrics();
          fetchEducators();
        }}
      />
    </div>
  );
};
