import React, { FC, useState, useEffect, useCallback } from 'react';
import { AppView, StudentModel } from '../../types';
import { PupilSidebar } from './PupilSidebar';
import { Menu, Settings, X, Sparkles } from 'lucide-react';
import { NilaLogo, NilaSpark } from '../NilaBrand';
import { useAuth } from '../../context/AuthContext';

export interface PupilLayoutProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
  student: StudentModel;
  onNavigate?: (route: string) => void;
  onOpenSettings: () => void;
  onOpenPrivacy: () => void;
  children: React.ReactNode;
}

export const PupilLayout: FC<PupilLayoutProps> = ({
  currentView,
  onViewChange,
  student,
  onNavigate,
  onOpenSettings,
  onOpenPrivacy,
  children,
}) => {
  const { user, activeProfile } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Close mobile drawer on Escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileDrawerOpen) {
        setIsMobileDrawerOpen(false);
      }
    },
    [isMobileDrawerOpen]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (isMobileDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileDrawerOpen]);

  const getViewTitle = (view: AppView) => {
    switch (view) {
      case 'brain':
        return 'Biology Brain';
      case 'teach':
        return 'Teach Me';
      case 'test':
        return 'Test Me';
      case 'exam':
        return 'Exam Mode';
      case 'practical':
        return 'Practical Lab';
      case 'rescue':
        return 'Rescue Mode';
      default:
        return 'Learning Dashboard';
    }
  };

  const pupilName = activeProfile?.displayName || activeProfile?.name || user?.firstName || student.name || 'Pupil';

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-gray-900 flex flex-col md:flex-row font-sans">
      
      {/* ---------------- MOBILE TOP HEADER (< md screens) ---------------- */}
      <header className="md:hidden sticky top-0 z-30 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div
            className="cursor-pointer flex items-center gap-1.5"
            onClick={() => onViewChange('brain')}
          >
            <NilaSpark size={22} fill="#059669" className="animate-pulse" />
            <span className="font-extrabold text-sm text-gray-900 tracking-tight">Nila</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold truncate max-w-[140px]">
            {getViewTitle(currentView)}
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ---------------- MOBILE OFF-CANVAS DRAWER ---------------- */}
      {isMobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-fade-in"
            onClick={() => setIsMobileDrawerOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white shadow-2xl z-50 animate-slide-in">
            <PupilSidebar
              currentView={currentView}
              onViewChange={onViewChange}
              student={student}
              onNavigate={onNavigate}
              onOpenSettings={onOpenSettings}
              onOpenPrivacy={onOpenPrivacy}
              isCollapsed={false}
              isMobileOpen={isMobileDrawerOpen}
              onMobileClose={() => setIsMobileDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* ---------------- DESKTOP & TABLET PERSISTENT SIDEBAR ---------------- */}
      <div className="hidden md:block sticky top-0 h-screen flex-shrink-0 z-20">
        <PupilSidebar
          currentView={currentView}
          onViewChange={onViewChange}
          student={student}
          onNavigate={onNavigate}
          onOpenSettings={onOpenSettings}
          onOpenPrivacy={onOpenPrivacy}
          isCollapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        />
      </div>

      {/* ---------------- MAIN CONTENT AREA ---------------- */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        {children}
      </main>
    </div>
  );
};
