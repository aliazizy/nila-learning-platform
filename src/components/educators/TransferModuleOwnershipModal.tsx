import { FC, useState, useEffect, FormEvent } from 'react';
import { LearningModule } from '../../types/moduleManagement';
import { EducatorSummary } from '../../types/educatorManagement';
import { X, ArrowRightLeft, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface TransferModuleOwnershipModalProps {
  isOpen: boolean;
  onClose: () => void;
  module: LearningModule | null;
  currentEducator: EducatorSummary | null;
  allEducators: EducatorSummary[];
  sessionToken: string;
  onSuccess: () => void;
}

export const TransferModuleOwnershipModal: FC<TransferModuleOwnershipModalProps> = ({
  isOpen,
  onClose,
  module,
  currentEducator,
  allEducators,
  sessionToken,
  onSuccess,
}) => {
  const [targetUserId, setTargetUserId] = useState('platform');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !module || !currentEducator) return null;

  const activeOtherEducators = allEducators.filter(
    (e) => e.user.id !== currentEducator.user.id && e.user.status === 'active'
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await fetch(
        `/api/v1/admin/educators/${currentEducator.user.id}/modules/${module.id}/transfer`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({
            targetUserId,
            reason: reason.trim() || undefined,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to transfer module ownership');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred during module transfer');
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
            <div className="p-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-gray-900">Transfer Module Ownership</h3>
              <p className="text-[11px] text-gray-500">
                Module: &quot;{module.title}&quot;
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
            <label className="text-gray-700 font-bold block mb-1">Transfer Ownership To:</label>
            <select
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none"
            >
              <option value="platform">🏛️ Nila Platform Curriculum Team (Universal)</option>
              {activeOtherEducators.map((edu) => (
                <option key={edu.user.id} value={edu.user.id}>
                  👩‍🏫 {edu.profile.professionalDisplayName} ({edu.user.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-gray-700 font-bold block mb-1">Administrative Reason for Transfer:</label>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Educator departure, curriculum re-alignment, or department handover."
              className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-purple-500 rounded-xl p-3 text-xs text-gray-900 focus:outline-none transition"
            />
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900">
            <strong>Note:</strong> All existing pupil activities and assignment history associated with this module will remain intact under the new owner.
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
              disabled={isSubmitting || !reason.trim()}
              className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Transferring...' : 'Confirm Ownership Transfer'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
