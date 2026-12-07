export type ModuleType =
  | 'lesson'
  | 'revision'
  | 'diagnostic_assessment'
  | 'practice_test'
  | 'exam_practice'
  | 'required_practical'
  | 'homework'
  | 'rescue_plan'
  | 'custom_resource';

export type ModuleLifecycleStatus = 'draft' | 'enabled' | 'disabled' | 'archived';

export type ModuleDifficulty = 'foundation' | 'intermediate' | 'higher' | 'grade_8_9';

export type ModuleVisibility = 'public' | 'school_only' | 'private_assigned';

export type LinkAccessMode = 'assigned_learners_only' | 'authenticated_users' | 'public_anonymous';

export type LinkStatus = 'active' | 'expired' | 'exhausted' | 'revoked';

export interface ModuleQuestion {
  id: string;
  prompt: string;
  marks: number;
  expectedKeywords: string[];
  examinerTip?: string;
  modelAnswer?: string;
}

export interface ModuleResourceLink {
  id?: string;
  title: string;
  url: string;
  type?: 'pdf' | 'worksheet' | 'slides' | 'external_link' | 'mark_scheme' | 'video';
}

export interface ModuleContent {
  text: string;
  keyPoints?: string[];
  examinerAlerts?: string[];
  practicalSteps?: string[];
  questions?: ModuleQuestion[];
  resourceLinks?: ModuleResourceLink[];

  // Media & Video Overview Section
  youtubeVideoId?: string;
  videoName?: string;
  duration?: string;
  videoNotes?: string;

  // Visual & Interactive Diagram Section
  diagramType?: string; // e.g. 'animal_cell' | 'plant_cell' | 'microscope' | 'osmosis_dialysis' | 'lock_and_key' | 'heart_structure' | 'alveoli_gas_exchange' | 'none'
  diagramTitle?: string;
  diagramDescription?: string;
}

export interface LearningModule {
  id: string;
  ownerUserId: string; // 'platform' or educator User ID
  ownerType: 'platform' | 'educator';
  ownerName?: string;
  
  title: string;
  slug: string;
  shortDescription: string;
  detailedDescription?: string;
  
  subject: 'Biology' | 'Chemistry' | 'Physics';
  courseId: string; // e.g. 'aqa-bio-higher'
  examBoard: 'AQA' | 'Edexcel' | 'OCR';
  tier: 'Higher' | 'Foundation' | 'All';
  level: string; // e.g. 'GCSE'
  
  topicId: string; // e.g. 'cell_biology'
  subtopic?: string;
  moduleType: ModuleType;
  difficulty: ModuleDifficulty;
  
  objectives: string[];
  prerequisiteModuleIds?: string[];
  content: ModuleContent;

  // Direct access media & visual shortcuts (mirrored in content for maximum convenience)
  youtubeVideoId?: string;
  videoName?: string;
  duration?: string;
  diagramType?: string;
  diagramTitle?: string;
  resourceLinks?: ModuleResourceLink[];
  
  estimatedMinutes: number;
  visibility: ModuleVisibility;
  lifecycleStatus: ModuleLifecycleStatus;
  
  // Administrative restriction flag (overrides educator enablement)
  administrativeRestriction?: boolean;
  administrativeRestrictionReason?: string;
  
  publishedAt?: string;
  archivedAt?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string; // Soft deletion
}

export interface ModuleAssignment {
  id: string;
  moduleId: string;
  learnerProfileId: string;
  pupilName?: string;
  assignedByUserId: string;
  assignedByName?: string;
  educatorAssignmentId?: string;
  
  dueAt?: string;
  enabled: boolean;
  assignedAt: string;
  completedAt?: string;
}

export interface ModuleAccessLink {
  id: string;
  moduleId: string;
  moduleTitle?: string;
  createdByUserId: string;
  createdByName?: string;
  
  tokenHash: string; // Cryptographic SHA-256 of the random token
  shortCode: string; // e.g. 'Ab3X9kQ'
  accessMode: LinkAccessMode;
  learnerProfileId?: string; // When restricted to a specific learner profile
  
  maximumUses?: number;
  useCount: number;
  
  expiresAt: string;
  lastUsedAt?: string;
  revokedAt?: string;
  createdAt: string;
}

export interface ModuleActivity {
  id: string;
  moduleId: string;
  learnerProfileId?: string; // Optional (null for anonymous access)
  learnerName?: string;
  assignmentId?: string;
  eventType: 'started' | 'completed' | 'question_answered';
  score?: number;
  maxScore?: number;
  completionPercentage: number;
  durationSeconds: number;
  occurredAt: string;
}

export interface ModuleAuditEvent {
  id: string;
  actorUserId: string;
  actorRole: string;
  moduleId: string;
  eventType: string;
  payload: Record<string, any>;
  createdAt: string;
}

export interface ModuleAggregateMetrics {
  totalModules: number;
  enabledModules: number;
  draftModules: number;
  disabledModules: number;
  archivedModules: number;
  platformOwnedModules: number;
  educatorOwnedModules: number;
  
  totalLaunches: number;
  activeLearnersCount: number;
  averageCompletionRate: number; // percentage 0-100
  averageScorePercentage: number; // percentage 0-100
  averageTimeSpentMinutes: number;
  
  activeAccessLinks: number;
  expiringSoonLinks: number; // Expiring within 7 days
  expiredLinks: number;
  
  mostUsedModuleTitle?: string;
  highestPerformingModuleTitle?: string;
  lowestCompletionModuleTitle?: string;
  
  learnersRequiringSupportCount?: number;
  periodDescription: string;
  lastCalculatedAt: string;
}
