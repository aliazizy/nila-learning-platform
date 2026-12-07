import { FC } from 'react';
import { HelpCircle, Home } from 'lucide-react';

interface NotFoundViewProps {
  onNavigate: (route: string) => void;
}

export const NotFoundView: FC<NotFoundViewProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6 text-gray-900">
      <div className="p-4 w-fit mx-auto rounded-3xl bg-indigo-50 text-indigo-600 border border-indigo-200">
        <HelpCircle className="w-10 h-10" />
      </div>

      <div className="space-y-2">
        <span className="text-xs font-extrabold text-indigo-600 uppercase tracking-wider">
          404 Page Not Found
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900">
          We couldn't find that page
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
          The link you followed may be broken or the page may have been moved.
        </p>
      </div>

      <div className="flex items-center justify-center pt-2">
        <button
          onClick={() => onNavigate('/')}
          className="px-6 py-3 rounded-2xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-xs"
        >
          <Home className="w-4 h-4" />
          <span>Return to Homepage</span>
        </button>
      </div>
    </div>
  );
};
