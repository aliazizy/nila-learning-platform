import { FC, useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, AuditEvent } from '../../types/userManagement';
import { Settings, ShieldCheck, Users, Lock, AlertTriangle, CheckCircle2, History, ArrowRight, BookOpen, GraduationCap, Flag, Database } from 'lucide-react';
import { AdminModulesTab } from '../modules/AdminModulesTab';
import { AdminEducatorsTab } from '../educators/AdminEducatorsTab';
import { ContentReportsQueueModal } from '../study/ContentReportsQueueModal';
import confetti from 'canvas-confetti';
import { AdminKnowledgeSourcesTab } from '../knowledge/AdminKnowledgeSourcesTab';
import { AdminGovernanceTab } from '../governance/AdminGovernanceTab';

interface AdminDashboardViewProps {
  onNavigate: (route: string) => void;
}

export const AdminDashboardView: FC<AdminDashboardViewProps> = ({ onNavigate }) => {
  const { user, sessionToken } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>([]);
  const [activeTab, setActiveTab] = useState<'modules' | 'knowledge' | 'governance' | 'educators' | 'users' | 'audit'>('modules');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showModerationModal, setShowModerationModal] = useState(false);

  const fetchAdminData = async () => {
    if (!sessionToken) return;
    try {
      const [usersRes, logsRes] = await Promise.all([
        fetch('/api/v1/admin/users', { headers: { Authorization: `Bearer ${sessionToken}` } }),
        fetch('/api/v1/admin/audit-logs', { headers: { Authorization: `Bearer ${sessionToken}` } }),
      ]);

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData.users || []);
      }
      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setAuditLogs(logsData.auditEvents || []);
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [sessionToken]);

  const handleToggleUserStatus = async (targetUserId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      const res = await fetch('/api/v1/admin/users/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ targetUserId, newStatus }),
      });

      if (res.ok) {
        setStatusMessage(`User status updated to ${newStatus}`);
        await fetchAdminData();
        confetti({ particleCount: 25, spread: 35 });
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-gray-900 text-white">
              <Settings className="w-5 h-5" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900">
              Platform Administration Console
            </h1>
          </div>
          <p className="text-xs text-gray-500">
            Signed in as Platform Administrator &bull; User: <strong className="text-gray-800">{user?.email}</strong>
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
            className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer"
          >
            <span>Preview Pupil Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-950 font-bold text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2 text-xs font-extrabold flex-wrap">
        <button onClick={() => setActiveTab('governance')} className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 ${activeTab === 'governance' ? 'bg-rose-700 text-white' : 'text-gray-600 hover:bg-gray-100'}`}><ShieldCheck className="w-4 h-4" /><span>Quality & Governance</span></button>
        <button
          onClick={() => setActiveTab('knowledge')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 ${
            activeTab === 'knowledge' ? 'bg-indigo-700 text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Trusted Sources</span>
        </button>
        <button
          onClick={() => setActiveTab('modules')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 ${
            activeTab === 'modules' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Platform Modules</span>
        </button>
        <button
          onClick={() => setActiveTab('educators')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 ${
            activeTab === 'educators' ? 'bg-purple-700 text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Educators & Tutors</span>
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 ${
            activeTab === 'users' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Platform Accounts ({users.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 ${
            activeTab === 'audit' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Immutable Audit Trail ({auditLogs.length})</span>
        </button>
      </div>

      {/* Platform Modules Management */}
      {activeTab === 'modules' && (
        <AdminModulesTab sessionToken={sessionToken} />
      )}

      {activeTab === 'knowledge' && (
        <AdminKnowledgeSourcesTab sessionToken={sessionToken} />
      )}

      {activeTab === 'governance' && <AdminGovernanceTab sessionToken={sessionToken} />}

      {/* Educators & Tutors Management */}
      {activeTab === 'educators' && sessionToken && (
        <AdminEducatorsTab sessionToken={sessionToken} />
      )}

      {/* Users Table */}
      {activeTab === 'users' && (
        <div className="bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-extrabold uppercase text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Age Category</th>
                  <th className="py-3.5 px-4">Email Verified</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50/80 transition">
                    <td className="py-3.5 px-4">
                      <span className="font-extrabold text-gray-900 block">{u.firstName} {u.lastName}</span>
                      <span className="text-[11px] text-gray-400">{u.email}</span>
                    </td>
                    <td className="py-3.5 px-4 capitalize font-semibold">{u.primaryRole.replace('_', ' ')}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          u.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : u.status === 'pending_guardian_consent'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 uppercase text-[10px] font-bold text-gray-500">
                      {u.approximateAgeGroup.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3.5 px-4">{u.isEmailVerified ? '✓ Verified' : 'Pending'}</td>
                    <td className="py-3.5 px-4 text-right">
                      {u.primaryRole !== 'administrator' && (
                        <button
                          onClick={() => handleToggleUserStatus(u.id, u.status)}
                          className={`px-3 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                            u.status === 'active'
                              ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Audit Log Stream */}
      {activeTab === 'audit' && (
        <div className="space-y-3">
          {auditLogs.map((log) => (
            <div key={log.id} className="p-4 rounded-2xl bg-white border border-gray-200 shadow-2xs space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-gray-900 flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-gray-100 rounded text-[10px] font-bold uppercase">{log.eventType}</span>
                  <span>Actor: {log.actorRole} ({log.actorUserId})</span>
                </span>
                <span className="text-[11px] text-gray-400">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-gray-500 text-[11px] font-mono">
                Resource: {log.resourceType}:{log.resourceId} &bull; Payload: {JSON.stringify(log.payload)}
              </p>
            </div>
          ))}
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
