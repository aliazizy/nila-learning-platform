import { FC, useState, FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ShieldCheck, Download, Trash2, CheckCircle2, Lock, FileText, AlertTriangle, ShieldAlert } from 'lucide-react';
import confetti from 'canvas-confetti';

interface PrivacyAndConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyAndConsentModal: FC<PrivacyAndConsentModalProps> = ({ isOpen, onClose }) => {
  const { user, sessionToken } = useAuth();
  const [dsrType, setDsrType] = useState<'access_export' | 'erasure'>('access_export');
  const [dsrReason, setDsrReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dsrResult, setDsrResult] = useState<string | null>(null);

  if (!isOpen || !user) return null;

  const handleSubmitDsr = async (e: FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;

    setIsSubmitting(true);
    setDsrResult(null);

    try {
      const res = await fetch('/api/v1/privacy/data-subject-request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          requestType: dsrType,
          reason: dsrReason.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setDsrResult(data.message);
        setDsrReason('');
        confetti({ particleCount: 30, spread: 40 });
      } else {
        setDsrResult(`Error: ${data.error || 'Failed to submit request'}`);
      }
    } catch (err: any) {
      setDsrResult(`Network error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-6 text-gray-900 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">Privacy, GDPR & Consent Center</h2>
              <p className="text-xs text-gray-500">
                Exercise your data protection rights under the UK GDPR & Data Protection Act 2018.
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

        {/* AI Privacy & Safeguarding Shield Card */}
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 text-emerald-950 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-emerald-900">
            <Lock className="w-4 h-4 text-emerald-600" />
            <span>Zero AI Model Training on Student Data Guarantee</span>
          </div>
          <p className="text-[11px] leading-relaxed text-emerald-800">
            Your tutoring conversations, voice prompts, and assessment answers are strictly segregated and anonymised. Nila never sells student data or trains public AI models on children's personal educational logs.
          </p>
        </div>

        {/* User Privacy Status Details */}
        <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2 text-xs">
          <h3 className="font-extrabold text-gray-900 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-emerald-600" />
            <span>Policy Acceptance & Consent History</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-[11px]">
            <div>
              <span className="text-gray-500 block">Accepted Policy:</span>
              <span className="font-bold text-gray-800">{user.privacyPolicyVersion || '2026-v2.1'}</span>
            </div>
            <div>
              <span className="text-gray-500 block">Age Category:</span>
              <span className="font-bold text-gray-800">{user.approximateAgeGroup.replace(/_/g, ' ').toUpperCase()}</span>
            </div>
            <div>
              <span className="text-gray-500 block">Marketing Consent:</span>
              <span className="font-bold text-gray-800">{user.marketingConsent ? 'Opted-In' : 'Opted-Out (Default)'}</span>
            </div>
          </div>
        </div>

        {/* Self-Service Data Subject Request Form (DSR) */}
        <form onSubmit={handleSubmitDsr} className="p-5 rounded-2xl bg-gray-50 border border-gray-200 space-y-4">
          <div className="flex items-center gap-2 text-xs font-extrabold text-gray-900">
            <Download className="w-4 h-4 text-indigo-600" />
            <span>Submit a GDPR Data Subject Request (DSR)</span>
          </div>

          {dsrResult && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-950 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{dsrResult}</span>
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-[11px] font-bold text-gray-700 block mb-1">Request Type:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDsrType('access_export')}
                  className={`p-2.5 rounded-xl border font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
                    dsrType === 'access_export'
                      ? 'bg-indigo-50 border-indigo-400 text-indigo-950 ring-2 ring-indigo-400/20'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export My Personal Data (Portability)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDsrType('erasure')}
                  className={`p-2.5 rounded-xl border font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
                    dsrType === 'erasure'
                      ? 'bg-rose-50 border-rose-400 text-rose-950 ring-2 ring-rose-400/20'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Request Account Erasure (Right to be Forgotten)</span>
                </button>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-gray-700 block mb-1">Optional Reason or Context:</label>
              <textarea
                rows={2}
                value={dsrReason}
                onChange={(e) => setDsrReason(e.target.value)}
                placeholder="e.g. Exporting my full revision notes and question records for school review."
                className="w-full bg-white border border-gray-300 rounded-xl p-3 text-xs text-gray-900 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting...' : 'Submit GDPR Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
