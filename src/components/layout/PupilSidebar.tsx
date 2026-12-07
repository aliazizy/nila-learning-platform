import React, { FC, useState, useEffect, useCallback } from 'react';
import { AppView, StudentModel } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  Brain,
  GraduationCap,
  BookOpen,
  PenTool,
  FlaskConical,
  LifeBuoy,
  Flame,
  Target,
  Sparkles,
  TrendingUp,
  Settings,
  ShieldCheck,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Layers,
  X,
  Clock,
} from 'lucide-react';
import { NilaLogo, NilaSpark } from '../NilaBrand';
import { fetchPupilSummary } from '../../services/studyService';
import { PupilStudySummary } from '../../types/studyManagement';
import { GCSE_TOPICS } from '../../data/curriculum';

export interface PupilSidebarProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
  student: StudentModel;
  onNavigate?: (route: string) => void;
  onOpenSettings: () => void;
  onOpenPrivacy: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const PupilSidebar: FC<PupilSidebarProps> = ({
  currentView,
  onViewChange,
  student,
  onNavigate,
  onOpenSettings,
  onOpenPrivacy,
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onMobileClose,
}) => {
  const { user, sessionToken, activeProfile, logout } = useAuth();

  const [summary, setSummary] = useState<PupilStudySummary | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);

  // Load pupil statistics from authenticated learner-scoped analytics endpoint
  const loadSummary = useCallback(async () => {
    if (!activeProfile?.id || !sessionToken) {
      setSummary(null);
      return;
    }
    setIsLoadingSummary(true);
    try {
      const { summary: data } = await fetchPupilSummary(activeProfile.id, sessionToken);
      if (data) {
        setSummary(data);
      }
    } catch (err) {
      console.warn('Could not fetch pupil summary for sidebar:', err);
    } finally {
      setIsLoadingSummary(false);
    }
  }, [activeProfile?.id, sessionToken]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  // Main Navigation links
  const navItems: { id: AppView; label: string; icon: any; badge?: string }[] = [
    { id: 'brain', label: 'Biology Brain', icon: Brain },
    { id: 'teach', label: 'Teach Me', icon: GraduationCap },
    { id: 'test', label: 'Test Me', icon: BookOpen },
    { id: 'exam', label: 'Exam Mode', icon: PenTool },
    { id: 'practical', label: 'Practical Lab', icon: FlaskConical },
    { id: 'rescue', label: 'Rescue Mode', icon: LifeBuoy, badge: '24h' },
  ];

  // Derived real values
  const pupilName = activeProfile?.displayName || activeProfile?.name || user?.firstName || student.name || 'Pupil';
  const examBoard = student.examBoard || activeProfile?.examBoard || 'AQA';
  const tier = student.tier || activeProfile?.tier || 'Higher';
  const predictedGrade = student.currentGradeEstimate !== undefined ? student.currentGradeEstimate : undefined;
  const targetGrade = student.targetGrade !== undefined ? student.targetGrade : undefined;
  const studyStreak = student.studyStreakDays !== undefined ? student.studyStreakDays : undefined;

  // Calculate overall mastery
  const masteryValues = Object.values(student.topicMastery || {}) as number[];
  const avgMastery = masteryValues.length > 0
    ? Math.round(masteryValues.reduce((a, b) => a + b, 0) / masteryValues.length)
    : undefined;

  const dueCount = summary?.cardsDueToday ?? student.spacedCards?.filter((c) => new Date(c.nextReviewDue) <= new Date()).length ?? 0;

  const handleNavClick = (view: AppView) => {
    onViewChange(view);
    if (onMobileClose) {
      onMobileClose();
    }
  };

  return (
    <aside
      id="pupil-sidebar"
      aria-label="Pupil sidebar"
      className={`bg-white border-r border-slate-200/90 flex flex-col justify-between transition-all duration-250 ease-in-out select-none ${
        isCollapsed ? 'w-20' : 'w-72'
      } h-full min-h-screen z-30`}
    >
      {/* Top Section: Header, Identity & Progress */}
      <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        
        {/* Brand Header */}
        <div className={`p-4 border-b border-slate-100 flex items-center justify-between gap-2 ${isCollapsed ? 'px-3 justify-center' : 'px-5'}`}>
          <button
            type="button"
            onClick={() => handleNavClick('brain')}
            className="flex items-center gap-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 rounded-xl transition"
            aria-label="Nila Learning Home"
          >
            {isCollapsed ? (
              <NilaSpark size={28} fill="#059669" className="animate-pulse" />
            ) : (
              <NilaLogo size="sm" customMarkSize={28} animated={true} />
            )}
          </button>

          {/* Desktop/Tablet Collapse Toggle */}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition focus:outline-none focus:ring-2 focus:ring-emerald-500"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}

          {/* Mobile Close Button */}
          {onMobileClose && (
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close navigation drawer"
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Identity & Course Section */}
        {!isCollapsed ? (
          <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative flex-shrink-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white font-bold text-sm flex items-center justify-center shadow-xs">
                    {pupilName.charAt(0).toUpperCase()}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-bold text-slate-900 text-sm truncate" title={pupilName}>
                      {pupilName}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      Pupil
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium truncate">
                      {tier} Tier
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-slate-700 font-semibold truncate">
                <BookOpen className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span className="truncate">{examBoard} GCSE Biology</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-100 flex-shrink-0">
                Active
              </span>
            </div>
          </div>
        ) : (
          <div className="py-3 flex flex-col items-center border-b border-slate-100">
            <div className="relative">
              <div
                className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white font-bold text-sm flex items-center justify-center shadow-xs"
                title={`${pupilName} • ${examBoard} GCSE Biology (${tier})`}
              >
                {pupilName.charAt(0).toUpperCase()}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
            </div>
          </div>
        )}

        {/* Progress Summary Cards */}
        {!isCollapsed ? (
          <div className="px-5 py-3 border-b border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 tracking-wider uppercase">
              <span>Progress Stats</span>
              {isLoadingSummary && (
                <span className="text-[10px] text-emerald-600 lowercase animate-pulse">updating...</span>
              )}
            </div>

            {/* Compact 2x2 Grid for Core Metrics */}
            <div className="grid grid-cols-2 gap-2">
              {/* Predicted Grade */}
              <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-tight flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-emerald-600" />
                  <span>Predicted</span>
                </span>
                <span className="text-lg font-black text-emerald-700 font-mono mt-0.5">
                  {predictedGrade !== undefined ? (
                    <>
                      Gr {Math.floor(predictedGrade)}
                      <span className="text-xs font-semibold text-emerald-600">.{Math.round((predictedGrade % 1) * 10)}</span>
                    </>
                  ) : (
                    '—'
                  )}
                </span>
              </div>

              {/* Target Grade */}
              <div className="p-2.5 rounded-xl bg-violet-50/80 border border-violet-200/80 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-violet-800 uppercase tracking-tight flex items-center gap-1">
                  <Target className="w-3 h-3 text-violet-600" />
                  <span>Target</span>
                </span>
                <span className="text-lg font-black text-violet-700 font-mono mt-0.5">
                  {targetGrade !== undefined ? `Gr ${targetGrade}` : '—'}
                </span>
              </div>

              {/* Study Streak */}
              <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-tight flex items-center gap-1">
                  <Flame className="w-3 h-3 text-amber-600 fill-amber-500" />
                  <span>Streak</span>
                </span>
                <span className="text-lg font-black text-amber-700 font-mono mt-0.5">
                  {studyStreak !== undefined ? `${studyStreak}d` : '—'}
                </span>
              </div>

              {/* Cards Due */}
              <div className="p-2.5 rounded-xl bg-indigo-50/80 border border-indigo-200/80 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-indigo-800 uppercase tracking-tight flex items-center gap-1">
                  <Layers className="w-3 h-3 text-indigo-600" />
                  <span>Cards Due</span>
                </span>
                <span className="text-lg font-black text-indigo-700 font-mono mt-0.5">
                  {dueCount !== undefined ? `${dueCount}` : '0'}
                </span>
              </div>
            </div>

            {/* Overall Mastery Pill */}
            {avgMastery !== undefined && (
              <div className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs flex items-center justify-between text-slate-700">
                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>Curriculum Mastery</span>
                </span>
                <span className="font-bold font-mono text-emerald-700">{avgMastery}%</span>
              </div>
            )}
          </div>
        ) : (
          <div className="py-2.5 px-2 flex flex-col items-center gap-2 border-b border-slate-100">
            <div
              className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold font-mono text-center w-12"
              title={`Predicted Grade: Gr ${predictedGrade ?? '—'}`}
            >
              Gr {predictedGrade !== undefined ? Math.round(predictedGrade) : '—'}
            </div>
            <div
              className="p-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold font-mono text-center w-12 flex items-center justify-center gap-0.5"
              title={`Study Streak: ${studyStreak ?? 0} days`}
            >
              <Flame className="w-3 h-3 fill-amber-500 text-amber-500" />
              <span>{studyStreak ?? 0}d</span>
            </div>
          </div>
        )}

        {/* Main Navigation Section */}
        <nav aria-label="Pupil navigation" className="p-3 space-y-1">
          {!isCollapsed && (
            <span className="px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Study Modes
            </span>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            const isRescue = item.id === 'rescue';

            return (
              <button
                key={item.id}
                id={`sidebar-nav-${item.id}`}
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 relative focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  isActive
                    ? 'bg-slate-900 text-white font-bold shadow-xs'
                    : isRescue
                    ? 'text-rose-600 hover:text-rose-700 hover:bg-rose-50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`w-4 h-4 flex-shrink-0 ${
                    isActive ? 'text-white' : isRescue ? 'text-rose-500' : 'text-slate-500'
                  }`}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
                {!isCollapsed && item.badge && (
                  <span
                    className={`ml-auto text-[10px] font-bold px-1.5 py-0.2 rounded ${
                      isActive ? 'bg-rose-500 text-white' : 'bg-rose-100 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {isCollapsed && item.badge && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section: Secondary Actions */}
      <div className="p-3 border-t border-slate-100 space-y-1 bg-slate-50/40">
        {!isCollapsed && (
          <span className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Account & Help
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            if (onMobileClose) onMobileClose();
          }}
          title={isCollapsed ? 'Exam Settings & Profile' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
            isCollapsed ? 'justify-center px-0' : ''
          }`}
        >
          <Settings className="w-4 h-4 text-slate-500 flex-shrink-0" />
          {!isCollapsed && <span className="truncate">Settings</span>}
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenPrivacy();
            if (onMobileClose) onMobileClose();
          }}
          title={isCollapsed ? 'Privacy & Consent' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
            isCollapsed ? 'justify-center px-0' : ''
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-slate-500 flex-shrink-0" />
          {!isCollapsed && <span className="truncate">Privacy</span>}
        </button>

        <button
          type="button"
          onClick={() => {
            if (onNavigate) onNavigate('/contact');
            if (onMobileClose) onMobileClose();
          }}
          title={isCollapsed ? 'Help & Support' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
            isCollapsed ? 'justify-center px-0' : ''
          }`}
        >
          <HelpCircle className="w-4 h-4 text-slate-500 flex-shrink-0" />
          {!isCollapsed && <span className="truncate">Help</span>}
        </button>

        <button
          type="button"
          onClick={() => {
            logout();
            if (onMobileClose) onMobileClose();
          }}
          title={isCollapsed ? 'Sign Out' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition focus:outline-none focus:ring-2 focus:ring-rose-500 ${
            isCollapsed ? 'justify-center px-0' : ''
          }`}
        >
          <LogOut className="w-4 h-4 text-rose-500 flex-shrink-0" />
          {!isCollapsed && <span className="truncate">Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};
