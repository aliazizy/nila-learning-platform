import { FC, useState, useEffect, FormEvent } from 'react';
import {
  LearningModule,
  ModuleType,
  ModuleDifficulty,
  ModuleVisibility,
  ModuleQuestion,
  ModuleResourceLink,
} from '../../types/moduleManagement';
import {
  X,
  Save,
  Sparkles,
  Plus,
  Trash2,
  BookOpen,
  Film,
  Play,
  HelpCircle,
  Layers,
  AlertTriangle,
  FileText,
  Link2,
  ExternalLink,
  CheckCircle2,
  Eye,
  Info,
  Award,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { FlashcardsManagerTab } from '../study/FlashcardsManagerTab';
import { QuizManagerTab } from '../study/QuizManagerTab';
import { GenerateStudyMaterialsModal } from '../study/GenerateStudyMaterialsModal';

interface ModuleEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  moduleToEdit?: LearningModule | null;
  onSave: (moduleData: Partial<LearningModule>, publishNow: boolean) => Promise<void>;
  isPlatformOwner?: boolean;
}

// Utility to extract YouTube 11-character video ID from any link or raw ID
export function extractYoutubeVideoId(input: string): string {
  if (!input) return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  const match = trimmed.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  if (match && match[1] && /^[a-zA-Z0-9_-]{11}$/.test(match[1])) {
    return match[1];
  }
  return '';
}

export const ModuleEditorModal: FC<ModuleEditorModalProps> = ({
  isOpen,
  onClose,
  moduleToEdit,
  onSave,
  isPlatformOwner = false,
}) => {
  // Tab navigation
  const [activeTab, setActiveTab] = useState<
    'general' | 'video' | 'objectives' | 'content' | 'visual' | 'questions' | 'resources' | 'flashcards' | 'quiz'
  >('general');

  const [showAIGeneratorModal, setShowAIGeneratorModal] = useState(false);

  // General & Alignment State
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [subject, setSubject] = useState<'Biology' | 'Chemistry' | 'Physics'>('Biology');
  const [courseId, setCourseId] = useState('aqa-bio-higher');
  const [examBoard, setExamBoard] = useState<'AQA' | 'Edexcel' | 'OCR'>('AQA');
  const [tier, setTier] = useState<'Higher' | 'Foundation' | 'All'>('Higher');
  const [level, setLevel] = useState('GCSE');
  const [topicId, setTopicId] = useState('cell_biology');
  const [subtopic, setSubtopic] = useState('');
  const [moduleType, setModuleType] = useState<ModuleType>('lesson');
  const [difficulty, setDifficulty] = useState<ModuleDifficulty>('higher');
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [visibility, setVisibility] = useState<ModuleVisibility>('public');

  // Video Section State
  const [youtubeVideoInput, setYoutubeVideoInput] = useState('');
  const [videoName, setVideoName] = useState('');
  const [videoDuration, setVideoDuration] = useState('');
  const [videoNotes, setVideoNotes] = useState('');

  // Objectives State
  const [objectives, setObjectives] = useState<string[]>(['']);

  // Content & Theory State
  const [contentText, setContentText] = useState('');
  const [keyPoints, setKeyPoints] = useState<string[]>(['']);
  const [examinerAlerts, setExaminerAlerts] = useState<string[]>(['']);
  const [practicalSteps, setPracticalSteps] = useState<string[]>(['']);

  // Visual / Diagram State
  const [diagramType, setDiagramType] = useState<string>('none');
  const [diagramTitle, setDiagramTitle] = useState('');
  const [diagramDescription, setDiagramDescription] = useState('');

  // Exam Questions State
  const [questions, setQuestions] = useState<ModuleQuestion[]>([]);

  // Resource Links State
  const [resourceLinks, setResourceLinks] = useState<ModuleResourceLink[]>([]);

  // Loading & Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (moduleToEdit) {
      setTitle(moduleToEdit.title || '');
      setShortDescription(moduleToEdit.shortDescription || '');
      setDetailedDescription(moduleToEdit.detailedDescription || '');
      setSubject(moduleToEdit.subject || 'Biology');
      setCourseId(moduleToEdit.courseId || 'aqa-bio-higher');
      setExamBoard(moduleToEdit.examBoard || 'AQA');
      setTier(moduleToEdit.tier || 'Higher');
      setLevel(moduleToEdit.level || 'GCSE');
      setTopicId(moduleToEdit.topicId || 'cell_biology');
      setSubtopic(moduleToEdit.subtopic || '');
      setModuleType(moduleToEdit.moduleType || 'lesson');
      setDifficulty(moduleToEdit.difficulty || 'higher');
      setEstimatedMinutes(moduleToEdit.estimatedMinutes || 25);
      setVisibility(moduleToEdit.visibility || 'public');

      // Video
      const vId = moduleToEdit.youtubeVideoId || moduleToEdit.content?.youtubeVideoId || '';
      setYoutubeVideoInput(vId);
      setVideoName(moduleToEdit.videoName || moduleToEdit.content?.videoName || '');
      setVideoDuration(moduleToEdit.duration || moduleToEdit.content?.duration || '');
      setVideoNotes(moduleToEdit.content?.videoNotes || '');

      // Objectives
      setObjectives(moduleToEdit.objectives?.length ? moduleToEdit.objectives : ['']);

      // Content
      setContentText(moduleToEdit.content?.text || '');
      setKeyPoints(moduleToEdit.content?.keyPoints?.length ? moduleToEdit.content.keyPoints : ['']);
      setExaminerAlerts(moduleToEdit.content?.examinerAlerts?.length ? moduleToEdit.content.examinerAlerts : ['']);
      setPracticalSteps(moduleToEdit.content?.practicalSteps?.length ? moduleToEdit.content.practicalSteps : ['']);

      // Diagram
      setDiagramType(moduleToEdit.diagramType || moduleToEdit.content?.diagramType || 'none');
      setDiagramTitle(moduleToEdit.diagramTitle || moduleToEdit.content?.diagramTitle || '');
      setDiagramDescription(moduleToEdit.content?.diagramDescription || '');

      // Questions
      setQuestions(moduleToEdit.content?.questions || []);

      // Resources
      setResourceLinks(moduleToEdit.resourceLinks || moduleToEdit.content?.resourceLinks || []);
    } else {
      setTitle('');
      setShortDescription('');
      setDetailedDescription('');
      setSubject('Biology');
      setCourseId('aqa-bio-higher');
      setExamBoard('AQA');
      setTier('Higher');
      setLevel('GCSE');
      setTopicId('cell_biology');
      setSubtopic('');
      setModuleType(isPlatformOwner ? 'lesson' : 'exam_practice');
      setDifficulty('higher');
      setEstimatedMinutes(25);
      setVisibility(isPlatformOwner ? 'public' : 'school_only');

      // Video
      setYoutubeVideoInput('');
      setVideoName('');
      setVideoDuration('');
      setVideoNotes('');

      // Objectives
      setObjectives(['']);

      // Content
      setContentText('');
      setKeyPoints(['']);
      setExaminerAlerts(['']);
      setPracticalSteps(['']);

      // Diagram
      setDiagramType('none');
      setDiagramTitle('');
      setDiagramDescription('');

      // Questions
      setQuestions([]);

      // Resources
      setResourceLinks([]);
    }
  }, [moduleToEdit, isOpen, isPlatformOwner]);

  if (!isOpen) return null;

  const activeVideoId = extractYoutubeVideoId(youtubeVideoInput);

  const handleAddQuestion = (template?: 'calc' | 'extended' | 'standard') => {
    const nextId = `q_mod_${Date.now().toString().slice(-6)}`;
    let newQ: ModuleQuestion = {
      id: nextId,
      prompt: '',
      marks: 2,
      expectedKeywords: [],
      examinerTip: '',
      modelAnswer: '',
    };

    if (template === 'calc') {
      newQ = {
        id: nextId,
        prompt: 'Calculate the magnification of a cell image that is 35 mm long with an actual length of 70 µm.',
        marks: 3,
        expectedKeywords: ['35000', '70', 'x500'],
        examinerTip: 'Always convert millimetres to micrometres first. State the magnification with an x prefix.',
        modelAnswer: '35 mm = 35,000 µm. Magnification = 35,000 / 70 = x500.',
      };
    } else if (template === 'extended') {
      newQ = {
        id: nextId,
        prompt: 'Compare the structure and function of light microscopes with electron microscopes. (6 marks)',
        marks: 6,
        expectedKeywords: ['light vs electrons', 'magnification', 'resolution', 'sub-cellular structures', 'live specimens'],
        examinerTip: 'Structure your answer with clear comparisons for illumination source, maximum resolution, magnification, and specimen suitability.',
        modelAnswer: 'Light microscopes use light beams with lower resolution (200nm) and magnification (x1500) to view live specimens. Electron microscopes use electron beams with much higher resolution (0.2nm) and magnification (x2,000,000) allowing sub-cellular structures like ribosomes to be observed, but require vacuum/dead specimens.',
      };
    }

    setQuestions([...questions, newQ]);
  };

  const handleUpdateQuestion = (index: number, field: keyof ModuleQuestion, value: any) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    setQuestions(updated);
  };

  const handleRemoveQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleAddResource = () => {
    const newRes: ModuleResourceLink = {
      id: `res_${Date.now().toString().slice(-6)}`,
      title: '',
      url: '',
      type: 'pdf',
    };
    setResourceLinks([...resourceLinks, newRes]);
  };

  const handleUpdateResource = (index: number, field: keyof ModuleResourceLink, value: any) => {
    const updated = [...resourceLinks];
    updated[index] = { ...updated[index], [field]: value };
    setResourceLinks(updated);
  };

  const handleRemoveResource = (index: number) => {
    setResourceLinks(resourceLinks.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent, publishNow: boolean) => {
    e.preventDefault();
    if (!title.trim() || !shortDescription.trim()) return;

    setIsSubmitting(true);
    try {
      const cleanVideoId = activeVideoId.trim() || null;
      const cleanVideoName = videoName.trim() || null;
      const cleanDuration = videoDuration.trim() || null;
      const cleanVideoNotes = videoNotes.trim() || null;
      const cleanDiagramType = diagramType !== 'none' ? diagramType.trim() : null;
      const cleanDiagramTitle = diagramTitle.trim() || null;
      const cleanDiagramDescription = diagramDescription.trim() || null;
      const cleanObjectives = objectives.map((o) => o.trim()).filter(Boolean);
      const cleanKeyPoints = keyPoints.map((k) => k.trim()).filter(Boolean);
      const cleanExaminerAlerts = examinerAlerts.map((a) => a.trim()).filter(Boolean);
      const cleanPracticalSteps = practicalSteps.map((p) => p.trim()).filter(Boolean);
      const cleanQuestions = questions.filter((q) => q.prompt.trim());
      const cleanResources = resourceLinks.filter((r) => r.title.trim() && r.url.trim());

      const payload: Partial<LearningModule> = {
        title: title.trim(),
        shortDescription: shortDescription.trim(),
        detailedDescription: detailedDescription.trim() || undefined,
        subject,
        courseId,
        examBoard,
        tier,
        level,
        topicId: topicId.trim() || 'cell_biology',
        subtopic: subtopic.trim() || undefined,
        moduleType,
        difficulty,
        estimatedMinutes: Number(estimatedMinutes) || 25,
        visibility,
        objectives: cleanObjectives,

        // Video (send null to clear)
        youtubeVideoId: cleanVideoId as any,
        videoName: cleanVideoName as any,
        duration: cleanDuration as any,

        // Diagram (send null to clear)
        diagramType: cleanDiagramType as any,
        diagramTitle: cleanDiagramTitle as any,

        // Resources (send empty array to clear)
        resourceLinks: cleanResources,

        // Content
        content: {
          text: contentText.trim(),
          keyPoints: cleanKeyPoints,
          examinerAlerts: cleanExaminerAlerts,
          practicalSteps: cleanPracticalSteps,
          questions: cleanQuestions,
          resourceLinks: cleanResources,
          youtubeVideoId: cleanVideoId as any,
          videoName: cleanVideoName as any,
          duration: cleanDuration as any,
          videoNotes: cleanVideoNotes as any,
          diagramType: cleanDiagramType as any,
          diagramTitle: cleanDiagramTitle as any,
          diagramDescription: cleanDiagramDescription as any,
        },
      };

      await onSave(payload, publishNow);
      confetti({ particleCount: 40, spread: 60 });
      onClose();
    } catch (err) {
      console.error('Save failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden my-4">
        
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-gray-50 via-white to-gray-50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-700 text-white shadow-md">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-gray-900">
                  {moduleToEdit ? 'Edit Learning Module' : 'Create Learning Module'}
                </h2>
                {activeVideoId && (
                  <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 text-[10px] font-extrabold flex items-center gap-1">
                    <Film className="w-3 h-3 text-violet-600" />
                    Video Attached
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 font-medium">
                {isPlatformOwner
                  ? 'Platform Curriculum Master Resource • GCSE Biology Syllabus'
                  : 'Custom Educator Module • Interactive Lesson & Video Resource'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
            title="Close editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 px-6 pt-3 pb-2 border-b border-gray-200 bg-gray-50/80 text-xs font-bold overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'general'
                ? 'bg-white text-emerald-900 shadow-xs border border-gray-200 font-black'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>General & Alignment</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'video'
                ? 'bg-white text-emerald-900 shadow-xs border border-gray-200 font-black'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Video & Media</span>
            {activeVideoId && (
              <span className="w-2 h-2 rounded-full bg-violet-600 animate-pulse" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('objectives')}
            className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'objectives'
                ? 'bg-white text-emerald-900 shadow-xs border border-gray-200 font-black'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Objectives ({objectives.filter((o) => o.trim()).length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('content')}
            className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'content'
                ? 'bg-white text-emerald-900 shadow-xs border border-gray-200 font-black'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Lesson Content & Alerts</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('visual')}
            className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'visual'
                ? 'bg-white text-emerald-900 shadow-xs border border-gray-200 font-black'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Diagram</span>
            {diagramType !== 'none' && (
              <span className="px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800 text-[10px]">
                {diagramType}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('questions')}
            className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'questions'
                ? 'bg-white text-emerald-900 shadow-xs border border-gray-200 font-black'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Exam Questions ({questions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('resources')}
            className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'resources'
                ? 'bg-white text-emerald-900 shadow-xs border border-gray-200 font-black'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Resources ({resourceLinks.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('flashcards')}
            className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'flashcards'
                ? 'bg-white text-violet-900 shadow-xs border border-violet-200 font-black'
                : 'text-gray-600 hover:text-violet-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-violet-600" />
            <span>Flashcards</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('quiz')}
            className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'quiz'
                ? 'bg-white text-indigo-900 shadow-xs border border-indigo-200 font-black'
                : 'text-gray-600 hover:text-indigo-900'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-indigo-600" />
            <span>Quiz & Assessment</span>
          </button>
        </div>

        {/* Form Body */}
        <form className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* TAB 1: General & Alignment */}
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                  Module Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Mastery: Microscopy & Formula Calculations (I = A x M)"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-600 font-bold text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                  Short Description (Catalogue & Card Overview) *
                </label>
                <input
                  type="text"
                  required
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Concise 1-2 sentence overview for cards and course catalogue"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-600 text-xs font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                  Detailed Description & Lesson Overview
                </label>
                <textarea
                  rows={3}
                  value={detailedDescription}
                  onChange={(e) => setDetailedDescription(e.target.value)}
                  placeholder="In-depth lesson synopsis and learning outcomes for educators and learners..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-600 text-xs leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                  <select
                    value={subject}
                    onChange={(e: any) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold"
                  >
                    <option value="Biology">Biology</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Physics">Physics</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Exam Board</label>
                  <select
                    value={examBoard}
                    onChange={(e: any) => setExamBoard(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold"
                  >
                    <option value="AQA">AQA GCSE (8461/8464)</option>
                    <option value="Edexcel">Pearson Edexcel (1BI0/1SC0)</option>
                    <option value="OCR">OCR Gateway (J247/J250)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tier</label>
                  <select
                    value={tier}
                    onChange={(e: any) => setTier(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold"
                  >
                    <option value="Higher">Higher Tier (Grades 4-9)</option>
                    <option value="Foundation">Foundation Tier (Grades 1-5)</option>
                    <option value="All">All Tiers (Foundation & Higher)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Target Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e: any) => setDifficulty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold"
                  >
                    <option value="foundation">Foundation (Grades 1-4)</option>
                    <option value="intermediate">Intermediate (Grades 5-6)</option>
                    <option value="higher">Higher (Grades 7-8)</option>
                    <option value="grade_8_9">Grade 8/9 Mastery</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Module Type</label>
                  <select
                    value={moduleType}
                    onChange={(e: any) => setModuleType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold"
                  >
                    <option value="lesson">Structured Lesson</option>
                    <option value="revision">Topic Revision</option>
                    <option value="diagnostic_assessment">Diagnostic Assessment</option>
                    <option value="practice_test">Practice Test</option>
                    <option value="exam_practice">Exam Practice (Higher)</option>
                    <option value="required_practical">Required Practical</option>
                    <option value="homework">Homework Set</option>
                    <option value="rescue_plan">Rescue Plan</option>
                    <option value="custom_resource">Custom Educator Resource</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Topic ID</label>
                  <input
                    type="text"
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    placeholder="e.g. cell_biology"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Subtopic Name</label>
                  <input
                    type="text"
                    value={subtopic}
                    onChange={(e) => setSubtopic(e.target.value)}
                    placeholder="e.g. Microscopy & Magnification"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Estimated Time (Minutes)</label>
                  <input
                    type="number"
                    min="5"
                    max="180"
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Access Visibility</label>
                  <select
                    value={visibility}
                    onChange={(e: any) => setVisibility(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold"
                  >
                    <option value="public">Public (Visible in course catalogue)</option>
                    <option value="school_only">School / Authenticated Users Only</option>
                    <option value="private_assigned">Private (Only assigned learners with link)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Video & Media Overview */}
          {activeTab === 'video' && (
            <div className="space-y-5">
              <div className="p-4 bg-violet-50/70 border border-violet-200 rounded-2xl flex items-start gap-3">
                <div className="p-2 rounded-xl bg-violet-600 text-white shadow-xs">
                  <Film className="w-5 h-5" />
                </div>
                <div className="space-y-1 text-xs">
                  <div className="font-extrabold text-violet-950">Topic Video Overview Integration</div>
                  <div className="text-violet-800 leading-relaxed">
                    Paste any YouTube URL (e.g. <code className="bg-violet-100 px-1 py-0.5 rounded text-[11px] font-mono">https://youtu.be/h7qs6TAoUOE</code>) or a direct 11-character video ID. The video will be embedded in the pupil portal, short-link viewer, and Teach Me interactive mode.
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                      YouTube Video URL or Video ID
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={youtubeVideoInput}
                        onChange={(e) => setYoutubeVideoInput(e.target.value)}
                        placeholder="e.g. https://youtu.be/h7qs6TAoUOE or h7qs6TAoUOE"
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono text-xs focus:outline-none focus:border-violet-600"
                      />
                      {youtubeVideoInput && (
                        <button
                          type="button"
                          onClick={() => setYoutubeVideoInput('')}
                          className="px-2.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-bold"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {activeVideoId ? (
                      <div className="text-[11px] text-emerald-700 font-mono font-bold mt-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Parsed YouTube ID: <strong>{activeVideoId}</strong></span>
                      </div>
                    ) : youtubeVideoInput.trim() ? (
                      <div className="text-[11px] text-amber-700 font-bold mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                        <span>Invalid YouTube URL or ID. Please enter an 11-character video ID or valid YouTube link.</span>
                      </div>
                    ) : null}
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                      Video Overview Title
                    </label>
                    <input
                      type="text"
                      value={videoName}
                      onChange={(e) => setVideoName(e.target.value)}
                      placeholder="e.g. How Microscopes Reveal the Invisible World of Cells"
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                      Video Duration (e.g. 7:15)
                    </label>
                    <input
                      type="text"
                      value={videoDuration}
                      onChange={(e) => setVideoDuration(e.target.value)}
                      placeholder="e.g. 7:15"
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                      Teaching Notes & Key Timestamps (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={videoNotes}
                      onChange={(e) => setVideoNotes(e.target.value)}
                      placeholder="00:00 - Introduction&#10;01:35 - Light vs Electron Microscopes&#10;04:45 - Magnification Equation (I = A x M)"
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-mono leading-relaxed"
                    />
                  </div>
                </div>

                {/* Live Video Preview Box */}
                <div className="space-y-2">
                  <div className="text-xs font-black uppercase tracking-wider text-gray-700 flex items-center justify-between">
                    <span>Live Embedded Preview</span>
                    {activeVideoId ? (
                      <a
                        href={`https://youtu.be/${activeVideoId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-violet-700 hover:underline flex items-center gap-1 font-bold"
                      >
                        <span>Open on YouTube</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : null}
                  </div>

                  {activeVideoId ? (
                    <div className="relative rounded-2xl overflow-hidden bg-black border border-gray-800 shadow-md aspect-video">
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${activeVideoId}?rel=0&modestbranding=1`}
                        title="Embedded video preview"
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center p-8 text-center aspect-video space-y-2">
                      <div className="w-10 h-10 rounded-full bg-gray-200/80 text-gray-400 flex items-center justify-center">
                        <Play className="w-5 h-5 ml-0.5" />
                      </div>
                      <div className="text-xs font-bold text-gray-600">No video configured</div>
                      <div className="text-[11px] text-gray-400 max-w-xs">
                        Enter a YouTube link or video ID to activate live embedded playback.
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Objectives */}
          {activeTab === 'objectives' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-gray-700">
                    GCSE Learning Objectives
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">
                    State clear, assessable objectives aligned with the GCSE syllabus.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setObjectives([...objectives, ''])}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-xs flex items-center gap-1 hover:bg-emerald-100 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Objective</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {objectives.map((obj, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-400 w-6 text-right">{idx + 1}.</span>
                    <input
                      type="text"
                      value={obj}
                      onChange={(e) => {
                        const next = [...objectives];
                        next[idx] = e.target.value;
                        setObjectives(next);
                      }}
                      placeholder="e.g. Apply the magnification equation (Image Size = Actual Size x Magnification) and convert between mm, µm, and nm"
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-medium focus:outline-none focus:border-emerald-600"
                    />
                    {objectives.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setObjectives(objectives.filter((_, i) => i !== idx))}
                        className="p-2 text-gray-400 hover:text-red-600 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: Content & Theory */}
          {activeTab === 'content' && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                  Core Theory & Teaching Narrative (Markdown Supported)
                </label>
                <textarea
                  rows={6}
                  value={contentText}
                  onChange={(e) => setContentText(e.target.value)}
                  placeholder="Provide structured core teaching material, explanations, formulae, and key scientific definitions..."
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:border-emerald-600 text-xs font-mono leading-relaxed"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-black uppercase tracking-wider text-gray-700">
                    Key Revision Takeaways & Formulae
                  </label>
                  <button
                    type="button"
                    onClick={() => setKeyPoints([...keyPoints, ''])}
                    className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Key Point</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {keyPoints.map((kp, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={kp}
                        onChange={(e) => {
                          const next = [...keyPoints];
                          next[idx] = e.target.value;
                          setKeyPoints(next);
                        }}
                        placeholder="e.g. 1 mm = 1,000 µm = 1,000,000 nm. Magnification = Image Size / Actual Size."
                        className="flex-1 px-3 py-1.5 rounded-xl border border-gray-200 text-xs"
                      />
                      {keyPoints.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setKeyPoints(keyPoints.filter((_, i) => i !== idx))}
                          className="text-gray-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-black uppercase tracking-wider text-amber-700">
                    Examiner Trap Alerts & Common Misconceptions
                  </label>
                  <button
                    type="button"
                    onClick={() => setExaminerAlerts([...examinerAlerts, ''])}
                    className="text-xs font-bold text-amber-800 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Examiner Alert</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {examinerAlerts.map((ea, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={ea}
                        onChange={(e) => {
                          const next = [...examinerAlerts];
                          next[idx] = e.target.value;
                          setExaminerAlerts(next);
                        }}
                        placeholder="e.g. Never attach units (e.g. mm) to final magnification values — write as x800."
                        className="flex-1 px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50/50 text-xs text-amber-900"
                      />
                      {examinerAlerts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setExaminerAlerts(examinerAlerts.filter((_, i) => i !== idx))}
                          className="text-gray-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-black uppercase tracking-wider text-cyan-800">
                    Required Practical Steps & Lab Guidance
                  </label>
                  <button
                    type="button"
                    onClick={() => setPracticalSteps([...practicalSteps, ''])}
                    className="text-xs font-bold text-cyan-800 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Practical Step</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {practicalSteps.map((ps, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-400 w-5 text-right">{idx + 1}.</span>
                      <input
                        type="text"
                        value={ps}
                        onChange={(e) => {
                          const next = [...practicalSteps];
                          next[idx] = e.target.value;
                          setPracticalSteps(next);
                        }}
                        placeholder="e.g. Lower coverslip gently with mounted needle at 45 degree angle to avoid air bubbles."
                        className="flex-1 px-3 py-1.5 rounded-xl border border-cyan-200 bg-cyan-50/40 text-xs text-cyan-950"
                      />
                      {practicalSteps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setPracticalSteps(practicalSteps.filter((_, i) => i !== idx))}
                          className="text-gray-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Interactive Visual / Diagram */}
          {activeTab === 'visual' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex items-start gap-3">
                <Eye className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-950 space-y-1">
                  <div className="font-extrabold">Interactive Diagram Visualiser</div>
                  <div>
                    Select an interactive biological model for pupils to explore during lessons and practice modes.
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                    Diagram Type
                  </label>
                  <select
                    value={diagramType}
                    onChange={(e) => setDiagramType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold"
                  >
                    <option value="none">None (Text / Video Only)</option>
                    <option value="microscope">Optical & Electron Microscope</option>
                    <option value="animal_cell">Animal Cell Organelles</option>
                    <option value="plant_cell">Plant Cell Organelles</option>
                    <option value="osmosis_dialysis">Osmosis & Visking Tubing Simulation</option>
                    <option value="lock_and_key">Enzyme Lock-and-Key Model</option>
                    <option value="heart_structure">Human Heart & Circulatory System</option>
                    <option value="alveoli_gas_exchange">Alveoli Gas Exchange</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                    Diagram Display Title
                  </label>
                  <input
                    type="text"
                    value={diagramTitle}
                    onChange={(e) => setDiagramTitle(e.target.value)}
                    placeholder="e.g. Optical vs Electron Microscope Comparison"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1">
                  Interactive Prompts & Pupil Guidance
                </label>
                <textarea
                  rows={3}
                  value={diagramDescription}
                  onChange={(e) => setDiagramDescription(e.target.value)}
                  placeholder="e.g. Tap on the objective lenses and stage clip to adjust magnification..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* TAB 6: Exam & Assessment Questions */}
          {activeTab === 'questions' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-gray-700">
                    GCSE Exam & Assessment Question Builder ({questions.length})
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">
                    Create exam-style questions with marks, expected keywords, and model answers.
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAddQuestion('calc')}
                    className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-[11px] transition cursor-pointer"
                  >
                    + Calculation Template
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddQuestion('extended')}
                    className="px-2.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 font-bold text-[11px] transition cursor-pointer"
                  >
                    + 6-Mark Extended
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddQuestion('standard')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Question</span>
                  </button>
                </div>
              </div>

              {questions.length === 0 ? (
                <div className="p-8 border-2 border-dashed border-gray-200 rounded-2xl text-center space-y-2 bg-gray-50/60">
                  <HelpCircle className="w-8 h-8 text-gray-400 mx-auto" />
                  <div className="text-xs font-bold text-gray-700">No exam questions added yet</div>
                  <div className="text-[11px] text-gray-400">
                    Click "New Question" above or choose a template to create practice items.
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {questions.map((q, idx) => (
                    <div
                      key={q.id || idx}
                      className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3 relative shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-md bg-gray-900 text-white font-black text-xs">
                            Q{idx + 1}
                          </span>
                          <span className="text-[11px] font-mono text-gray-400">ID: {q.id}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1">
                            <label className="text-[11px] font-bold text-gray-600">Marks:</label>
                            <input
                              type="number"
                              min="1"
                              max="12"
                              value={q.marks}
                              onChange={(e) => handleUpdateQuestion(idx, 'marks', Number(e.target.value))}
                              className="w-12 px-2 py-0.5 rounded-lg border border-gray-200 text-xs font-bold text-center bg-white"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveQuestion(idx)}
                            className="p-1 text-gray-400 hover:text-red-600 transition cursor-pointer"
                            title="Delete question"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-0.5">
                          Question Prompt / Scenario *
                        </label>
                        <textarea
                          rows={2}
                          value={q.prompt}
                          onChange={(e) => handleUpdateQuestion(idx, 'prompt', e.target.value)}
                          placeholder="e.g. Explain why an electron microscope gives more detail than a light microscope."
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-medium focus:outline-none focus:border-emerald-600"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-gray-700 mb-0.5">
                            Expected Keywords (Comma-separated)
                          </label>
                          <input
                            type="text"
                            value={q.expectedKeywords.join(', ')}
                            onChange={(e) =>
                              handleUpdateQuestion(
                                idx,
                                'expectedKeywords',
                                e.target.value.split(',').map((k) => k.trim()).filter(Boolean)
                              )
                            }
                            placeholder="e.g. higher resolution, shorter wavelength, electrons"
                            className="w-full px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-amber-800 mb-0.5">
                            Examiner Guidance / Pitfall
                          </label>
                          <input
                            type="text"
                            value={q.examinerTip || ''}
                            onChange={(e) => handleUpdateQuestion(idx, 'examinerTip', e.target.value)}
                            placeholder="e.g. Must mention resolution, not just magnification"
                            className="w-full px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50/50 text-xs text-amber-900"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-emerald-800 mb-0.5">
                          Model Answer / Exemplar Response
                        </label>
                        <textarea
                          rows={2}
                          value={q.modelAnswer || ''}
                          onChange={(e) => handleUpdateQuestion(idx, 'modelAnswer', e.target.value)}
                          placeholder="Full marks exemplar response for AI evaluation..."
                          className="w-full px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50/40 text-xs text-emerald-950"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: Resources & Downloads */}
          {activeTab === 'resources' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-gray-700">
                    Downloadable Resources & Reference Links ({resourceLinks.length})
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">
                    Attach worksheets, practical guide PDFs, revision slides, or official mark schemes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddResource}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-xs flex items-center gap-1 hover:bg-emerald-100 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Resource</span>
                </button>
              </div>

              {resourceLinks.length === 0 ? (
                <div className="p-8 border-2 border-dashed border-gray-200 rounded-2xl text-center space-y-2 bg-gray-50/60">
                  <Link2 className="w-8 h-8 text-gray-400 mx-auto" />
                  <div className="text-xs font-bold text-gray-700">No resources linked yet</div>
                  <div className="text-[11px] text-gray-400">
                    Click "Add Resource" to attach PDF worksheets, exam packs, or external guides.
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {resourceLinks.map((res, idx) => (
                    <div key={res.id || idx} className="flex flex-col sm:flex-row items-center gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-200">
                      <select
                        value={res.type || 'pdf'}
                        onChange={(e) => handleUpdateResource(idx, 'type', e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-bold bg-white"
                      >
                        <option value="pdf">PDF Document</option>
                        <option value="worksheet">Worksheet</option>
                        <option value="slides">Slides</option>
                        <option value="mark_scheme">Mark Scheme</option>
                        <option value="external_link">Web Link</option>
                        <option value="video">Video Resource</option>
                      </select>

                      <input
                        type="text"
                        value={res.title}
                        onChange={(e) => handleUpdateResource(idx, 'title', e.target.value)}
                        placeholder="Resource Title (e.g. AQA Required Practical 1 Worksheet)"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold bg-white"
                      />

                      <input
                        type="text"
                        value={res.url}
                        onChange={(e) => handleUpdateResource(idx, 'url', e.target.value)}
                        placeholder="https://filestore.aqa.org.uk/..."
                        className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-mono bg-white"
                      />

                      <button
                        type="button"
                        onClick={() => handleRemoveResource(idx)}
                        className="p-1.5 text-gray-400 hover:text-red-600 transition cursor-pointer"
                        title="Delete resource"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 8: Flashcards Management */}
          {activeTab === 'flashcards' && moduleToEdit && (
            <FlashcardsManagerTab
              moduleId={moduleToEdit.id}
              onOpenAIGenerator={() => setShowAIGeneratorModal(true)}
            />
          )}

          {/* TAB 9: Quiz & Assessment Management */}
          {activeTab === 'quiz' && moduleToEdit && (
            <QuizManagerTab
              moduleId={moduleToEdit.id}
              onOpenAIGenerator={() => setShowAIGeneratorModal(true)}
            />
          )}

        </form>

        {/* AI Materials Generator Modal */}
        {moduleToEdit && (
          <GenerateStudyMaterialsModal
            isOpen={showAIGeneratorModal}
            onClose={() => setShowAIGeneratorModal(false)}
            moduleId={moduleToEdit.id}
          />
        )}

        {/* Modal Footer */}
        <div className="p-4 sm:p-6 border-t border-gray-100 bg-gray-50/90 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
            <Info className="w-4 h-4 text-gray-400" />
            <span>
              {moduleToEdit ? `Updating ID: ${moduleToEdit.id}` : 'Creating new module in draft mode'}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-gray-600 font-bold text-xs hover:bg-gray-200 transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isSubmitting || !title.trim() || !shortDescription.trim()}
              onClick={(e) => handleSubmit(e, false)}
              className="px-4 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-gray-800 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <Save className="w-4 h-4" />
              <span>Save as Draft</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting || !title.trim() || !shortDescription.trim()}
              onClick={(e) => handleSubmit(e, true)}
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-700/20 transition cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>Publish & Enable</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
