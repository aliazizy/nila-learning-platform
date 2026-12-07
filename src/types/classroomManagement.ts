export type ClassroomSessionStatus = 'active' | 'paused' | 'completed' | 'ended';

export interface ClassroomLessonStep {
  type: 'diagnostic' | 'teach' | 'guided_practice' | 'exit_check';
  title: string;
  minutes: number;
  boardHeading: string;
  boardPoints: string[];
  tutorPrompt: string;
  checkQuestion: string;
  evidenceCitationIds: string[];
}

export interface ClassroomAnswer {
  stepIndex: number;
  answer: string;
  score: number;
  feedback: string;
  adaptation: 'remediate' | 'support' | 'advance';
  answeredAt: string;
}

export interface ClassroomSession {
  id: string;
  learnerProfileId: string;
  createdByUserId: string;
  topicId: string;
  subtopicId: string;
  title: string;
  objective: string;
  durationMinutes: number;
  steps: ClassroomLessonStep[];
  currentStepIndex: number;
  status: ClassroomSessionStatus;
  answers: ClassroomAnswer[];
  masteryBefore: number;
  masteryAfter: number;
  educatorMessage?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

