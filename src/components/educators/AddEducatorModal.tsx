import { FC, useState, FormEvent } from 'react';
import { EducatorType, QualificationStatus, SafeguardingStatus } from '../../types/educatorManagement';
import { X, UserCheck, Mail, Phone, BookOpen, ShieldCheck, GraduationCap, FileText, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

interface AddEducatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionToken: string;
  onSuccess: () => void;
}

export const AddEducatorModal: FC<AddEducatorModalProps> = ({ isOpen, onClose, sessionToken, onSuccess }) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [professionalDisplayName, setProfessionalDisplayName] = useState('');
  const [educatorType, setEducatorType] = useState<EducatorType>('teacher');
  const [subjects, setSubjects] = useState<string[]>(['Biology']);
  const [examBoards, setExamBoards] = useState<string[]>(['AQA']);
  const [qualificationSummary, setQualificationSummary] = useState('');
  const [qualificationStatus, setQualificationStatus] = useState<QualificationStatus>('in_review');
  const [safeguardingStatus, setSafeguardingStatus] = useState<SafeguardingStatus>('in_review');
  const [safeguardingDbsReference, setSafeguardingDbsReference] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [expiresInDays, setExpiresInDays] = useState(14);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ message: string; devToken?: string } | null>(null);

  if (!isOpen) return null;

  const availableSubjects = ['Biology', 'Chemistry', 'Physics', 'Combined Science', 'Maths'];
  const availableExamBoards = ['AQA', 'Edexcel', 'OCR', 'WJEC / Eduqas'];

  const toggleSubject = (s: string) => {
    setSubjects((prev) => (prev.includes(s) ? prev.filter((item) => item !== s) : [...prev, s]));
  };

  const toggleExamBoard = (b: string) => {
    setExamBoards((prev) => (prev.includes(b) ? prev.filter((item) => item !== b) : [...prev, b]));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/v1/admin/educators', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phoneNumber: phoneNumber || undefined,
          professionalDisplayName: professionalDisplayName || `${firstName} ${lastName}`,
          educatorType,
          subjects,
          examBoards,
          qualificationSummary,
          qualificationStatus,
          safeguardingStatus,
          safeguardingDbsReference: safeguardingDbsReference || undefined,
          internalNotes: internalNotes || undefined,
          expiresInDays,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to invite educator');
      }

      confetti({ particleCount: 30, spread: 60 });
      setSuccessInfo({
        message: data.message,
        devToken: data.devInvitationToken,
      });
      onSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-6 text-gray-900 max-h-[92vh] overflow-y-auto">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-50 text-purple-700 border border-purple-200">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-gray-900">
                Invite New Educator or Tutor
              </h3>
              <p className="text-[11px] text-gray-500">
                Dispatches a single-use invitation token • Server derives educator role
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

        {successInfo ? (
          <div className="space-y-4 py-4 text-center">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 text-sm">Educator Account Created!</h4>
              <p className="text-xs text-gray-600 mt-1">{successInfo.message}</p>
            </div>

            {successInfo.devToken && (
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-left text-xs space-y-1">
                <span className="font-bold text-purple-950 text-[11px] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  <span>Dev Single-Use Invitation Token:</span>
                </span>
                <p className="font-mono text-[11px] bg-white p-2 rounded border border-purple-300 select-all break-all">
                  {successInfo.devToken}
                </p>
                <p className="text-[10px] text-purple-700">
                  (Shown only in development mode. In production, this is emailed as an encrypted activation link).
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-gray-900 text-white rounded-xl text-xs font-bold hover:bg-gray-800 transition cursor-pointer"
            >
              Done & Return to Console
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Personal Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-gray-700 font-bold block mb-1">First Name *</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Eleanor"
                  className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-purple-500 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none transition"
                />
              </div>
              <div>
                <label className="text-gray-700 font-bold block mb-1">Last Name *</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Vance"
                  className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-purple-500 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none transition"
                />
              </div>
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-gray-700 font-bold block mb-1">Email Address *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="eleanor.educator@school.co.uk"
                    className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-purple-500 rounded-xl pl-9 pr-3 py-2 text-xs text-gray-900 focus:outline-none transition"
                  />
                </div>
              </div>
              <div>
                <label className="text-gray-700 font-bold block mb-1">Phone Number (Optional)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+44 7700 900123"
                    className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-purple-500 rounded-xl pl-9 pr-3 py-2 text-xs text-gray-900 focus:outline-none transition"
                  />
                </div>
              </div>
            </div>

            {/* Display Name & Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-gray-700 font-bold block mb-1">Professional Display Name</label>
                <input
                  type="text"
                  value={professionalDisplayName}
                  onChange={(e) => setProfessionalDisplayName(e.target.value)}
                  placeholder="Dr. Eleanor Vance, PhD"
                  className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-purple-500 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none transition"
                />
              </div>
              <div>
                <label className="text-gray-700 font-bold block mb-1">Educator Type *</label>
                <select
                  value={educatorType}
                  onChange={(e) => setEducatorType(e.target.value as EducatorType)}
                  className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-purple-500 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none transition"
                >
                  <option value="teacher">Qualified School Teacher (QTS)</option>
                  <option value="private_tutor">Private Tutor</option>
                  <option value="subject_specialist">Subject Specialist</option>
                  <option value="teaching_assistant">Teaching Assistant</option>
                </select>
              </div>
            </div>

            {/* Subjects Taught */}
            <div>
              <label className="text-gray-700 font-bold block mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                <span>Subjects Taught:</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {availableSubjects.map((s) => {
                  const active = subjects.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSubject(s)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-purple-50 text-purple-900 border-purple-300 ring-2 ring-purple-200'
                          : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {s} {active ? '✓' : '+'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Exam Boards */}
            <div>
              <label className="text-gray-700 font-bold block mb-1.5">Exam Boards Covered:</label>
              <div className="flex flex-wrap gap-1.5">
                {availableExamBoards.map((b) => {
                  const active = examBoards.includes(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => toggleExamBoard(b)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-300 ring-2 ring-emerald-200'
                          : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {b} {active ? '✓' : '+'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Qualifications & Safeguarding Reviews */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-gray-50 rounded-2xl border border-gray-200">
              <div>
                <label className="text-gray-800 font-bold block mb-1 flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5 text-purple-600" />
                  <span>Qualification Review Status:</span>
                </label>
                <select
                  value={qualificationStatus}
                  onChange={(e) => setQualificationStatus(e.target.value as QualificationStatus)}
                  className="w-full bg-white border border-gray-300 rounded-xl px-2.5 py-1.5 text-xs text-gray-900 focus:outline-none"
                >
                  <option value="unreviewed">Unreviewed</option>
                  <option value="in_review">In Review</option>
                  <option value="verified">Verified (Degrees/Certificates On File)</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="text-gray-800 font-bold block mb-1 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Safeguarding / DBS Status:</span>
                </label>
                <select
                  value={safeguardingStatus}
                  onChange={(e) => setSafeguardingStatus(e.target.value as SafeguardingStatus)}
                  className="w-full bg-white border border-gray-300 rounded-xl px-2.5 py-1.5 text-xs text-gray-900 focus:outline-none"
                >
                  <option value="unreviewed">Unreviewed</option>
                  <option value="in_review">In Review</option>
                  <option value="approved">Approved (Enhanced DBS Confirmed)</option>
                  <option value="rejected">Rejected</option>
                  <option value="expired">Expired</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-gray-700 font-bold block mb-1">DBS Certificate Reference (Optional)</label>
                <input
                  type="text"
                  value={safeguardingDbsReference}
                  onChange={(e) => setSafeguardingDbsReference(e.target.value)}
                  placeholder="DBS-ENH-2026-XXXXX"
                  className="w-full bg-white border border-gray-300 rounded-xl px-3 py-1.5 text-xs text-gray-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Qualifications Summary */}
            <div>
              <label className="text-gray-700 font-bold block mb-1">Qualification Summary:</label>
              <textarea
                rows={2}
                value={qualificationSummary}
                onChange={(e) => setQualificationSummary(e.target.value)}
                placeholder="e.g. BSc Biology (Imperial College), PGCE Secondary Science, 4 years GCSE classroom experience."
                className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-purple-500 rounded-xl p-3 text-xs text-gray-900 focus:outline-none transition"
              />
            </div>

            {/* Internal Admin Notes */}
            <div>
              <label className="text-gray-700 font-bold block mb-1 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-gray-500" />
                <span>Internal Administrator Notes (Restricted):</span>
              </label>
              <textarea
                rows={2}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Confidential notes for administrators only (never exposed to educator)."
                className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-purple-500 rounded-xl p-3 text-xs text-gray-900 focus:outline-none transition"
              />
            </div>

            {/* Expiry Duration */}
            <div>
              <label className="text-gray-700 font-bold block mb-1">Invitation Link Expiry:</label>
              <select
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(Number(e.target.value))}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none"
              >
                <option value={7}>7 Days</option>
                <option value={14}>14 Days (Standard)</option>
                <option value={30}>30 Days</option>
              </select>
            </div>

            {/* Submit Actions */}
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
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                <span>{isSubmitting ? 'Dispatching Invitation...' : 'Send Educator Invitation'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
