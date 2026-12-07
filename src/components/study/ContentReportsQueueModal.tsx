import React, { useState, useEffect } from 'react';
import {
  X,
  Flag,
  CheckCircle,
  AlertTriangle,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { ContentReport } from '../../types/studyManagement';

interface ContentReportsQueueModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ContentReportsQueueModal: React.FC<ContentReportsQueueModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('pending');
  const [resolvingReportId, setResolvingReportId] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchReports = async () => {
    setIsLoading(true);
    try {
      const url = selectedStatus
        ? `/api/v1/study-materials/reports?status=${selectedStatus}`
        : '/api/v1/study-materials/reports';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch (err) {
      console.error('Error fetching reports:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchReports();
    }
  }, [isOpen, selectedStatus]);

  const handleResolve = async (reportId: string, status: 'resolved' | 'dismissed') => {
    try {
      const res = await fetch(`/api/v1/study-materials/reports/${reportId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          resolutionNotes,
        }),
      });

      if (res.ok) {
        setResolvingReportId(null);
        setResolutionNotes('');
        fetchReports();
      }
    } catch (err) {
      console.error('Error resolving report:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full p-6 shadow-2xl space-y-6 text-slate-100 max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3 text-rose-400">
            <div className="p-2.5 rounded-2xl bg-rose-500/20 border border-rose-500/30">
              <Flag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Study Content Moderation Queue</h3>
              <p className="text-xs text-slate-400">
                Review pupil feedback, scientific accuracy flags, and editorial corrections.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3 text-xs">
          {['pending', 'resolved', 'dismissed'].map((st) => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              className={`px-3.5 py-1.5 rounded-xl font-bold capitalize transition ${
                selectedStatus === st
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {st} ({reports.length})
            </button>
          ))}
        </div>

        {/* Reports List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {isLoading ? (
            <div className="py-16 text-center space-y-2">
              <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400">Loading moderation queue...</p>
            </div>
          ) : reports.length === 0 ? (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <ShieldCheck className="w-10 h-10 text-emerald-400 mx-auto" />
              <p className="font-bold text-sm text-white">No reports currently in this queue</p>
              <p className="text-xs">All pupil study reports have been reviewed.</p>
            </div>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-slate-800/50 border border-slate-800 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold uppercase text-[10px]">
                        {r.reason.replace(/_/g, ' ')}
                      </span>
                      <span className="text-slate-400 font-medium capitalize">
                        Item: {r.itemType} • {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-slate-200 font-medium">{r.details || 'No additional details provided.'}</p>
                    <p className="text-[10px] text-slate-500 mt-1 font-mono">
                      Module: {r.moduleId} | Item ID: {r.itemId}
                    </p>
                  </div>

                  {r.status === 'pending' && (
                    <button
                      onClick={() => setResolvingReportId(r.id)}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl transition flex-shrink-0"
                    >
                      Moderate
                    </button>
                  )}
                </div>

                {/* Resolution input drawer */}
                {resolvingReportId === r.id && (
                  <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-700 space-y-2">
                    <label className="block text-[11px] font-bold text-slate-400">
                      Educator Resolution Notes:
                    </label>
                    <input
                      type="text"
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="e.g. Verified answer against AQA spec and updated formula..."
                      className="w-full text-xs border border-slate-700 rounded-xl p-2 bg-slate-800 text-white"
                    />
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        onClick={() => setResolvingReportId(null)}
                        className="px-3 py-1 bg-slate-800 text-slate-300 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleResolve(r.id, 'dismissed')}
                        className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold rounded-lg"
                      >
                        Dismiss
                      </button>
                      <button
                        onClick={() => handleResolve(r.id, 'resolved')}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg"
                      >
                        Resolve & Mark Fixed
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
