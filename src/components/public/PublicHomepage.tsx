import { FC, useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  BookOpen,
  Brain,
  GraduationCap,
  Users,
  Award,
  Zap,
  Lock,
  HeartHandshake,
  MessageSquare,
  Flame,
  ChevronRight,
  FlaskConical,
  BarChart3,
  HelpCircle,
} from 'lucide-react';
import { PUBLIC_COURSES, PublicCourse } from '../../data/publicCourses';

interface PublicHomepageProps {
  onNavigate: (route: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

interface PlatformStats {
  availableCourses: number;
  activeSubjects: number;
  completedActivities: number;
  learnerSatisfactionRate: number;
  averageGradeImprovement: string;
}

export const PublicHomepage: FC<PublicHomepageProps> = ({ onNavigate, onOpenAuth }) => {
  const { user } = useAuth();
  const [stats, setStats] = useState<PlatformStats>({
    availableCourses: 6,
    activeSubjects: 3,
    completedActivities: 1485,
    learnerSatisfactionRate: 94,
    averageGradeImprovement: '+1.8 Grades',
  });
  const [activeAudienceTab, setActiveAudienceTab] = useState<'pupil' | 'parent' | 'educator'>('pupil');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<'All' | 'Biology' | 'Chemistry' | 'Physics'>('All');

  useEffect(() => {
    fetch('/api/public/statistics')
      .then((res) => res.json())
      .then((data) => {
        if (data.status === 'ok') {
          setStats({
            availableCourses: data.availableCourses,
            activeSubjects: data.activeSubjects,
            completedActivities: data.completedActivities,
            learnerSatisfactionRate: data.learnerSatisfactionRate,
            averageGradeImprovement: data.averageGradeImprovement,
          });
        }
      })
      .catch(() => {
        // Fallback to initial aggregate state
      });
  }, []);

  const handleStartLearning = () => {
    if (user) {
      if (user.primaryRole === 'parent_guardian') onNavigate('/parent/dashboard');
      else if (user.primaryRole === 'educator') onNavigate('/educator/dashboard');
      else if (user.primaryRole === 'administrator') onNavigate('/admin/dashboard');
      else onNavigate('/pupil/dashboard');
    } else {
      onOpenAuth('register');
    }
  };

  const filteredCourses = PUBLIC_COURSES.filter((c) =>
    selectedSubjectFilter === 'All' ? true : c.subject.toLowerCase() === selectedSubjectFilter.toLowerCase()
  );

  return (
    <div className="space-y-16 sm:space-y-24 pb-16">
      
      {/* ---------------- 1. HERO SECTION ---------------- */}
      <section className="relative pt-8 sm:pt-14 pb-12 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            {/* Left Copy Column */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Trust Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-2xs">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>GCSE tutoring portfolio demonstration</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-gray-900 tracking-tight leading-[1.12]">
                Personal tutoring that <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600">
                  adapts to every learner
                </span>
              </h1>

              {/* Supporting Text */}
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Nila diagnoses exact GCSE knowledge gaps, teaches the smallest useful concept, asks targeted diagnostic questions, and builds Grade 9 exam mastery step-by-step.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                <button
                  onClick={handleStartLearning}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gray-900 hover:bg-gray-800 text-white font-extrabold text-sm shadow-md transition flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <span>{user ? 'Go to My Dashboard' : 'Start Learning Free'}</span>
                  <ArrowRight className="w-4 h-4 text-emerald-400" />
                </button>

                <button
                  onClick={() => onNavigate('/courses')}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white hover:bg-gray-50 text-gray-800 font-extrabold text-sm border border-gray-300 shadow-2xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-gray-500" />
                  <span>Explore Courses</span>
                </button>
              </div>

              {/* Mini Trust Row */}
              <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs text-gray-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Demo uses fictional learner data</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Parent verifiable consent for under-13s</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>AQA, Edexcel & OCR specifications</span>
                </span>
              </div>
            </div>

            {/* Right Interactive Socratic Preview Column */}
            <div className="lg:col-span-5">
              <div className="relative p-6 rounded-3xl bg-gradient-to-br from-emerald-500/10 via-white to-indigo-500/10 border border-gray-200 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
                      N
                    </div>
                    <div>
                      <h4 className="font-extrabold text-xs text-gray-900">Nila AI Tutor Session</h4>
                      <p className="text-[10px] text-gray-500">1. Cell Biology &bull; AQA Higher</p>
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                    🌪️ Socratic Mode
                  </span>
                </div>

                {/* Socratic Dialogue Preview Bubble */}
                <div className="space-y-2.5 text-xs">
                  <div className="p-3 bg-white rounded-2xl border border-gray-200 shadow-2xs space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 block">STUDENT QUESTION:</span>
                    <p className="text-gray-800 font-semibold">"Why do plant cells not burst in pure water like red blood cells do?"</p>
                  </div>

                  <div className="p-3.5 bg-emerald-50/90 rounded-2xl border border-emerald-200 text-emerald-950 space-y-1.5">
                    <span className="text-[10px] font-extrabold text-emerald-800 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>NILA TUTOR (DIAGNOSING):</span>
                    </span>
                    <p className="text-[11px] leading-relaxed">
                      "Spot on inquiry! Water moves into both by osmosis. Plant cells have an outer cellulose cell wall that creates **turgor pressure**, preventing lysis. What do we call a plant cell when it is completely filled with water?"
                    </p>
                  </div>

                  <div className="p-2.5 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center justify-between text-[11px]">
                    <span className="text-indigo-900 font-bold">AQA Examiner Tip:</span>
                    <span className="text-[10px] bg-indigo-200/70 text-indigo-950 font-extrabold px-2 py-0.5 rounded-md">
                      Always mention 'Turgid' for 1 mark
                    </span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ---------------- 2. PLATFORM STATISTICS ---------------- */}
      <section className="bg-white border-y border-gray-200 py-10 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8 space-y-1">
            <span className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider">
              Illustrative Demo Metrics
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-gray-900">
              Fictional data for interface demonstration
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 text-center space-y-1">
              <span className="text-3xl sm:text-4xl font-black text-gray-900">{stats.availableCourses}</span>
              <p className="text-xs font-bold text-gray-600">GCSE Courses</p>
              <span className="text-[10px] text-gray-400 block">AQA, Edexcel, OCR</span>
            </div>

            <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center space-y-1">
              <span className="text-3xl sm:text-4xl font-black text-emerald-700">{stats.completedActivities.toLocaleString()}+</span>
              <p className="text-xs font-bold text-emerald-900">Activities Completed</p>
              <span className="text-[10px] text-emerald-600 block">Diagnostic Quizzes & Exams</span>
            </div>

            <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200 text-center space-y-1">
              <span className="text-3xl sm:text-4xl font-black text-indigo-700">{stats.learnerSatisfactionRate}%</span>
              <p className="text-xs font-bold text-indigo-900">Mastery Satisfaction</p>
              <span className="text-[10px] text-indigo-600 block">Illustrative rating, not measured</span>
            </div>

            <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 text-center space-y-1">
              <span className="text-3xl sm:text-4xl font-black text-amber-700">{stats.averageGradeImprovement}</span>
              <p className="text-xs font-bold text-amber-900">Illustrative grade change</p>
              <span className="text-[10px] text-amber-600 block">Target vs Final Estimate</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 3. HOW NILA WORKS (5 PEDAGOGICAL STEPS) ---------------- */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider">
            Pedagogical Methodology
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900">
            How Nila Guides Pupils to Grade 9 Mastery
          </h2>
          <p className="text-xs sm:text-sm text-gray-500">
            Instead of spoon-feeding textbook walls of text, Nila acts as an authentic Socratic tutor guiding students through active recall.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {[
            {
              step: '01',
              title: 'Diagnose Baseline',
              desc: 'Identifies prior misconceptions with targeted visual and conceptual prompts.',
              icon: Brain,
              color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            },
            {
              step: '02',
              title: 'Teach Small Concepts',
              desc: 'Explains the smallest useful building block with clear scientific terminology.',
              icon: BookOpen,
              color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
            },
            {
              step: '03',
              title: 'Targeted Questions',
              desc: 'Asks focused recall questions to verify student understanding in real time.',
              icon: HelpCircle,
              color: 'bg-purple-50 text-purple-700 border-purple-200',
            },
            {
              step: '04',
              title: 'Correct Misconceptions',
              desc: 'Highlights specific exam board marking traps and examiner feedback.',
              icon: Zap,
              color: 'bg-amber-50 text-amber-700 border-amber-200',
            },
            {
              step: '05',
              title: 'Track Mastery',
              desc: 'Continuously updates the student’s predicted GCSE grade trajectory.',
              icon: Award,
              color: 'bg-teal-50 text-teal-700 border-teal-200',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="p-5 rounded-2xl bg-white border border-gray-200 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className={`p-2.5 rounded-xl border ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-black text-gray-300">{item.step}</span>
                </div>
                <h3 className="font-extrabold text-sm text-gray-900">{item.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------------- 4. AUDIENCE VALUE BREAKDOWN (PUPILS, PARENTS, EDUCATORS) ---------------- */}
      <section className="bg-gray-50 border-y border-gray-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-xs font-extrabold text-indigo-700 uppercase tracking-wider">
              Tailored Experiences
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900">
              Built for Pupils, Parents, and Educators
            </h2>
          </div>

          {/* Tab Selector */}
          <div className="flex items-center justify-center">
            <div className="p-1 bg-white border border-gray-200 rounded-2xl flex gap-1 shadow-2xs">
              <button
                onClick={() => setActiveAudienceTab('pupil')}
                className={`px-5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                  activeAudienceTab === 'pupil'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>For Pupils</span>
              </button>
              <button
                onClick={() => setActiveAudienceTab('parent')}
                className={`px-5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                  activeAudienceTab === 'parent'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>For Parents</span>
              </button>
              <button
                onClick={() => setActiveAudienceTab('educator')}
                className={`px-5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                  activeAudienceTab === 'educator'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Award className="w-4 h-4" />
                <span>For Educators</span>
              </button>
            </div>
          </div>

          {/* Tab Content Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
            {activeAudienceTab === 'pupil' && (
              <>
                <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
                  <div className="p-3 w-fit rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900">Instant Socratic AI Tutor</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Ask any question, test your intuition, and get examiner-aligned responses powered by Mistral Medium 3.5 and Gemini.
                  </p>
                </div>

                <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
                  <div className="p-3 w-fit rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Award className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900">4 & 6 Mark Exam Arena</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Practice real GCSE exam questions with instant AI marking that awards points and highlights missing keywords.
                  </p>
                </div>

                <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
                  <div className="p-3 w-fit rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Flame className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900">24h Rescue Revision Mode</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Exam tomorrow? Generate a high-yield, personalized 3-hour triage plan focusing strictly on your weakest topics.
                  </p>
                </div>
              </>
            )}

            {activeAudienceTab === 'parent' && (
              <>
                <div id="for-parents" className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
                  <div className="p-3 w-fit rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-200">
                    <Users className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900">Family Learner Hub</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Manage multiple children's profiles from a single secure account, setting individual exam boards and target grades.
                  </p>
                </div>

                <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
                  <div className="p-3 w-fit rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-200">
                    <HeartHandshake className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900">Verifiable Parental Consent</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Comply with the UK Children's Code. Review and approve consent with 1-click cryptographic verification.
                  </p>
                </div>

                <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
                  <div className="p-3 w-fit rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-200">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900">Live Diagnostic Transparency</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    View estimated GCSE grade trajectories, study streak consistency, and assigned tutor pedagogical notes.
                  </p>
                </div>
              </>
            )}

            {activeAudienceTab === 'educator' && (
              <>
                <div id="for-educators" className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
                  <div className="p-3 w-fit rounded-2xl bg-purple-50 text-purple-700 border border-purple-200">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900">Assigned Pupil Console</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Access learning analytics and transcripts strictly for assigned students without exposing parent billing details.
                  </p>
                </div>

                <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
                  <div className="p-3 w-fit rounded-2xl bg-purple-50 text-purple-700 border border-purple-200">
                    <Brain className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900">Misconception Isolation</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Track recurring diagnostic gaps (e.g. active transport vs osmosis) across pupils to target lesson planning.
                  </p>
                </div>

                <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
                  <div className="p-3 w-fit rounded-2xl bg-purple-50 text-purple-700 border border-purple-200">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900">Pedagogical Lesson Notes</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Log lesson summaries and assign recommended GCSE homework tasks directly into the learner profile history.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ---------------- 5. COURSES SECTION ---------------- */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider">
              Curriculum & Specifications
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900">
              Explore Available GCSE Science Courses
            </h2>
          </div>

          {/* Subject Filter Pills */}
          <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl">
            {(['All', 'Biology', 'Chemistry', 'Physics'] as const).map((sub) => (
              <button
                key={sub}
                onClick={() => setSelectedSubjectFilter(sub)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  selectedSubjectFilter === sub
                    ? 'bg-white text-gray-900 shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {sub}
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
                    {course.examBoard} &bull; {course.tier}
                  </span>
                  <span className="text-xs font-bold text-gray-400">{course.estimatedHours} Hours</span>
                </div>

                <h3 className="font-black text-base text-gray-900">{course.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{course.description}</p>

                {/* Highlighted Topics */}
                <div className="pt-2 border-t border-gray-100 space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Key Modules:</span>
                  <div className="flex flex-wrap gap-1">
                    {course.highlightedTopics.map((topic, i) => (
                      <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold">
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-700">{course.topicsCount} Topics & Practicals</span>
                <button
                  onClick={() => onNavigate('/courses')}
                  className="px-3.5 py-1.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <span>View Details</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- 6. TRUST, PRIVACY & SAFEGUARDING ---------------- */}
      <section className="bg-gradient-to-br from-emerald-900 to-teal-950 text-white py-14 rounded-3xl mx-4 sm:mx-8 lg:mx-auto max-w-7xl px-6 sm:px-12 space-y-8">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/80 text-emerald-200 text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>Safety & Compliance First</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            Designed for Student Safety & Data Protection
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
            Nila was engineered from day one around the UK GDPR, Data Protection Act 2018, and the ICO Age-Appropriate Design Code.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/10 space-y-2">
            <h4 className="font-extrabold text-sm text-white">Data Minimisation</h4>
            <p className="text-xs text-emerald-100/80 leading-relaxed">
              We never collect exact birth days — only birth month and year to determine digital age categories.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/10 space-y-2">
            <h4 className="font-extrabold text-sm text-white">Zero AI Training</h4>
            <p className="text-xs text-emerald-100/80 leading-relaxed">
              Tutoring conversations and answers are strictly segregated and never used to train public AI models.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/10 space-y-2">
            <h4 className="font-extrabold text-sm text-white">Parental Consent</h4>
            <p className="text-xs text-emerald-100/80 leading-relaxed">
              Under-13 pupils require verifiable parental consent before learning sessions can be initiated.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/10 space-y-2">
            <h4 className="font-extrabold text-sm text-white">No Ads or Profiling</h4>
            <p className="text-xs text-emerald-100/80 leading-relaxed">
              Zero behavioral profiling or third-party ad trackers aimed at children.
            </p>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-bold">
          <button
            onClick={() => onNavigate('/safeguarding')}
            className="px-4 py-2 rounded-xl bg-white text-gray-900 hover:bg-emerald-50 transition cursor-pointer"
          >
            Read Safeguarding Policy
          </button>
          <button
            onClick={() => onNavigate('/privacy')}
            className="px-4 py-2 rounded-xl bg-emerald-800/80 hover:bg-emerald-800 text-emerald-100 transition cursor-pointer"
          >
            Review UK GDPR Privacy Notice
          </button>
        </div>
      </section>

      {/* ---------------- 7. VERIFIED PILOT FEEDBACK (TESTIMONIALS) ---------------- */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <span className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider">
            Illustrative Feedback
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900">
            Example learner and parent perspectives
          </h2>
          <p className="text-xs text-gray-400 italic">
            Fictional testimonials written for the prototype; not customer endorsements.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
            <div className="flex items-center gap-1 text-amber-400 text-sm">★★★★★</div>
            <p className="text-xs text-gray-700 leading-relaxed italic">
              "Nila doesn't just give you the answer. When I forgot the difference between transpiration and translocation, it asked me guiding questions until I got it right."
            </p>
            <div className="pt-2 border-t border-gray-100">
              <span className="font-extrabold text-xs text-gray-900 block">Alex D.</span>
              <span className="text-[11px] text-gray-500">Year 11 Student &bull; Target Grade 8</span>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
            <div className="flex items-center gap-1 text-amber-400 text-sm">★★★★★</div>
            <p className="text-xs text-gray-700 leading-relaxed italic">
              "As a parent, I love the transparency. I can see Leo's progress in the Family Hub and know exactly which cell biology topics he needs extra support on."
            </p>
            <div className="pt-2 border-t border-gray-100">
              <span className="font-extrabold text-xs text-gray-900 block">Sarah D.</span>
              <span className="text-[11px] text-gray-500">Parent of 2 GCSE Students</span>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-sm space-y-3">
            <div className="flex items-center gap-1 text-amber-400 text-sm">★★★★★</div>
            <p className="text-xs text-gray-700 leading-relaxed italic">
              "The exam marking is remarkably aligned with AQA mark schemes. It pinpoints missed keywords like 'concentration gradient' that cost marks in 4-markers."
            </p>
            <div className="pt-2 border-t border-gray-100">
              <span className="font-extrabold text-xs text-gray-900 block">Dr. E. Vance</span>
              <span className="text-[11px] text-gray-500">GCSE Science Tutor & Educator</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 8. FINAL CALL TO ACTION ---------------- */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-14 rounded-3xl bg-gradient-to-r from-gray-900 via-gray-950 to-gray-900 text-white text-center space-y-6 shadow-2xl">
          <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
            Ready to start learning with Nila?
          </h2>
          <p className="text-xs sm:text-sm text-gray-300 max-w-xl mx-auto leading-relaxed">
            Join GCSE learners diagnosing misconceptions, practicing real exam questions, and mastering biology with step-by-step Socratic intelligence.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={handleStartLearning}
              className="px-8 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md transition flex items-center gap-2 cursor-pointer"
            >
              <span>{user ? 'Open Learning Dashboard' : 'Create Free Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onNavigate('/courses')}
              className="px-7 py-3.5 rounded-2xl bg-gray-800 hover:bg-gray-700 text-white font-bold text-xs border border-gray-700 transition cursor-pointer"
            >
              View Full Course Catalogue
            </button>
          </div>

          <p className="text-[11px] text-gray-400">
            Parents can create and manage learner profiles for multiple children from a single account.
          </p>
        </div>
      </section>

    </div>
  );
};
