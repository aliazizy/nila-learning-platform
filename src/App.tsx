import { useState, useEffect } from 'react';
import { AppView, StudentModel } from './types';
import { loadStudentModel, saveStudentModel } from './data/defaultStudent';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PublicNavbar } from './components/public/PublicNavbar';
import { PublicHomepage } from './components/public/PublicHomepage';
import { CourseCataloguePage } from './components/public/CourseCataloguePage';
import { SafeguardingPage, PrivacyPage, TermsPage, ContactPage } from './components/public/PolicyPages';
import { PublicFooter } from './components/public/PublicFooter';
import { PupilLayout } from './components/layout/PupilLayout';
import { BiologyBrainDashboard } from './components/BiologyBrainDashboard';
import { TeachMeMode } from './components/TeachMeMode';
import { TestMeMode } from './components/TestMeMode';
import { ExamMode } from './components/ExamMode';
import { PracticalMode } from './components/PracticalMode';
import { RescueMode } from './components/RescueMode';
import { ParentDashboardView } from './components/routing/ParentDashboardView';
import { EducatorDashboardView } from './components/routing/EducatorDashboardView';
import { AdminDashboardView } from './components/routing/AdminDashboardView';
import { UnauthorizedView } from './components/routing/UnauthorizedView';
import { NotFoundView } from './components/routing/NotFoundView';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/auth/AuthModal';
import { ParentGuardianPortal } from './components/auth/ParentGuardianPortal';
import { EducatorPortal } from './components/auth/EducatorPortal';
import { PrivacyAndConsentModal } from './components/auth/PrivacyAndConsentModal';

function AppContent() {
  const { user, activeProfile, isLoading } = useAuth();
  const [student, setStudent] = useState<StudentModel>(() => loadStudentModel());
  
  // Routing state (URL pathname synchronization)
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    const path = window.location.pathname;
    return path && path !== '' ? path : '/';
  });

  // Pupil internal view router
  const [pupilView, setPupilView] = useState<AppView>('brain');
  const [pupilNavMetadata, setPupilNavMetadata] = useState<any>(null);

  // Modals state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [isFamilyPortalOpen, setIsFamilyPortalOpen] = useState(false);
  const [isEducatorPortalOpen, setIsEducatorPortalOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);

  // Synchronize browser history (Back / Forward navigation)
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname || '/';
      setCurrentRoute(path);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (route: string, metadata?: any) => {
    if (route.startsWith('/#')) {
      const elementId = route.substring(2);
      if (currentRoute !== '/') {
        window.history.pushState(null, '', '/');
        setCurrentRoute('/');
      }
      setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return;
    }

    if (route === '/login') {
      setAuthModalMode('login');
      setIsAuthModalOpen(true);
      return;
    }
    if (route === '/register') {
      setAuthModalMode('register');
      setIsAuthModalOpen(true);
      return;
    }

    window.history.pushState(null, '', route);
    setCurrentRoute(route);
    if (metadata) {
      setPupilNavMetadata(metadata);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAuthModal = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  // Sync active learner profile if selected
  useEffect(() => {
    if (activeProfile) {
      setStudent((prev) => ({
        ...prev,
        name: activeProfile.displayName,
        examBoard: activeProfile.examBoard,
        tier: activeProfile.tier,
        targetGrade: activeProfile.targetGrade,
        currentGradeEstimate: activeProfile.currentGradeEstimate,
        aiProvider: activeProfile.aiProvider,
        aiModel: activeProfile.aiModel as any,
      }));
    }
  }, [activeProfile]);

  const handleUpdateStudent = (updated: StudentModel) => {
    setStudent(updated);
    saveStudentModel(updated);
  };

  const handlePupilNavigate = (view: AppView, metadata?: any) => {
    setPupilView(view);
    setPupilNavMetadata(metadata || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Route Classification
  const isPupilRoute = currentRoute.startsWith('/pupil');
  const isParentRoute = currentRoute.startsWith('/parent');
  const isEducatorRoute = currentRoute.startsWith('/educator');
  const isAdminRoute = currentRoute.startsWith('/admin');
  const isProtectedRoute = isPupilRoute || isParentRoute || isEducatorRoute || isAdminRoute;
  const isPublicRoute = !isProtectedRoute && currentRoute !== '/unauthorized';

  // Strict Client-Side Route Authorization Guard
  let isAuthorized = true;
  if (isProtectedRoute) {
    if (!user) {
      isAuthorized = false;
    } else if (isAdminRoute && user.primaryRole !== 'administrator') {
      isAuthorized = false;
    } else if (isEducatorRoute && user.primaryRole !== 'educator' && user.primaryRole !== 'administrator') {
      isAuthorized = false;
    } else if (isParentRoute && user.primaryRole !== 'parent_guardian' && user.primaryRole !== 'administrator') {
      isAuthorized = false;
    }
  }

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-gray-900 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      
      {/* ---------------- PUBLIC NAVIGATION (If on public pages) ---------------- */}
      {isPublicRoute && (
        <PublicNavbar
          onNavigate={navigateTo}
          currentRoute={currentRoute}
          onOpenAuth={handleOpenAuthModal}
        />
      )}

      {/* ---------------- MAIN VIEW ROUTER ---------------- */}
      <main className="flex-1">
        {/* Loading State */}
        {isLoading && isProtectedRoute && (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
          </div>
        )}

        {/* Unauthorized State */}
        {(!isLoading && isProtectedRoute && !isAuthorized) || currentRoute === '/unauthorized' ? (
          <UnauthorizedView onNavigate={navigateTo} onOpenAuth={() => handleOpenAuthModal('login')} />
        ) : (
          <>
            {/* Public Routes */}
            {currentRoute === '/' && (
              <PublicHomepage
                onNavigate={navigateTo}
                onOpenAuth={handleOpenAuthModal}
              />
            )}

            {currentRoute === '/courses' && (
              <CourseCataloguePage
                onNavigate={navigateTo}
                onOpenAuth={handleOpenAuthModal}
              />
            )}

            {currentRoute === '/safeguarding' && <SafeguardingPage />}
            {currentRoute === '/privacy' && <PrivacyPage />}
            {currentRoute === '/terms' && <TermsPage />}
            {currentRoute === '/contact' && <ContactPage />}

            {/* ---------------- PUPIL DASHBOARD & STUDY MODES (Wrapped in persistent PupilLayout) ---------------- */}
            {isPupilRoute && isAuthorized && (
              <PupilLayout
                currentView={pupilView}
                onViewChange={handlePupilNavigate}
                student={student}
                onNavigate={navigateTo}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onOpenPrivacy={() => setIsPrivacyModalOpen(true)}
              >
                <div className="pb-10">
                  {pupilView === 'brain' && (
                    <BiologyBrainDashboard
                      student={student}
                      onUpdateStudent={handleUpdateStudent}
                      onNavigate={handlePupilNavigate}
                    />
                  )}

                  {pupilView === 'teach' && (
                    <TeachMeMode
                      student={student}
                      initialTopicId={pupilNavMetadata?.topicId}
                      initialMisconceptionId={pupilNavMetadata?.misconceptionId}
                      onNavigate={handlePupilNavigate}
                      onUpdateStudent={handleUpdateStudent}
                    />
                  )}

                  {pupilView === 'test' && (
                    <TestMeMode
                      student={student}
                      onUpdateStudent={handleUpdateStudent}
                    />
                  )}

                  {pupilView === 'exam' && (
                    <ExamMode
                      student={student}
                      initialTopicId={pupilNavMetadata?.topicId}
                      initialQuestionId={pupilNavMetadata?.questionId}
                      onUpdateStudent={handleUpdateStudent}
                      onNavigate={handlePupilNavigate}
                    />
                  )}

                  {pupilView === 'practical' && (
                    <PracticalMode
                      student={student}
                      onUpdateStudent={handleUpdateStudent}
                    />
                  )}

                  {pupilView === 'rescue' && (
                    <RescueMode
                      student={student}
                      onNavigate={handlePupilNavigate}
                      onUpdateStudent={handleUpdateStudent}
                    />
                  )}
                </div>
              </PupilLayout>
            )}

            {/* ---------------- PARENT / GUARDIAN DASHBOARD ---------------- */}
            {isParentRoute && isAuthorized && (
              <ParentDashboardView onNavigate={navigateTo} />
            )}

            {/* ---------------- EDUCATOR DASHBOARD ---------------- */}
            {isEducatorRoute && isAuthorized && (
              <EducatorDashboardView onNavigate={navigateTo} />
            )}

            {/* ---------------- ADMIN DASHBOARD ---------------- */}
            {isAdminRoute && isAuthorized && (
              <AdminDashboardView onNavigate={navigateTo} />
            )}

            {/* ---------------- 404 NOT FOUND ---------------- */}
            {![
              '/',
              '/courses',
              '/safeguarding',
              '/privacy',
              '/terms',
              '/contact',
              '/pupil/dashboard',
              '/parent/dashboard',
              '/educator/dashboard',
              '/admin/dashboard',
              '/unauthorized',
            ].includes(currentRoute) && !isPupilRoute && !isParentRoute && !isEducatorRoute && !isAdminRoute && (
              <NotFoundView onNavigate={navigateTo} />
            )}
          </>
        )}
      </main>

      {/* ---------------- PUBLIC FOOTER ---------------- */}
      {isPublicRoute && <PublicFooter onNavigate={navigateTo} />}

      {/* ---------------- PARENT / EDUCATOR / ADMIN FOOTER ---------------- */}
      {!isPublicRoute && !isPupilRoute && (
        <footer className="mt-auto border-t border-gray-200 bg-white py-6 text-center text-xs text-gray-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button onClick={() => navigateTo('/')} className="font-extrabold text-gray-800 hover:text-emerald-700 transition cursor-pointer">
                Nila UK
              </button>
              <span>&bull;</span>
              <button onClick={() => navigateTo('/courses')} className="hover:text-gray-900 transition cursor-pointer">
                Courses
              </button>
              <span>&bull;</span>
              <button onClick={() => navigateTo('/safeguarding')} className="hover:text-gray-900 transition cursor-pointer">
                Safeguarding
              </button>
              <span>&bull;</span>
              <button onClick={() => navigateTo('/privacy')} className="hover:text-gray-900 transition cursor-pointer">
                Privacy Notice
              </button>
            </div>
            <div className="text-gray-400 font-normal text-[11px]">
              © {new Date().getFullYear()} Nila Learning Ltd &bull; UK GCSE Science
            </div>
          </div>
        </footer>
      )}

      {/* ---------------- MODALS ---------------- */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        student={student}
        onUpdateStudent={handleUpdateStudent}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authModalMode}
        onNavigate={navigateTo}
      />

      <ParentGuardianPortal
        isOpen={isFamilyPortalOpen}
        onClose={() => setIsFamilyPortalOpen(false)}
      />

      <EducatorPortal
        isOpen={isEducatorPortalOpen}
        onClose={() => setIsEducatorPortalOpen(false)}
      />

      <PrivacyAndConsentModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
