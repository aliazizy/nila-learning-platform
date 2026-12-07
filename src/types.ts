export type ExamBoard = 'AQA' | 'EDEXCEL' | 'OCR' | 'EDUQAS';

export type Tier = 'Higher' | 'Foundation';

export type AiProvider = 'mistral' | 'gemini' | 'ollama';

export type AiModelId = 
  | 'mistral-medium-3.5'
  | 'mistral-large-latest'
  | 'mistral-small-latest'
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.1-flash'
  | 'gemini-3.7-flash'
  | 'gemma3'
  | string;

export type NarratorVoice = 'InstantUK' | 'Achird' | 'Sulafat' | 'Leda' | string;

export type CommandWord = 'State' | 'Describe' | 'Explain' | 'Evaluate' | 'Calculate' | 'Compare' | 'Suggest';

export type TopicId = 
  | 'cell_biology'
  | 'organisation'
  | 'infection_response'
  | 'bioenergetics'
  | 'homeostasis_response'
  | 'inheritance_evolution'
  | 'ecology';

export interface Subtopic {
  id: string;
  name: string;
  specCode: string;
  paper: 1 | 2;
  keyConcepts: string[];
  mandatoryKeywords: string[];
  commonMisconceptionIds: string[];
  examinerTips: string[];
  typicalMarks: number;
  youtubeVideoId?: string; // e.g. 'BrvX5Wzaz5k' or 'none'
  videoName?: string; // Optional legacy fallback
  duration?: string;
  transcript?: string;
  prerequisites?: string[];
  difficulty?: 'Foundation' | 'Higher' | 'Grade 8-9 Mastery';
}

// Extensible lesson schema separating content and video hosting
export interface LessonData {
  lesson_id: string;
  title: string;
  subject: string;
  exam_board: string;
  topic: string;
  specification_point: string;
  youtube_video_id?: string;
  duration?: string;
  transcript?: string;
  key_concepts?: string[];
  prerequisites?: string[];
  difficulty?: string;
  quiz_questions?: any[];
}

export interface TopicInfo {
  id: TopicId;
  title: string;
  paper: 1 | 2;
  weighting: string;
  description: string;
  iconName: string;
  subtopics: Subtopic[];
}

export interface Misconception {
  id: string;
  topicId: TopicId;
  title: string;
  faultyBelief: string;
  scientificTruth: string;
  diagnosticQuestion: string;
  expectedFaultyAnswer: string;
  remediationSnippet: string;
  followUpQuestion: string;
  followUpExpected: string;
}

export interface MarkSchemeItem {
  point: string;
  isBold?: boolean; // Essential term
  allow?: string;
  ignore?: string;
  reject?: string;
}

export interface ExamQuestion {
  id: string;
  topicId: TopicId;
  subtopicId: string;
  specReference: string;
  paper: 1 | 2;
  tier: Tier | 'Both';
  commandWord: CommandWord;
  marks: number;
  questionText: string;
  contextData?: {
    type: 'table' | 'graph_description' | 'diagram_ref' | 'scenario';
    content: string;
    tableHeaders?: string[];
    tableRows?: string[][];
  };
  markScheme: MarkSchemeItem[];
  examinerReportSnippet: string;
  modelAnswer: string;
  remediationPrompt?: string;
}

export interface MarkResult {
  score: number;
  maxMarks: number;
  awardedPoints: string[];
  missingPoints: string[];
  examinerFeedback: string;
  commandWordGuidance: string;
  remediationQuestion?: {
    question: string;
    expectedTerm: string;
  };
}

export interface RequiredPractical {
  id: string;
  number: number;
  title: string;
  topicId: TopicId;
  paper: 1 | 2;
  summary: string;
  independentVariable: string;
  dependentVariable: string;
  controlVariables: string[];
  hazards: { hazard: string; risk: string; precaution: string }[];
  methodSteps: string[];
  graphGuidance: string;
  calculationEquation?: string;
  commonErrors: string[];
  examQuestions: ExamQuestion[];
}

export interface SpacedCard {
  id: string;
  topicId: TopicId;
  subtopicId: string;
  prompt: string;
  answer: string;
  keyTerminology: string[];
  box: number; // 1 to 5 (Leitner)
  lastReviewed: string; // ISO date
  nextReviewDue: string; // ISO date
  intervalDays: number;
  streak: number;
  easeFactor: number;
}

export interface MisconceptionRecord {
  id: string;
  misconceptionId: string;
  topicId: TopicId;
  status: 'active' | 'reviewing' | 'cleared';
  diagnosedAt: string;
  attemptsCount: number;
  lastTestedAt?: string;
}

export interface DailySessionStep {
  id: string;
  type: 'retrieval' | 'misconception_remediation' | 'application_question' | 'calculation' | 'exam_6_marker' | 'practical';
  title: string;
  description: string;
  topicId: TopicId;
  completed: boolean;
  questionId?: string;
  misconceptionId?: string;
}

export interface StudentModel {
  name: string;
  aiProvider?: AiProvider;
  aiModel?: AiModelId;
  narratorVoice?: NarratorVoice;
  voicePitch?: number;
  voiceRate?: number;
  examBoard: ExamBoard;
  tier: Tier;
  targetGrade: number; // 4 - 9
  currentGradeEstimate: number; // calculated e.g. 6.4
  studyStreakDays: number;
  lastActiveDate: string;
  topicMastery: Record<TopicId, number>; // 0 to 100
  examSkills: {
    recall: number; // 0 to 100
    application: number;
    calculations: number;
    extendedWriting: number; // 4/6 marks
    dataInterpretation: number;
    requiredPracticals: number;
  };
  misconceptions: MisconceptionRecord[];
  spacedCards: SpacedCard[];
  completedQuestionsCount: number;
  totalMarksScored: number;
  totalMarksPossible: number;
  completedPracticals: string[]; // practical IDs
  dailySession: {
    date: string;
    completed: boolean;
    steps: DailySessionStep[];
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'tutor' | 'system';
  content: string;
  timestamp: string;
  stage?: 'diagnostic' | 'socratic' | 'explanation' | 'exam_check' | 'marked';
  metadata?: {
    topicId?: TopicId;
    specRef?: string;
    diagramRef?: string;
    markResult?: MarkResult;
    misconceptionId?: string;
    examinerWarning?: string;
  };
}

export type AppView = 
  | 'brain' 
  | 'teach' 
  | 'test' 
  | 'exam' 
  | 'practical' 
  | 'rescue';
