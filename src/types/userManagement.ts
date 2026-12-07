export type UserRole = 'pupil' | 'parent_guardian' | 'educator' | 'administrator';

export type AccountStatus =
  | 'invited'
  | 'pending_email_verification'
  | 'pending_phone_verification'
  | 'pending_safeguarding_review'
  | 'pending_guardian_consent'
  | 'active'
  | 'disabled'
  | 'suspended'
  | 'archived'
  | 'deactivated'
  | 'deletion_requested'
  | 'anonymised'
  | 'deleted';

export type AuthProvider = 'password' | 'google';

export type ConsentStatus =
  | 'pending'
  | 'granted'
  | 'refused'
  | 'revoked'
  | 'expired'
  | 'transition_exempt';

export type ConsentVerificationMethod =
  | 'email_two_factor_link'
  | 'sms_one_time_passcode'
  | 'payment_method_micro_charge'
  | 'digital_signature_doc'
  | 'in_person_educator_verification';

export type DsrRequestType =
  | 'access_export'
  | 'rectification'
  | 'erasure'
  | 'restriction'
  | 'objection';

export type DsrStatus =
  | 'submitted'
  | 'identity_verified'
  | 'under_review'
  | 'safeguarding_hold'
  | 'completed'
  | 'rejected';

/**
 * An authenticated User with login credentials and exactly one account role.
 */
export interface User {
  id: string;
  email: string;
  emailNormalized: string;
  phoneNumber?: string;
  firstName: string;
  lastName: string;
  
  // Data minimisation: strictly store only birth month and year (set once user registers/accepts)
  birthMonth?: number; // 1 - 12
  birthYear?: number;  // e.g. 2012
  approximateAgeGroup?: 'under_13' | '13_to_15' | '16_to_17' | 'adult_18_plus';
  
  countryCode: string; // ISO 3166-1 alpha-2, e.g. 'GB'
  preferredLanguage: string; // e.g. 'en-GB'
  
  primaryRole: UserRole;
  status: AccountStatus;
  
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  
  termsAcceptedAt?: string;
  privacyPolicyVersion?: string;
  privacyPolicyAcceptedAt?: string;
  marketingConsent: boolean;
  marketingConsentUpdatedAt?: string;
  
  failedLoginAttempts: number;
  lockoutUntil?: string;
  lastLoginAt?: string;
  
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface AuthenticationIdentity {
  id: string;
  userId: string;
  provider: AuthProvider;
  providerSubjectId?: string; // Google sub
  passwordHash?: string;       // Scrypt hash
  passwordUpdatedAt?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

/**
 * Educational Learner Profile containing GCSE course selections, target grades,
 * progress metrics, and AI tutor preferences.
 */
export interface LearnerProfile {
  id: string;
  accountOwnerUserId: string; // Parent User ID or Pupil User ID
  learnerUserId?: string;      // Linked Pupil User ID if pupil has independent login credentials
  
  displayName: string;
  avatarId: string;
  
  examBoard: 'AQA' | 'Edexcel' | 'OCR' | 'Eduqas';
  tier: 'Higher' | 'Foundation';
  targetGrade: number; // 1 - 9
  currentGradeEstimate: number;
  
  voicePitch: number;
  voiceRate: number;
  narratorVoice: string;
  aiProvider: 'mistral' | 'gemini' | 'ollama';
  aiModel: string;
  
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  anonymisedAt?: string;
}

// Deprecated legacy alias for backward compatibility
export type MemberProfile = LearnerProfile;

export interface GuardianRelationship {
  id: string;
  pupilUserId: string;
  guardianUserId: string;
  learnerProfileId?: string;
  relationshipType: 'mother' | 'father' | 'legal_guardian' | 'carer';
  isPrimaryContact: boolean;
  safeguardingVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GuardianConsent {
  id: string;
  relationshipId: string;
  pupilUserId: string;
  guardianUserId: string;
  guardianEmail: string;
  guardianName?: string;
  
  status: ConsentStatus;
  verificationMethod: ConsentVerificationMethod;
  privacyPolicyVersion: string;
  
  consentGrantedAt?: string;
  consentRevokedAt?: string;
  consentExpiresAt?: string;
  
  verificationProofHash: string;
  ipAddressHash: string;
  userAgentSnippet: string;
  
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EducatorAssignment {
  id: string;
  educatorUserId: string;
  educatorName?: string;
  pupilUserId?: string;
  pupilName?: string;
  learnerProfileId: string;
  memberProfileId?: string; // Compatibility alias
  subject?: string;
  courseId?: string;
  subjectScope?: string;
  isActive: boolean;
  assignedByUserId: string;
  assignedAt?: string;
  revokedAt?: string;
  revocationReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LessonNote {
  id: string;
  assignmentId: string;
  educatorUserId: string;
  educatorName: string;
  learnerProfileId: string;
  memberProfileId?: string; // Compatibility alias
  topicId: string;
  summaryText: string;
  identifiedMisconceptions: string[];
  recommendedHomework?: string;
  visibility?: 'shared_with_learner' | 'educator_only' | 'safeguarding_confidential';
  createdAt: string;
  updatedAt: string;
}

export interface UserSession {
  id: string;
  userId: string;
  sessionTokenHash: string;
  refreshTokenHash: string;
  ipAddressHash: string;
  userAgent: string;
  isRevoked: boolean;
  lastActivityAt: string;
  expiresAt: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  actorUserId?: string;
  actorRole?: UserRole;
  ipAddressHash: string;
  eventType: string;
  resourceType: string;
  resourceId: string;
  payload: Record<string, any>;
  isSystemEvent: boolean;
  createdAt: string;
}

export interface DataSubjectRequest {
  id: string;
  userId: string;
  requesterUserId: string;
  requesterRole: UserRole;
  requestType: DsrRequestType;
  status: DsrStatus;
  reason?: string;
  exportDownloadUrl?: string;
  exportExpiresAt?: string;
  safeguardingReviewCompleted: boolean;
  safeguardingOfficerUserId?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}
