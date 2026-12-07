import { FC, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { NilaLogo } from '../NilaBrand';
import { Menu, X, ArrowRight, Sparkles, Shield, User, ChevronRight } from 'lucide-react';

interface PublicNavbarProps {
  onNavigate: (route: string) => void;
  currentRoute: string;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

export const PublicNavbar: FC<PublicNavbarProps> = ({ onNavigate, currentRoute, onOpenAuth }) => {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getDashboardRouteForRole = () => {
    if (!user) return '/pupil/dashboard';
    switch (user.primaryRole) {
      case 'parent_guardian':
        return '/parent/dashboard';
      case 'educator':
        return '/educator/dashboard';
      case 'administrator':
        return '/admin/dashboard';
      case 'pupil':
      default:
        return '/pupil/dashboard';
    }
  };

  const navLinks = [
    { label: 'Home', route: '/' },
    { label: 'Courses', route: '/courses' },
    { label: 'How It Works', route: '/#how-it-works' },
    { label: 'For Parents', route: '/#for-parents' },
    { label: 'For Educators', route: '/#for-educators' },
    { label: 'Safeguarding', route: '/safeguarding' },
  ];

  const handleLinkClick = (route: string) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-200 text-gray-900 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          
          {/* Brand Logo */}
          <div
            onClick={() => handleLinkClick('/')}
            className="cursor-pointer flex items-center select-none"
          >
            <NilaLogo size="md" customMarkSize={32} animated={true} />
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-gray-600">
            {navLinks.map((link) => {
              const isActive = currentRoute === link.route;
              return (
                <button
                  key={link.route}
                  onClick={() => handleLinkClick(link.route)}
                  className={`hover:text-emerald-700 transition cursor-pointer ${
                    isActive ? 'text-emerald-700 font-extrabold' : ''
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Auth Actions / Dashboard Redirection */}
          <div className="hidden sm:flex items-center gap-3">
            {user ? (
              <button
                onClick={() => onNavigate(getDashboardRouteForRole())}
                className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs transition shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <span>Go to Dashboard ({user.firstName})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => onOpenAuth('login')}
                  className="px-3.5 py-2 rounded-xl text-gray-700 hover:text-gray-900 font-bold text-xs hover:bg-gray-100 transition cursor-pointer"
                >
                  Log In
                </button>
                <button
                  onClick={() => onOpenAuth('register')}
                  className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Start Learning</span>
                  <Sparkles className="w-3 h-3 text-emerald-400" />
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white px-4 pt-3 pb-6 space-y-3 shadow-xl animate-in slide-in-from-top-2 duration-150">
          <div className="space-y-1">
            {navLinks.map((link) => (
              <button
                key={link.route}
                onClick={() => handleLinkClick(link.route)}
                className="w-full text-left py-2.5 px-3 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100 transition flex items-center justify-between"
              >
                <span>{link.label}</span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-gray-100 space-y-2">
            {user ? (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(getDashboardRouteForRole());
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2"
              >
                <span>Go to Dashboard ({user.firstName})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth('login');
                  }}
                  className="py-2.5 rounded-xl bg-gray-100 text-gray-800 font-bold text-xs"
                >
                  Log In
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth('register');
                  }}
                  className="py-2.5 rounded-xl bg-gray-900 text-white font-bold text-xs"
                >
                  Start Learning
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
