export type ModuleOwnerType = 'platform' | 'educator';

// ============================================================================
// FLASHCARDS DOMAIN
// ============================================================================

export type FlashcardStatus = 'draft' | 'enabled' | 'disabled' | 'archived';
export type FlashcardDifficulty = 'Foundation' | 'Higher' | 'Mixed';
export type FlashcardRating = 'again' | 'hard' | 'good' | 'easy';

export interface SourceReference {
  type: 'module_text' | 'practical_step' | 'examiner_alert' | 'curriculum_point' | 'manual' | 'trusted_knowledge';
  title: string;
  excerpt?: string;
  url?: string;
  citationId?: string;
  sourceId?: string;
  pageNumber?: number;
  documentVersion?: string;
}

export type GeneratedContentModerationStatus = 'awaiting_review' | 'approved' | 'changes_requested' | 'rejected';

export interface Flashcard {
  id: string;
  moduleId: string;
  deckId: string;
  front: string; // Question / Concept
  back: string; // Answer / Model Definition
  hint?: string;
  explanation?: string;
  topicId: string;
  subtopic?: string;
  difficulty: FlashcardDifficulty;
  tags: string[];
  sourceReferences: SourceReference[];
  status: FlashcardStatus;
  orderIndex: number;
  createdUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface FlashcardDeck {
  id: string;
  moduleId: string;
  title: string;
  description?: string;
  topicId: string;
  subtopic?: string;
  difficulty: FlashcardDifficulty;
  status: FlashcardStatus;
  cardCount: number;
  createdUserId: string;
  ownerType: ModuleOwnerType;
  createdAt: string;
  updatedAt: string;
}

export interface FlashcardStudyProgress {
  cardId: string;
  learnerProfileId: string;
  box: number; // Leitner box (1 to 5)
  easeFactor: number; // SM-2 ease factor (default 2.5)
  intervalDays: number; // Days until next review
  streak: number; // Consecutive correct answers
  totalReviews: number;
  consecutiveCorrect: number;
  lastReviewed: string;
  nextReviewDue: string;
  history: {
    reviewedAt: string;
    rating: FlashcardRating;
    timeSpentSeconds: number;
  }[];
}

export interface FlashcardReview {
  cardId: string;
  rating: FlashcardRating;
  reviewedAt: string;
  timeSpentSeconds: number;
}

export interface FlashcardStudySession {
  id: string;
  deckId: string;
  moduleId: string;
  learnerProfileId: string;
  totalCards: number;
  cardIds: string[];
  currentIndex: number;
  reviews: Record<string, FlashcardReview>;
  completed: boolean;
  startedAt: string;
  completedAt?: string;
  updatedAt: string;
  sourceSessionId?: string;
  restartSessionId?: string;
}

// ============================================================================
// QUIZ DOMAIN (8 GCSE QUESTION TYPES)
// ============================================================================

export type QuizQuestionType =
  | 'multiple_choice'
  | 'multiple_select'
  | 'true_false'
  | 'fill_in_the_blank'
  | 'short_answer'
  | 'calculation'
  | 'ordering'
  | 'matching';

export type QuizMode = 'practice' | 'exam';

export interface QuizOption {
  id: string;
  text: string;
  isCorrect?: boolean; // Stripped in exam mode before attempt submission!
  explanation?: string;
}

export interface MatchingPair {
  id: string;
  left: string;
  right: string;
}

export interface CalculationSpec {
  formulaName?: string;
  expectedValue?: number; // Stripped in active attempts before submission
  tolerancePercent?: number; // e.g. 1% or 2% margin of error
  requiredUnits?: string; // e.g. "µm", "mm", "x" (magnification)
  workingSteps?: string[];
}

export interface QuizQuestion {
  id: string;
  quizId: string;
  moduleId: string;
  type: QuizQuestionType;
  prompt: string;
  options?: QuizOption[];
  correctAnswer?: string | string[]; // Accepted synonyms for fill-in-blank / calc
  calculationSpec?: CalculationSpec;
  orderingSequence?: string[]; // Correct ordered items for sequencing
  matchingPairs?: MatchingPair[]; // Pairs for matching questions
  explanation?: string;
  hint?: string;
  marks: number;
  difficulty: FlashcardDifficulty;
  topicId: string;
  subtopic?: string;
  expectedKeywords?: string[]; // Keywords for written short answer scoring
  examinerTip?: string;
  sourceReferences?: SourceReference[];
  status: FlashcardStatus;
  orderIndex: number;
  createdUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuizConfig {
  title: string;
  instructions: string;
  questionCount: number;
  difficulty: FlashcardDifficulty;
  mode: QuizMode; // 'practice' (instant feedback) or 'exam' (answer secrecy & timer)
  randomizeQuestionOrder: boolean;
  randomizeOptionOrder: boolean;
  timeLimitMinutes?: number;
  allowHints: boolean;
  feedbackMode: 'immediate' | 'after_submission';
  passingScorePercentage: number;
  maxAttempts?: number;
  allowResume: boolean;
}

export interface Quiz {
  id: string;
  moduleId: string;
  title: string;
  description?: string;
  config: QuizConfig;
  status: FlashcardStatus;
  questionCount: number;
  totalMarks: number;
  createdUserId: string;
  ownerType: ModuleOwnerType;
  createdAt: string;
  updatedAt: string;
}

export interface QuizAnswerSubmission {
  questionId: string;
  answer: any; // string, string[], or matching object
  timeSpentSeconds: number;
}

export interface GradedAnswer {
  questionId: string;
  questionType: QuizQuestionType;
  submittedAnswer: any;
  correctAnswer: any;
  isCorrect: boolean;
  score: number;
  maxScore: number;
  feedback?: string;
  explanation?: string;
  examinerTip?: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  moduleId: string;
  learnerProfileId: string;
  mode: QuizMode;
  quizSnapshot?: Quiz; // Immutable snapshot of quiz at attempt start
  questionsSnapshot?: QuizQuestion[]; // Immutable questions snapshot
  answers: Record<string, QuizAnswerSubmission>;
  gradedAnswers?: Record<string, GradedAnswer>;
  score?: number;
  maxScore?: number;
  scorePercentage?: number;
  passed?: boolean;
  startedAt: string;
  expiresAt?: string; // Authoritative server expiry timestamp for timed exam attempts
  updatedAt: string;
  submittedAt?: string;
  timeSpentSeconds: number;
  status: 'in_progress' | 'completed' | 'abandoned';
}

// ============================================================================
// AUTOMATED AI GENERATION & CONTENT REPORTING
// ============================================================================

export interface GenerateStudyMaterialsRequest {
  moduleId: string;
  generateType: 'flashcards' | 'quiz' | 'both';
  itemCount: number; // e.g. 5 to 15
  difficulty: FlashcardDifficulty;
  questionTypes?: QuizQuestionType[];
  topics?: string[];
  includeCalculations?: boolean;
  includeMisconceptions?: boolean;
  includeExaminerStyle?: boolean;
  customInstructions?: string;
}

export interface GeneratedContentJob {
  id: string;
  moduleId: string;
  requestedByUserId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  generateType: 'flashcards' | 'quiz' | 'both';
  generatedDeck?: FlashcardDeck;
  generatedFlashcards: Flashcard[];
  generatedQuiz?: Quiz;
  generatedQuestions: QuizQuestion[];
  errorMessage?: string;
  grounding: {
    query: string;
    evidenceCitationIds: string[];
    sourceIds: string[];
    evidenceCount: number;
    provider: 'gemini' | 'mistral' | 'extractive';
    validated: boolean;
  };
  moderationStatus: GeneratedContentModerationStatus;
  moderationNotes?: string;
  moderatedByUserId?: string;
  moderatedAt?: string;
  createdAt: string;
  completedAt?: string;
}

export type ContentReportReason =
  | 'incorrect_answer'
  | 'unclear_wording'
  | 'outside_curriculum'
  | 'broken_formatting'
  | 'inappropriate_content'
  | 'other';

export interface ContentReport {
  id: string;
  itemType: 'flashcard' | 'quiz_question';
  itemId: string;
  moduleId: string;
  deckId?: string;
  quizId?: string;
  reportedByProfileId: string;
  reportedByRole: string;
  reason: ContentReportReason;
  details: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  resolutionNotes?: string;
  reviewedByUserId?: string;
  createdAt: string;
  updatedAt?: string;
}

// ============================================================================
// ANALYTICS & DASHBOARD METRICS
// ============================================================================

export interface PupilStudySummary {
  learnerProfileId: string;
  cardsReviewedToday: number;
  cardsDueToday: number;
  totalCardsMastered: number;
  averageQuizScore: number;
  bestQuizScore: number;
  quizzesCompleted: number;
  lastActivityAt?: string;
  weakTopics: {
    topicId: string;
    topicName: string;
    accuracyPercentage: number;
  }[];
}

export interface EducatorStudyMetrics {
  moduleId: string;
  totalDecks: number;
  totalQuizzes: number;
  totalFlashcards: number;
  totalQuestions: number;
  totalAttempts: number;
  averageScorePercentage: number;
  medianScorePercentage: number;
  difficultCards: {
    cardId: string;
    front: string;
    againRate: number;
  }[];
  frequentlyMissedQuestions: {
    questionId: string;
    prompt: string;
    incorrectCount: number;
  }[];
}

export interface AdminStudyMetrics {
  totalFlashcards: number;
  totalDecks: number;
  totalQuizzes: number;
  totalQuestions: number;
  totalAttempts: number;
  totalReportsPending: number;
  averageScoreAcrossPlatform: number;
  aiGenerationSuccessRate: number;
}
