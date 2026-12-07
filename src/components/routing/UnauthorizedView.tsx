import { FC } from 'react';
import { ShieldAlert, ArrowLeft, Home, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface UnauthorizedViewProps {
  onNavigate: (route: string) => void;
  onOpenAuth: () => void;
}

export const UnauthorizedView: FC<UnauthorizedViewProps> = ({ onNavigate, onOpenAuth }) => {
  const { user } = useAuth();

  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6 text-gray-900">
      <div className="p-4 w-fit mx-auto rounded-3xl bg-rose-50 text-rose-600 border border-rose-200">
        <ShieldAlert className="w-10 h-10" />
      </div>

      <div className="space-y-2">
        <span className="text-xs font-extrabold text-rose-600 uppercase tracking-wider">
          403 Access Denied
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900">
          Unauthorized Access
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
          {user
            ? `Your current account (${user.primaryRole.replace(/_/g, ' ')}) does not have permission to view this section.`
            : 'You must be signed in to access this learning dashboard.'}
        </p>
      </div>

      <div className="flex items-center justify-center gap-3 pt-2">
        <button
          onClick={() => onNavigate('/')}
          className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs flex items-center gap-2 transition cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>Return to Homepage</span>
        </button>

        {!user ? (
          <button
            onClick={onOpenAuth}
            className="px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-xs"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In</span>
          </button>
        ) : (
          <button
            onClick={() => {
              if (user.primaryRole === 'parent_guardian') onNavigate('/parent/dashboard');
              else if (user.primaryRole === 'educator') onNavigate('/educator/dashboard');
              else if (user.primaryRole === 'administrator') onNavigate('/admin/dashboard');
              else onNavigate('/pupil/dashboard');
            }}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-xs"
          >
            <span>Go to My Dashboard</span>
          </button>
        )}
      </div>
    </div>
  );
};
