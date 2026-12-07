import { FC } from 'react';
import { NilaLogo } from '../NilaBrand';
import { ShieldCheck, Heart, Lock, Mail, ExternalLink } from 'lucide-react';

interface PublicFooterProps {
  onNavigate: (route: string) => void;
}

export const PublicFooter: FC<PublicFooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-gray-950 text-gray-400 border-t border-gray-800 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          
          {/* Brand & Mission Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="cursor-pointer" onClick={() => onNavigate('/')}>
              <NilaLogo size="md" customMarkSize={30} animated={false} />
            </div>
            <p className="text-xs text-gray-400 leading-relaxed max-w-sm">
              Nila is an adaptive AI science tutor engineered for UK GCSE excellence. We diagnose conceptual gaps, deliver step-by-step Socratic teaching, and build Grade 9 exam mastery.
            </p>
            <div className="flex items-center gap-3 pt-2 text-[11px] text-gray-500">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Privacy controls demonstration</span>
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1">
                <Lock className="w-4 h-4 text-indigo-400" />
                <span>Use fictional data in this demonstration</span>
              </span>
            </div>
          </div>

          {/* Column 1: Courses */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Courses</h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => onNavigate('/courses')} className="hover:text-white transition cursor-pointer">
                  AQA GCSE Biology (Higher)
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/courses')} className="hover:text-white transition cursor-pointer">
                  AQA GCSE Biology (Foundation)
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/courses')} className="hover:text-white transition cursor-pointer">
                  Edexcel GCSE Biology
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/courses')} className="hover:text-white transition cursor-pointer">
                  OCR Gateway Biology
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/courses')} className="hover:text-white transition cursor-pointer">
                  GCSE Chemistry & Physics
                </button>
              </li>
            </ul>
          </div>

          {/* Column 2: Platform & Features */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Platform</h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => onNavigate('/#how-it-works')} className="hover:text-white transition cursor-pointer">
                  How It Works
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/#for-parents')} className="hover:text-white transition cursor-pointer">
                  Parent Family Hub
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/#for-educators')} className="hover:text-white transition cursor-pointer">
                  Educator Portal
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/safeguarding')} className="hover:text-white transition cursor-pointer">
                  Child Safeguarding
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/contact')} className="hover:text-white transition cursor-pointer">
                  Contact & Support
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Trust & Legal */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-white text-xs uppercase tracking-wider">Legal & Trust</h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => onNavigate('/privacy')} className="hover:text-white transition cursor-pointer">
                  Privacy Notice (v2026-v2.1)
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/terms')} className="hover:text-white transition cursor-pointer">
                  Terms of Service
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/safeguarding')} className="hover:text-white transition cursor-pointer">
                  Safeguarding Code
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/privacy#dsr')} className="hover:text-white transition cursor-pointer">
                  GDPR Data Export & Erasure
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Safeguarding & DSL Banner */}
        <div className="mt-12 pt-6 border-t border-gray-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-gray-500">
          <div>
            <span>Demonstration contact (not monitored): </span>
            <span className="font-bold text-gray-300">safeguarding@nila-tutor.co.uk</span>
          </div>
          <div>
            <span>© {new Date().getFullYear()} Nila Learning Ltd. Portfolio demonstration. No registered-company status is asserted.</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
