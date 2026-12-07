import { FC, useState } from 'react';
import { AppView, StudentModel } from '../types';
import { useAuth } from '../context/AuthContext';
import { Brain, GraduationCap, BookOpen, PenTool, FlaskConical, LifeBuoy, Settings, ShieldCheck, Users, LogIn, LogOut, ChevronDown, Sparkles } from 'lucide-react';
import { NilaLogo } from './NilaBrand';
import { UserRole } from '../types/userManagement';

interface NavbarProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
  student: StudentModel;
  onNavigate?: (route: string) => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onOpenFamilyPortal: () => void;
  onOpenEducatorPortal: () => void;
  onOpenPrivacy: () => void;
}

export const Navbar: FC<NavbarProps> = ({
  currentView,
  onViewChange,
  student,
  onNavigate,
  onOpenSettings,
  onOpenAuth,
  onOpenFamilyPortal,
  onOpenEducatorPortal,
  onOpenPrivacy,
}) => {
  const { user, switchDemoRole, logout } = useAuth();
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);

  const navItems: { id: AppView; label: string; icon: any; badge?: string }[] = [
    { id: 'brain', label: 'Biology Brain', icon: Brain },
    { id: 'teach', label: 'Teach Me', icon: GraduationCap },
    { id: 'test', label: 'Test Me', icon: BookOpen },
    { id: 'exam', label: 'Exam Mode', icon: PenTool },
    { id: 'practical', label: 'Practical Lab', icon: FlaskConical },
    { id: 'rescue', label: 'Rescue Mode', icon: LifeBuoy, badge: '24h' },
  ];

  const getRoleLabel = (role?: UserRole) => {
    switch (role) {
      case 'parent_guardian':
        return { label: 'Parent / Guardian', icon: '👨‍👩‍👧', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'educator':
        return { label: 'Educator', icon: '👩‍🏫', color: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'administrator':
        return { label: 'Administrator', icon: '⚙️', color: 'bg-gray-100 text-gray-800 border-gray-300' };
      case 'pupil':
      default:
        return { label: 'Pupil (Alex)', icon: '🎓', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
  };

  const currentRoleInfo = getRoleLabel(user?.primaryRole);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200 text-gray-900 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div 
            className="flex items-center cursor-pointer select-none py-1 hover:opacity-90 transition-opacity" 
            onClick={() => onViewChange('brain')}
          >
            <NilaLogo size="md" customMarkSize={30} animated={true} />
          </div>

          {/* Desktop Navigation Items */}
          <nav className="hidden lg:flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              const isRescue = item.id === 'rescue';
              return (
                <button
                  key={item.id}
                  id={`nav-btn-${item.id}`}
                  onClick={() => onViewChange(item.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 ${
                    isActive
                      ? 'bg-gray-900 text-white shadow-sm'
                      : isRescue
                      ? 'text-red-600 hover:text-red-700 hover:bg-red-50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : isRescue ? 'text-red-500' : 'text-gray-500'}`} />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                      isActive 
                        ? 'bg-red-500 text-white' 
                        : 'bg-red-100 text-red-700 border border-red-200'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Student Status Badges & Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* PPE Role Badge & Account Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold transition shadow-2xs cursor-pointer ${currentRoleInfo.color}`}
              >
                <span>{currentRoleInfo.icon}</span>
                <span>{user ? user.firstName : 'Sign In'}</span>
                <ChevronDown className="w-3 h-3 text-gray-400" />
              </button>

              {/* Role & Account Dropdown Menu */}
              {isRoleDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-2xl shadow-xl p-2 z-50 space-y-1 text-xs animate-in fade-in">
                  <div className="px-3 py-2 border-b border-gray-100">
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Signed In User</span>
                    <span className="font-extrabold text-gray-900 block">{user ? `${user.firstName} ${user.lastName}` : 'Guest Session'}</span>
                    <span className="text-[10px] text-gray-500">{user?.email || 'No email attached'}</span>
                  </div>

                  {/* Fast Role Switcher */}
                  <div className="px-2 py-1.5 space-y-1">
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>Switch Demo Account:</span>
                    </span>
                    <div className="grid grid-cols-2 gap-1 text-[11px]">
                      <button
                        onClick={() => {
                          switchDemoRole('pupil');
                          setIsRoleDropdownOpen(false);
                        }}
                        className="p-1.5 text-left rounded-lg hover:bg-emerald-50 text-gray-700 hover:text-emerald-900 font-semibold transition"
                      >
                        🎓 Alex (Pupil)
                      </button>
                      <button
                        onClick={() => {
                          switchDemoRole('parent_guardian');
                          setIsRoleDropdownOpen(false);
                        }}
                        className="p-1.5 text-left rounded-lg hover:bg-indigo-50 text-gray-700 hover:text-indigo-900 font-semibold transition"
                      >
                        👨‍👩‍👧 Sarah (Parent)
                      </button>
                      <button
                        onClick={() => {
                          switchDemoRole('educator');
                          setIsRoleDropdownOpen(false);
                        }}
                        className="p-1.5 text-left rounded-lg hover:bg-purple-50 text-gray-700 hover:text-purple-900 font-semibold transition"
                      >
                        👩‍🏫 Eleanor (Tutor)
                      </button>
                      <button
                        onClick={() => {
                          switchDemoRole('administrator');
                          setIsRoleDropdownOpen(false);
                        }}
                        className="p-1.5 text-left rounded-lg hover:bg-gray-100 text-gray-700 font-semibold transition"
                      >
                        ⚙️ Admin
                      </button>
                    </div>
                  </div>

                  <div className="pt-1 border-t border-gray-100 space-y-0.5">
                    {user?.primaryRole === 'administrator' && (
                      <button
                        onClick={() => {
                          if (onNavigate) onNavigate('/admin/dashboard');
                          setIsRoleDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-gray-100 text-gray-900 font-extrabold flex items-center gap-2 transition cursor-pointer"
                      >
                        <Settings className="w-3.5 h-3.5 text-gray-700" />
                        <span>Platform Admin Console</span>
                      </button>
                    )}

                    {user?.primaryRole === 'parent_guardian' && (
                      <>
                        <button
                          onClick={() => {
                            if (onNavigate) onNavigate('/parent/dashboard');
                            setIsRoleDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-indigo-50 text-indigo-900 font-bold flex items-center gap-2 transition cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Parent Dashboard</span>
                        </button>
                        <button
                          onClick={() => {
                            onOpenFamilyPortal();
                            setIsRoleDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-indigo-50 text-indigo-700 font-medium flex items-center gap-2 transition cursor-pointer text-[11px]"
                        >
                          <span>Family & Learner Hub Modal</span>
                        </button>
                      </>
                    )}

                    {user?.primaryRole === 'educator' && (
                      <>
                        <button
                          onClick={() => {
                            if (onNavigate) onNavigate('/educator/dashboard');
                            setIsRoleDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-purple-50 text-purple-900 font-bold flex items-center gap-2 transition cursor-pointer"
                        >
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>Educator Dashboard</span>
                        </button>
                        <button
                          onClick={() => {
                            onOpenEducatorPortal();
                            setIsRoleDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-purple-50 text-purple-700 font-medium flex items-center gap-2 transition cursor-pointer text-[11px]"
                        >
                          <span>Educator Portal Modal</span>
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => {
                        onOpenPrivacy();
                        setIsRoleDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-gray-50 text-gray-700 font-medium flex items-center gap-2 transition"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>GDPR & Privacy Center</span>
                    </button>

                    <button
                      onClick={() => {
                        onOpenAuth();
                        setIsRoleDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-gray-50 text-gray-700 font-medium flex items-center gap-2 transition"
                    >
                      <LogIn className="w-3.5 h-3.5 text-gray-500" />
                      <span>Register / Sign In</span>
                    </button>

                    <button
                      onClick={() => {
                        logout();
                        setIsRoleDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-rose-50 text-rose-700 font-medium flex items-center gap-2 transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Settings */}
            <button
              id="settings-modal-btn"
              onClick={onOpenSettings}
              className="p-1.5 sm:p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-gray-900 transition border border-gray-200 cursor-pointer"
              title="Exam Settings & Student Profile"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="lg:hidden flex items-center justify-between py-2 border-t border-gray-200 overflow-x-auto gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            const isRescue = item.id === 'rescue';
            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`flex flex-col items-center py-1 px-2 rounded-lg text-[11px] font-medium whitespace-nowrap transition ${
                  isActive 
                    ? 'bg-gray-900 text-white' 
                    : isRescue 
                    ? 'text-red-600 hover:bg-red-50' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 mb-0.5 ${isActive ? 'text-white' : isRescue ? 'text-red-500' : 'text-gray-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
