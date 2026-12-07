import { User, AccountStatus } from './userManagement';
import { LearningModule } from './moduleManagement';

export type EducatorType = 'teacher' | 'private_tutor' | 'teaching_assistant' | 'subject_specialist';

export type QualificationStatus = 'unreviewed' | 'in_review' | 'verified' | 'rejected';

export type SafeguardingStatus = 'unreviewed' | 'in_review' | 'approved' | 'rejected' | 'expired';

export interface EducatorProfile {
  id: string; // e.g. "prof_edu_01"
  userId: string; // foreign key to User entity (role: "educator")
  professionalDisplayName: string; // e.g. "Dr. Eleanor Vance, PhD"
  educatorType: EducatorType;
  subjects: string[]; // e.g. ["Biology", "Chemistry"]
  examBoards: string[]; // e.g. ["AQA", "Edexcel"]
  qualificationSummary: string; // e.g. "PhD Cell Biology, PGCE Secondary Science"
  qualificationStatus: QualificationStatus;
  safeguardingStatus: SafeguardingStatus;
  safeguardingReviewedByUserId?: string;
  safeguardingReviewedAt?: string;
  safeguardingDbsReference?: string;
  countryCode: string; // e.g. "GB"
  internalNotes?: string; // Restricted administrative notes
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface EducatorInvitation {
  id: string;
  emailNormalized: string;
  invitedByUserId: string;
  tokenHash: string; // SHA-256 hash of secret invitation token - SERVER ONLY
  expiresAt: string;
  acceptedAt?: string;
  revokedAt?: string;
  createdAt: string;
}

export interface SanitizedEducatorInvitation {
  id: string;
  emailNormalized: string;
  invitedByUserId: string;
  expiresAt: string;
  acceptedAt?: string;
  revokedAt?: string;
  createdAt: string;
}

export interface EducatorSummary {
  user: User;
  profile: EducatorProfile;
  invitation?: SanitizedEducatorInvitation;
  activeLearnersCount: number;
  totalAssignmentsCount: number;
  ownedModulesCount: number;
  enabledModulesCount: number;
  totalLaunchesCount: number;
  lastActivityAt?: string;
}

export interface EducatorAggregateMetrics {
  totalEducators: number;
  activeEducators: number;
  invitedEducators: number;
  pendingVerificationCount: number;
  pendingSafeguardingCount: number;
  disabledEducators: number;
  suspendedEducators: number;
  archivedEducators: number;
  activeDuringPeriodCount: number;
  totalLearnerAssignments: number;
  averageActiveLearnersPerEducator: number;
  educatorOwnedModulesTotal: number;
  enabledEducatorModulesTotal: number;
  accessLinksExpiringSoonTotal: number;
  periodDescription: string;
  lastCalculatedAt: string;
}

export interface EducatorAuditEvent {
  id: string;
  educatorUserId: string;
  performedByUserId: string;
  action:
    | 'educator_invited'
    | 'educator_enabled'
    | 'educator_disabled'
    | 'educator_suspended'
    | 'educator_archived'
    | 'educator_restored'
    | 'educator_removed'
    | 'educator_profile_updated'
    | 'educator_sessions_revoked'
    | 'educator_invitation_resent'
    | 'assignment_created'
    | 'assignment_revoked'
    | 'module_ownership_transferred'
    | 'safeguarding_status_updated';
  reason?: string;
  metadata?: Record<string, any>;
  occurredAt: string;
}
