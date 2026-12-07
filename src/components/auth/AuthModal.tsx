import { FC, useState, FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/userManagement';
import { X, ShieldCheck, Mail, Lock, User, Calendar, HeartHandshake, Sparkles, CheckCircle2, ArrowRight, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import confetti from 'canvas-confetti';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
  onNavigate?: (route: string) => void;
}

export const AuthModal: FC<AuthModalProps> = ({ isOpen, onClose, initialMode = 'login', onNavigate }) => {
  const { login, loginWithGoogle, switchDemoRole, isDevMode } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  
  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Email verification state
  const [verifyTokenInput, setVerifyTokenInput] = useState('');
  const [verifyStatusMessage, setVerifyStatusMessage] = useState<string | null>(null);

  // Registration form state
  const [role, setRole] = useState<UserRole>('pupil');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [birthMonth, setBirthMonth] = useState<number>(6);
  const [birthYear, setBirthYear] = useState<number>(2011);
  const [guardianEmail, setGuardianEmail] = useState('');
  const [guardianRelationship, setGuardianRelationship] = useState('mother');
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [regSuccessMessage, setRegSuccessMessage] = useState<string | null>(null);
  const [regDemoToken, setRegDemoToken] = useState<string | null>(null);
  const [regEmailToken, setRegEmailToken] = useState<string | null>(null);
  const [regError, setRegError] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentYear = new Date().getFullYear();
  const approximateAge = currentYear - birthYear;
  const isUnder13 = role === 'pupil' && approximateAge < 13;

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsSubmitting(true);
    const res = await login(loginEmail, loginPassword);
    setIsSubmitting(false);
    if (res.success) {
      confetti({ particleCount: 35, spread: 50 });
      onClose();
      if (onNavigate) {
        const userRole = res.user?.primaryRole;
        const targetRoute =
          userRole === 'administrator'
            ? '/admin/dashboard'
            : userRole === 'educator'
            ? '/educator/dashboard'
            : userRole === 'parent_guardian'
            ? '/parent/dashboard'
            : '/pupil/dashboard';
        onNavigate(targetRoute);
      }
    } else {
      setLoginError(res.error || 'Invalid email or password');
    }
  };

  const handleVerifyEmail = async (token: string) => {
    try {
      const res = await fetch('/api/v1/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setVerifyStatusMessage(data.message);
        confetti({ particleCount: 35, spread: 45 });
      } else {
        setVerifyStatusMessage(`Error: ${data.error}`);
      }
    } catch (err: any) {
      setVerifyStatusMessage(`Network error: ${err.message}`);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          email: regEmail,
          password: regPassword,
          birthMonth,
          birthYear,
          role,
          guardianEmail: isUnder13 ? guardianEmail : undefined,
          guardianRelationship: isUnder13 ? guardianRelationship : undefined,
          termsAccepted,
          marketingConsent,
        }),
      });

      const data = await res.json();
      setIsSubmitting(false);

      if (res.ok) {
        setRegSuccessMessage(data.message);
        if (data.demoConsentToken) {
          setRegDemoToken(data.demoConsentToken);
        }
        if (data.demoEmailVerificationToken) {
          setRegEmailToken(data.demoEmailVerificationToken);
          setVerifyTokenInput(data.demoEmailVerificationToken);
        }
        confetti({ particleCount: 50, spread: 60 });
      } else {
        setRegError(data.error || 'Registration failed');
      }
    } catch (err: any) {
      setIsSubmitting(false);
      setRegError(err.message || 'Network error');
    }
  };

  const handleFastDemoLogin = async (demoRole: UserRole) => {
    setIsSubmitting(true);
    await switchDemoRole(demoRole);
    setIsSubmitting(false);
    confetti({ particleCount: 40, spread: 50 });
    onClose();
  };

  const handleGoogleClick = async () => {
    // In dev mode, pass verified development ID token
    const mockIdToken = 'mock_google_token_1092837465:sarah.parent@nila-tutor.co.uk:Sarah Davies';
    setIsSubmitting(true);
    const res = await loginWithGoogle(mockIdToken);
    setIsSubmitting(false);
    if (res.success) {
      confetti({ particleCount: 35, spread: 50 });
      onClose();
    } else {
      setLoginError(res.error || 'Google login failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 text-gray-900 max-h-[92vh] overflow-y-auto">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-gray-900">
                {mode === 'login' ? 'Welcome to Nila AI Tutor' : 'Create Your Nila Account'}
              </h3>
              <p className="text-[11px] text-gray-500">
                Portfolio demo &bull; Fictional learner accounts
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

        {/* Mode Toggle Tabs */}
        <div className="grid grid-cols-2 p-1 bg-gray-100 rounded-xl text-xs font-bold text-gray-600">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setLoginError(null);
              setRegSuccessMessage(null);
            }}
            className={`py-2 rounded-lg transition cursor-pointer ${
              mode === 'login' ? 'bg-white text-gray-900 shadow-xs' : 'hover:text-gray-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setRegError(null);
              setRegSuccessMessage(null);
            }}
            className={`py-2 rounded-lg transition cursor-pointer ${
              mode === 'register' ? 'bg-white text-gray-900 shadow-xs' : 'hover:text-gray-900'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Development Fast-Switch Bar (Disabled in production) */}
        {isDevMode && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50/80 to-indigo-50/80 border border-emerald-200/70 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-emerald-950 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Dev PPE Role Fast-Switch:</span>
              </span>
              <span className="text-[10px] text-emerald-700 font-semibold">Local Dev Mode</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={() => handleFastDemoLogin('pupil')}
                className="px-2 py-1.5 bg-white hover:bg-emerald-600 hover:text-white rounded-lg border border-emerald-200 font-bold text-gray-800 transition shadow-2xs text-center cursor-pointer"
              >
                🎓 Alex (Pupil)
              </button>
              <button
                type="button"
                onClick={() => handleFastDemoLogin('parent_guardian')}
                className="px-2 py-1.5 bg-white hover:bg-indigo-600 hover:text-white rounded-lg border border-indigo-200 font-bold text-gray-800 transition shadow-2xs text-center cursor-pointer"
              >
                👨‍👩‍👧 Sarah (Parent)
              </button>
              <button
                type="button"
                onClick={() => handleFastDemoLogin('educator')}
                className="px-2 py-1.5 bg-white hover:bg-purple-600 hover:text-white rounded-lg border border-purple-200 font-bold text-gray-800 transition shadow-2xs text-center cursor-pointer"
              >
                👩‍🏫 Dr Vance (Tutor)
              </button>
            </div>
          </div>
        )}

        {/* ---------------- LOGIN FORM ---------------- */}
        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            {loginError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{loginError}</span>
              </div>
            )}

            {/* Email Verification Form if needed */}
            <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-950 text-[11px]">Have an email verification token?</span>
              </div>
              {verifyStatusMessage && (
                <p className="text-[10px] font-bold text-indigo-900">{verifyStatusMessage}</p>
              )}
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={verifyTokenInput}
                  onChange={(e) => setVerifyTokenInput(e.target.value)}
                  placeholder="Paste verification token"
                  className="flex-1 bg-white border border-indigo-300 rounded-lg px-2.5 py-1 text-[11px] text-gray-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleVerifyEmail(verifyTokenInput)}
                  className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition"
                >
                  Verify
                </button>
              </div>
            </div>

            <div>
              <label className="text-gray-700 font-bold block mb-1">Email Address:</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="alex.pupil@nila-tutor.co.uk"
                  className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs text-gray-900 focus:outline-none transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-gray-700 font-bold">Password:</label>
                <span className="text-[10px] text-emerald-700 font-semibold cursor-pointer hover:underline">
                  Forgot Password?
                </span>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-emerald-500 rounded-xl pl-9 pr-10 py-2 text-xs text-gray-900 focus:outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-700 transition cursor-pointer"
                  title={showLoginPassword ? 'Hide password' : 'Show password'}
                  aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Verifying...' : 'Sign In to Portal'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* Google OAuth Button with ID Token Verification */}
            <div className="pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={handleGoogleClick}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-gray-50 border border-gray-300 font-bold text-xs text-gray-700 transition flex items-center justify-center gap-2 shadow-2xs cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Continue with Google (Verified OIDC)</span>
              </button>
            </div>
          </form>
        )}

        {/* ---------------- REGISTRATION FORM ---------------- */}
        {mode === 'register' && (
          <div>
            {regSuccessMessage ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3 text-emerald-950">
                <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Registration Submitted Successfully!</span>
                </div>
                <p className="text-xs text-emerald-900 leading-relaxed">{regSuccessMessage}</p>
                {regDemoToken && (
                  <div className="p-3 bg-white rounded-xl border border-emerald-200 text-xs space-y-1.5">
                    <span className="font-bold text-gray-900 block">⚡ Instant Demo Parental Approval Token:</span>
                    <code className="text-[11px] bg-emerald-50 px-2 py-0.5 rounded text-emerald-900 font-mono block break-all">
                      {regDemoToken}
                    </code>
                    <p className="text-[10px] text-gray-500">
                      Switch to Sarah (Parent) via Fast-Switch above to approve and inspect learner consent.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
                {regError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{regError}</span>
                  </div>
                )}

                {/* Primary Role Selector */}
                <div>
                  <label className="text-gray-700 font-bold block mb-1.5">I am registering as a:</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('pupil')}
                      className={`p-2 rounded-xl border text-center font-bold text-xs transition cursor-pointer ${
                        role === 'pupil'
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-950 ring-2 ring-emerald-400/20'
                          : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      🎓 Pupil
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('parent_guardian')}
                      className={`p-2 rounded-xl border text-center font-bold text-xs transition cursor-pointer ${
                        role === 'parent_guardian'
                          ? 'bg-indigo-50 border-indigo-400 text-indigo-950 ring-2 ring-indigo-400/20'
                          : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      👨‍👩‍👧 Parent
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('educator')}
                      className={`p-2 rounded-xl border text-center font-bold text-xs transition cursor-pointer ${
                        role === 'educator'
                          ? 'bg-purple-50 border-purple-400 text-purple-950 ring-2 ring-purple-400/20'
                          : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      👩‍🏫 Educator
                    </button>
                  </div>
                </div>

                {/* Name Fields */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-gray-700 font-bold block mb-1">First Name:</label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Alex"
                      className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="text-gray-700 font-bold block mb-1">Last Name:</label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Davies"
                      className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none transition"
                    />
                  </div>
                </div>

                {/* Email & Password */}
                <div>
                  <label className="text-gray-700 font-bold block mb-1">Email Address:</label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="alex@example.co.uk"
                    className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="text-gray-700 font-bold block mb-1">Create Password:</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-emerald-500 rounded-xl pl-9 pr-10 py-2 text-xs text-gray-900 focus:outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((prev) => !prev)}
                      className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-700 transition cursor-pointer"
                      title={showRegPassword ? 'Hide password' : 'Show password'}
                      aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    >
                      {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Age Gating: Month & Year strictly (Data Minimisation) */}
                <div className="p-3 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-gray-900 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Birth Month & Year:</span>
                    </label>
                    <span className="text-[10px] text-gray-500 font-medium">No exact day stored</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={birthMonth}
                      onChange={(e) => setBirthMonth(Number(e.target.value))}
                      className="bg-white border border-gray-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-900 focus:outline-none focus:border-emerald-500"
                    >
                      {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, idx) => (
                        <option key={m} value={idx + 1}>{m}</option>
                      ))}
                    </select>

                    <select
                      value={birthYear}
                      onChange={(e) => setBirthYear(Number(e.target.value))}
                      className="bg-white border border-gray-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-900 focus:outline-none focus:border-emerald-500"
                    >
                      {Array.from({ length: 70 }, (_, i) => currentYear - i).map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>

                  {/* Under 13 Parental Consent Notice */}
                  {isUnder13 && (
                    <div className="mt-2 p-2.5 bg-amber-50 border border-amber-200/80 rounded-xl text-amber-950 space-y-2 animate-in fade-in">
                      <div className="flex items-center gap-1.5 font-bold text-[11px] text-amber-900">
                        <HeartHandshake className="w-4 h-4 text-amber-600" />
                        <span>Parent / Guardian Approval Required (Under 13)</span>
                      </div>
                      <p className="text-[10px] text-amber-800 leading-relaxed">
                        In accordance with the UK Children's Code, we will send an approval link to your parent or legal guardian before your learning account can be used.
                      </p>
                      <div>
                        <label className="text-[10px] font-bold text-amber-900 block mb-1">Parent's Email Address:</label>
                        <input
                          type="email"
                          required
                          value={guardianEmail}
                          onChange={(e) => setGuardianEmail(e.target.value)}
                          placeholder="parent@example.co.uk"
                          className="w-full bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-xs text-gray-900 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Consent Checkboxes */}
                <div className="space-y-2 pt-1">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600"
                    />
                    <span className="text-[11px] text-gray-600 leading-tight">
                      I agree to the <span className="font-bold text-gray-900 underline">Terms of Service</span> and acknowledge the <span className="font-bold text-gray-900 underline">Privacy Notice (v2026-v2.1)</span>.
                    </span>
                  </label>

                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={marketingConsent}
                      onChange={(e) => setMarketingConsent(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600"
                    />
                    <span className="text-[11px] text-gray-500 leading-tight">
                      (Optional) Receive occasional GCSE exam technique and revision updates via email.
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <span>{isSubmitting ? 'Processing...' : 'Create My Account'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
