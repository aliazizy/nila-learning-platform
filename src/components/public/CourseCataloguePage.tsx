import { FC, useState } from 'react';
import { PUBLIC_COURSES, PublicCourse } from '../../data/publicCourses';
import { BookOpen, CheckCircle2, Clock, Award, Filter, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface CourseCataloguePageProps {
  onNavigate: (route: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

export const CourseCataloguePage: FC<CourseCataloguePageProps> = ({ onNavigate, onOpenAuth }) => {
  const { user } = useAuth();
  const [subjectFilter, setSubjectFilter] = useState<'All' | 'Biology' | 'Chemistry' | 'Physics'>('All');
  const [boardFilter, setBoardFilter] = useState<'All' | 'AQA' | 'Edexcel' | 'OCR'>('All');
  const [selectedCourse, setSelectedCourse] = useState<PublicCourse | null>(null);

  const filteredCourses = PUBLIC_COURSES.filter((c) => {
    const matchesSubject = subjectFilter === 'All' || c.subject.toLowerCase() === subjectFilter.toLowerCase();
    const matchesBoard = boardFilter === 'All' || c.examBoard.toLowerCase() === boardFilter.toLowerCase();
    return matchesSubject && matchesBoard;
  });

  const handleEnrollOrStart = (course: PublicCourse) => {
    if (user) {
      onNavigate('/pupil/dashboard');
    } else {
      onOpenAuth('register');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      
      {/* Header Banner */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider">
          UK GCSE Science Curriculum
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
          Public Course Catalogue
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
          Explore our structured GCSE science courses aligned to AQA, Edexcel, and OCR specifications with step-by-step Socratic AI diagnosis.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Subject Filters */}
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <span className="text-xs font-bold text-gray-400 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Subject:</span>
          </span>
          {(['All', 'Biology', 'Chemistry', 'Physics'] as const).map((sub) => (
            <button
              key={sub}
              onClick={() => setSubjectFilter(sub)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                subjectFilter === sub
                  ? 'bg-gray-900 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>

        {/* Board Filters */}
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <span className="text-xs font-bold text-gray-400 mr-1">Board:</span>
          {(['All', 'AQA', 'Edexcel', 'OCR'] as const).map((board) => (
            <button
              key={board}
              onClick={() => setBoardFilter(board)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                boardFilter === board
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {board}
            </button>
          ))}
        </div>
      </div>

      {/* Course Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.map((course) => (
          <div
            key={course.id}
            className="p-6 rounded-3xl bg-white border border-gray-200 hover:border-emerald-300 transition shadow-sm hover:shadow-md flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-extrabold">
                  {course.examBoard} &bull; {course.tier} Tier
                </span>
                <span className="text-xs font-bold text-gray-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{course.estimatedHours}h study</span>
                </span>
              </div>

              <h3 className="font-black text-lg text-gray-900 leading-snug">{course.title}</h3>
              <p className="text-xs text-gray-500 leading-relaxed">{course.description}</p>

              {/* Module Topics */}
              <div className="pt-2 border-t border-gray-100 space-y-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  Included Modules:
                </span>
                <ul className="space-y-1">
                  {course.highlightedTopics.map((topic, i) => (
                    <li key={i} className="text-xs text-gray-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-semibold">{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
              <span className="text-xs font-extrabold text-emerald-700">
                {course.topicsCount} Topics & Practicals
              </span>
              <button
                onClick={() => handleEnrollOrStart(course)}
                className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
              >
                <span>{user ? 'Open Course' : 'Start Course'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
