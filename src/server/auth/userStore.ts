import {
  User,
  AuthenticationIdentity,
  LearnerProfile,
  MemberProfile,
  GuardianRelationship,
  GuardianConsent,
  EducatorAssignment,
  LessonNote,
  UserSession,
  AuditEvent,
  DataSubjectRequest,
} from '../../types/userManagement';
import { hashPassword, computeSha256 } from './cryptoUtils';

export class UserStore {
  public users: Map<string, User> = new Map();
  public identities: Map<string, AuthenticationIdentity> = new Map();
  public learnerProfiles: Map<string, LearnerProfile> = new Map();

  // Backward compatibility alias for legacy code
  public get memberProfiles(): Map<string, LearnerProfile> {
    return this.learnerProfiles;
  }

  public relationships: Map<string, GuardianRelationship> = new Map();
  public consents: Map<string, GuardianConsent> = new Map();
  public assignments: Map<string, EducatorAssignment> = new Map();
  public lessonNotes: Map<string, LessonNote> = new Map();
  public sessions: Map<string, UserSession> = new Map();
  public auditEvents: AuditEvent[] = [];
  public dataSubjectRequests: Map<string, DataSubjectRequest> = new Map();

  // Verification & reset tokens
  public verificationTokens: Map<string, { userId: string; email: string; tokenHash: string; expiresAt: string }> = new Map();
  public passwordResetTokens: Map<string, { userId: string; tokenHash: string; expiresAt: string }> = new Map();

  private isInitialized = false;

  public async initializeSeedData(): Promise<void> {
    if (this.isInitialized) return;
    this.isInitialized = true;

    const defaultPasswordHash = await hashPassword('NilaMaster2026!');

    // 1. Parent Account: Sarah Davies
    const parentId = 'usr_parent_sarah_01';
    const parentUser: User = {
      id: parentId,
      email: 'sarah.parent@nila-tutor.co.uk',
      emailNormalized: 'sarah.parent@nila-tutor.co.uk',
      firstName: 'Sarah',
      lastName: 'Davies',
      phoneNumber: '+44 7700 900123',
      birthMonth: 4,
      birthYear: 1984,
      approximateAgeGroup: 'adult_18_plus',
      countryCode: 'GB',
      preferredLanguage: 'en-GB',
      primaryRole: 'parent_guardian',
      status: 'active',
      isEmailVerified: true,
      isPhoneVerified: true,
      termsAcceptedAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      privacyPolicyVersion: '2026-v2.1',
      privacyPolicyAcceptedAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      marketingConsent: false,
      marketingConsentUpdatedAt: new Date().toISOString(),
      failedLoginAttempts: 0,
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.users.set(parentId, parentUser);
    this.identities.set(`ident_${parentId}_password`, {
      id: `ident_${parentId}_password`,
      userId: parentId,
      provider: 'password',
      passwordHash: defaultPasswordHash,
      createdAt: parentUser.createdAt,
      updatedAt: parentUser.updatedAt,
    });

    // 2. Active Pupil Account: Alex Davies (14 years old - above digital consent age in UK)
    const pupilId = 'usr_pupil_alex_02';
    const pupilUser: User = {
      id: pupilId,
      email: 'alex.pupil@nila-tutor.co.uk',
      emailNormalized: 'alex.pupil@nila-tutor.co.uk',
      firstName: 'Alex',
      lastName: 'Davies',
      birthMonth: 9,
      birthYear: 2011,
      approximateAgeGroup: '13_to_15',
      countryCode: 'GB',
      preferredLanguage: 'en-GB',
      primaryRole: 'pupil',
      status: 'active',
      isEmailVerified: true,
      isPhoneVerified: false,
      termsAcceptedAt: new Date(Date.now() - 20 * 86400000).toISOString(),
      privacyPolicyVersion: '2026-v2.1',
      privacyPolicyAcceptedAt: new Date(Date.now() - 20 * 86400000).toISOString(),
      marketingConsent: false,
      marketingConsentUpdatedAt: new Date().toISOString(),
      failedLoginAttempts: 0,
      createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.users.set(pupilId, pupilUser);
    this.identities.set(`ident_${pupilId}_password`, {
      id: `ident_${pupilId}_password`,
      userId: pupilId,
      provider: 'password',
      passwordHash: defaultPasswordHash,
      createdAt: pupilUser.createdAt,
      updatedAt: pupilUser.updatedAt,
    });

    // 3. Under-Age Pupil Account: Leo Davies (11 years old - requires verifiable parental consent)
    const underAgePupilId = 'usr_pupil_leo_03';
    const underAgeUser: User = {
      id: underAgePupilId,
      email: 'leo.underage@nila-tutor.co.uk',
      emailNormalized: 'leo.underage@nila-tutor.co.uk',
      firstName: 'Leo',
      lastName: 'Davies',
      birthMonth: 11,
      birthYear: 2014,
      approximateAgeGroup: 'under_13',
      countryCode: 'GB',
      preferredLanguage: 'en-GB',
      primaryRole: 'pupil',
      status: 'pending_guardian_consent',
      isEmailVerified: false,
      isPhoneVerified: false,
      termsAcceptedAt: new Date().toISOString(),
      privacyPolicyVersion: '2026-v2.1',
      privacyPolicyAcceptedAt: new Date().toISOString(),
      marketingConsent: false,
      marketingConsentUpdatedAt: new Date().toISOString(),
      failedLoginAttempts: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.users.set(underAgePupilId, underAgeUser);

    // 4. Educator Account: Dr. Eleanor Vance
    const educatorId = 'usr_educator_eleanor_04';
    const educatorUser: User = {
      id: educatorId,
      email: 'eleanor.educator@nila-tutor.co.uk',
      emailNormalized: 'eleanor.educator@nila-tutor.co.uk',
      firstName: 'Eleanor',
      lastName: 'Vance',
      phoneNumber: '+44 7700 900456',
      birthMonth: 2,
      birthYear: 1988,
      approximateAgeGroup: 'adult_18_plus',
      countryCode: 'GB',
      preferredLanguage: 'en-GB',
      primaryRole: 'educator',
      status: 'active',
      isEmailVerified: true,
      isPhoneVerified: true,
      termsAcceptedAt: new Date(Date.now() - 40 * 86400000).toISOString(),
      privacyPolicyVersion: '2026-v2.1',
      privacyPolicyAcceptedAt: new Date(Date.now() - 40 * 86400000).toISOString(),
      marketingConsent: true,
      marketingConsentUpdatedAt: new Date().toISOString(),
      failedLoginAttempts: 0,
      createdAt: new Date(Date.now() - 40 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.users.set(educatorId, educatorUser);
    this.identities.set(`ident_${educatorId}_password`, {
      id: `ident_${educatorId}_password`,
      userId: educatorId,
      provider: 'password',
      passwordHash: defaultPasswordHash,
      createdAt: educatorUser.createdAt,
      updatedAt: educatorUser.updatedAt,
    });

    // 5. Administrator Account: Platform Admin
    const adminId = 'usr_admin_nila_05';
    const adminUser: User = {
      id: adminId,
      email: 'admin@nila-tutor.co.uk',
      emailNormalized: 'admin@nila-tutor.co.uk',
      firstName: 'Nila',
      lastName: 'Admin',
      birthMonth: 1,
      birthYear: 1990,
      approximateAgeGroup: 'adult_18_plus',
      countryCode: 'GB',
      preferredLanguage: 'en-GB',
      primaryRole: 'administrator',
      status: 'active',
      isEmailVerified: true,
      isPhoneVerified: true,
      termsAcceptedAt: new Date(Date.now() - 100 * 86400000).toISOString(),
      privacyPolicyVersion: '2026-v2.1',
      privacyPolicyAcceptedAt: new Date(Date.now() - 100 * 86400000).toISOString(),
      marketingConsent: false,
      marketingConsentUpdatedAt: new Date().toISOString(),
      failedLoginAttempts: 0,
      createdAt: new Date(Date.now() - 100 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.users.set(adminId, adminUser);
    this.identities.set(`ident_${adminId}_password`, {
      id: `ident_${adminId}_password`,
      userId: adminId,
      provider: 'password',
      passwordHash: defaultPasswordHash,
      createdAt: adminUser.createdAt,
      updatedAt: adminUser.updatedAt,
    });

    // 6. User Account: Ali Azizy (aliazizy@gmail.com) - Verified Account
    const aliUserId = 'usr_ali_azizy_06';
    const aliUser: User = {
      id: aliUserId,
      email: 'aliazizy@gmail.com',
      emailNormalized: 'aliazizy@gmail.com',
      firstName: 'Ali',
      lastName: 'Azizy',
      phoneNumber: '+44 7700 900789',
      birthMonth: 1,
      birthYear: 1995,
      approximateAgeGroup: 'adult_18_plus',
      countryCode: 'GB',
      preferredLanguage: 'en-GB',
      primaryRole: 'administrator',
      status: 'active',
      isEmailVerified: true,
      isPhoneVerified: true,
      termsAcceptedAt: new Date().toISOString(),
      privacyPolicyVersion: '2026-v2.1',
      privacyPolicyAcceptedAt: new Date().toISOString(),
      marketingConsent: true,
      marketingConsentUpdatedAt: new Date().toISOString(),
      failedLoginAttempts: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.users.set(aliUserId, aliUser);
    this.identities.set(`ident_${aliUserId}_password`, {
      id: `ident_${aliUserId}_password`,
      userId: aliUserId,
      provider: 'password',
      passwordHash: defaultPasswordHash,
      createdAt: aliUser.createdAt,
      updatedAt: aliUser.updatedAt,
    });

    const aliProfile: LearnerProfile = {
      id: 'mem_profile_ali_01',
      accountOwnerUserId: aliUserId,
      learnerUserId: aliUserId,
      displayName: 'Ali Azizy',
      avatarId: 'nila_spark_emerald',
      examBoard: 'AQA',
      tier: 'Higher',
      targetGrade: 9,
      currentGradeEstimate: 8.5,
      voicePitch: 1.0,
      voiceRate: 1.0,
      narratorVoice: 'InstantUK',
      aiProvider: 'mistral',
      aiModel: 'mistral-medium-3.5',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.learnerProfiles.set(aliProfile.id, aliProfile);

    // Link Parent to Alex (Parental Relationship)
    const relAlex: GuardianRelationship = {
      id: 'rel_sarah_alex_01',
      pupilUserId: pupilId,
      guardianUserId: parentId,
      relationshipType: 'mother',
      isPrimaryContact: true,
      safeguardingVerified: true,
      createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.relationships.set(relAlex.id, relAlex);

    // Link Parent to Leo (Pending Consent Relationship)
    const relLeo: GuardianRelationship = {
      id: 'rel_sarah_leo_02',
      pupilUserId: underAgePupilId,
      guardianUserId: parentId,
      relationshipType: 'mother',
      isPrimaryContact: true,
      safeguardingVerified: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.relationships.set(relLeo.id, relLeo);

    const consentLeo: GuardianConsent = {
      id: 'consent_leo_01',
      relationshipId: relLeo.id,
      pupilUserId: underAgePupilId,
      guardianUserId: parentId,
      guardianEmail: parentUser.email,
      guardianName: `${parentUser.firstName} ${parentUser.lastName}`,
      status: 'pending',
      verificationMethod: 'email_two_factor_link',
      privacyPolicyVersion: '2026-v2.1',
      verificationProofHash: computeSha256('vpc_demo_token_leo_2026'),
      ipAddressHash: computeSha256('127.0.0.1'),
      userAgentSnippet: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.consents.set(consentLeo.id, consentLeo);

    // Member Profiles (Alex and Leo in Sarah's family)
    const alexProfile: MemberProfile = {
      id: 'mem_profile_alex_01',
      accountOwnerUserId: parentId,
      learnerUserId: pupilId,
      displayName: 'Alex',
      avatarId: 'nila_spark_emerald',
      examBoard: 'AQA',
      tier: 'Higher',
      targetGrade: 8,
      currentGradeEstimate: 6.4,
      voicePitch: 1.05,
      voiceRate: 1.02,
      narratorVoice: 'InstantUK',
      aiProvider: 'mistral',
      aiModel: 'mistral-medium-3.5',
      isActive: true,
      createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.memberProfiles.set(alexProfile.id, alexProfile);

    const leoProfile: MemberProfile = {
      id: 'mem_profile_leo_02',
      accountOwnerUserId: parentId,
      learnerUserId: underAgePupilId,
      displayName: 'Leo',
      avatarId: 'nila_spark_emerald',
      examBoard: 'AQA',
      tier: 'Higher',
      targetGrade: 7,
      currentGradeEstimate: 5.8,
      voicePitch: 1.05,
      voiceRate: 1.02,
      narratorVoice: 'InstantUK',
      aiProvider: 'mistral',
      aiModel: 'mistral-medium-3.5',
      isActive: false, // Inactive pending consent
      createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.memberProfiles.set(leoProfile.id, leoProfile);

    // Educator Assignment (Dr. Vance assigned to Alex)
    const assignmentAlex: EducatorAssignment = {
      id: 'assign_eleanor_alex_01',
      educatorUserId: educatorId,
      educatorName: 'Dr. Eleanor Vance',
      pupilUserId: pupilId,
      pupilName: 'Alex Davies',
      learnerProfileId: alexProfile.id,
      memberProfileId: alexProfile.id,
      subjectScope: 'AQA GCSE Biology (Higher Tier)',
      isActive: true,
      assignedByUserId: parentId,
      assignedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    };
    this.assignments.set(assignmentAlex.id, assignmentAlex);

    // Lesson Note
    const note1: LessonNote = {
      id: 'note_eleanor_alex_01',
      assignmentId: assignmentAlex.id,
      educatorUserId: educatorId,
      educatorName: 'Dr. Eleanor Vance',
      learnerProfileId: alexProfile.id,
      memberProfileId: alexProfile.id,
      topicId: 'cell_biology',
      summaryText: 'Diagnosed strong recall on animal cell structures, but student initially confused water movement direction in plant osmosis calculations.',
      identifiedMisconceptions: ['Osmosis water flow vs solute movement', 'Units for magnification (µm vs mm)'],
      recommendedHomework: 'Complete 3 exam arena questions on percentage change in potato mass.',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    };
    this.lessonNotes.set(note1.id, note1);
  }

  // --- User operations ---
  public findUserById(id: string): User | undefined {
    return this.users.get(id);
  }

  public findUserByEmail(email: string): User | undefined {
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.emailNormalized === normalized && !user.deletedAt) {
        return user;
      }
    }
    return undefined;
  }

  public createUser(user: User): User {
    this.users.set(user.id, user);
    return user;
  }

  public updateUser(id: string, updates: Partial<User>): User | undefined {
    const existing = this.users.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    this.users.set(id, updated);
    return updated;
  }

  // --- Authentication Identity ---
  public findIdentity(userId: string, provider: 'password' | 'google'): AuthenticationIdentity | undefined {
    for (const identity of this.identities.values()) {
      if (identity.userId === userId && identity.provider === provider) {
        return identity;
      }
    }
    return undefined;
  }

  public createIdentity(identity: AuthenticationIdentity): AuthenticationIdentity {
    this.identities.set(identity.id, identity);
    return identity;
  }

  public deleteIdentity(id: string): boolean {
    return this.identities.delete(id);
  }

  // --- Learner Profiles (Canonical) ---
  public findLearnerProfileById(id: string): LearnerProfile | undefined {
    return this.learnerProfiles.get(id);
  }

  public findLearnerProfilesForOwner(ownerUserId: string): LearnerProfile[] {
    return Array.from(this.learnerProfiles.values()).filter(
      (p) => p.accountOwnerUserId === ownerUserId || p.learnerUserId === ownerUserId
    );
  }

  public createLearnerProfile(profile: LearnerProfile): LearnerProfile {
    this.learnerProfiles.set(profile.id, profile);
    return profile;
  }

  public updateLearnerProfile(id: string, updates: Partial<LearnerProfile>): LearnerProfile | undefined {
    const existing = this.learnerProfiles.get(id);
    if (!existing) return undefined;

    // Sanitize updates: strip undefined fields so partial PATCH never erases required attributes
    const cleanUpdates: Partial<LearnerProfile> = {};
    for (const key of Object.keys(updates) as Array<keyof LearnerProfile>) {
      if (updates[key] !== undefined) {
        (cleanUpdates as any)[key] = updates[key];
      }
    }

    const updated = { ...existing, ...cleanUpdates, updatedAt: new Date().toISOString() };
    this.learnerProfiles.set(id, updated);
    return updated;
  }

  public deleteLearnerProfile(id: string): boolean {
    return this.learnerProfiles.delete(id);
  }

  // --- Deprecated MemberProfile Aliases (Preserved for compatibility) ---
  public findMemberProfileById(id: string): LearnerProfile | undefined {
    return this.findLearnerProfileById(id);
  }

  public findProfilesForOwner(ownerUserId: string): LearnerProfile[] {
    return this.findLearnerProfilesForOwner(ownerUserId);
  }

  public createMemberProfile(profile: LearnerProfile): LearnerProfile {
    return this.createLearnerProfile(profile);
  }

  public updateMemberProfile(id: string, updates: Partial<LearnerProfile>): LearnerProfile | undefined {
    return this.updateLearnerProfile(id, updates);
  }

  // --- Guardian Consents & Relationships ---
  public findRelationship(pupilUserId: string, guardianUserId: string): GuardianRelationship | undefined {
    for (const rel of this.relationships.values()) {
      if (rel.pupilUserId === pupilUserId && rel.guardianUserId === guardianUserId) {
        return rel;
      }
    }
    return undefined;
  }

  public findConsentByPupilId(pupilId: string): GuardianConsent | undefined {
    for (const consent of this.consents.values()) {
      if (consent.pupilUserId === pupilId) return consent;
    }
    return undefined;
  }

  public findConsentByTokenHash(tokenHash: string): GuardianConsent | undefined {
    for (const consent of this.consents.values()) {
      if (consent.verificationProofHash === tokenHash) return consent;
    }
    return undefined;
  }

  public createGuardianConsent(consent: GuardianConsent): GuardianConsent {
    this.consents.set(consent.id, consent);
    return consent;
  }

  public updateGuardianConsent(id: string, updates: Partial<GuardianConsent>): GuardianConsent | undefined {
    const existing = this.consents.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    this.consents.set(id, updated);
    return updated;
  }

  // --- Educator Operations ---
  public findAssignment(assignmentId: string): EducatorAssignment | undefined {
    return this.assignments.get(assignmentId);
  }

  public findAssignmentForEducatorAndLearner(educatorUserId: string, learnerProfileId: string): EducatorAssignment | undefined {
    for (const assignment of this.assignments.values()) {
      const targetId = assignment.learnerProfileId || assignment.memberProfileId;
      if (assignment.educatorUserId === educatorUserId && targetId === learnerProfileId && assignment.isActive) {
        return assignment;
      }
    }
    return undefined;
  }

  // Deprecated alias
  public findAssignmentForEducatorAndMember(educatorUserId: string, memberProfileId: string): EducatorAssignment | undefined {
    return this.findAssignmentForEducatorAndLearner(educatorUserId, memberProfileId);
  }

  public findAssignmentsForEducator(educatorId: string): EducatorAssignment[] {
    return Array.from(this.assignments.values()).filter(
      (a) => a.educatorUserId === educatorId && a.isActive
    );
  }

  public createEducatorAssignment(assignment: EducatorAssignment): EducatorAssignment {
    this.assignments.set(assignment.id, assignment);
    return assignment;
  }

  public createLessonNote(note: LessonNote): LessonNote {
    this.lessonNotes.set(note.id, note);
    return note;
  }

  public getNotesForLearner(
    learnerProfileId: string,
    callerRole?: string,
    callerUserId?: string
  ): LessonNote[] {
    return Array.from(this.lessonNotes.values())
      .filter((n) => {
        const matchesProfile = (n.learnerProfileId || n.memberProfileId) === learnerProfileId;
        if (!matchesProfile) return false;

        const noteVis = n.visibility || 'shared_with_learner';

        // Pupils and Parents can only see notes intended for learner/guardian
        if (callerRole === 'pupil' || callerRole === 'parent_guardian') {
          return noteVis === 'shared_with_learner';
        }

        // Educators can see shared notes and educator-only notes
        if (callerRole === 'educator') {
          return noteVis === 'shared_with_learner' || noteVis === 'educator_only';
        }

        // Administrators can see all notes
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Deprecated alias
  public getNotesForMember(memberProfileId: string, callerRole?: string): LessonNote[] {
    return this.getNotesForLearner(memberProfileId, callerRole);
  }

  // --- Email Verification Tokens ---
  public saveVerificationToken(userId: string, email: string, tokenHash: string, expiresAt: string): void {
    this.verificationTokens.set(tokenHash, { userId, email, tokenHash, expiresAt });
  }

  public consumeVerificationToken(tokenHash: string): { userId: string; email: string } | undefined {
    const record = this.verificationTokens.get(tokenHash);
    if (!record) return undefined;
    if (new Date(record.expiresAt).getTime() < Date.now()) {
      this.verificationTokens.delete(tokenHash);
      return undefined;
    }
    this.verificationTokens.delete(tokenHash);
    return { userId: record.userId, email: record.email };
  }

  // --- Audit Events ---
  public logAuditEvent(event: AuditEvent): void {
    this.auditEvents.push(event);
    if (this.auditEvents.length > 5000) {
      this.auditEvents.shift();
    }
  }

  // --- Data Subject Requests (GDPR) ---
  public createDsr(request: DataSubjectRequest): DataSubjectRequest {
    this.dataSubjectRequests.set(request.id, request);
    return request;
  }

  public findDsrsForUser(userId: string): DataSubjectRequest[] {
    return Array.from(this.dataSubjectRequests.values()).filter((r) => r.userId === userId || r.requesterUserId === userId);
  }

  // --- Session Management ---
  public createSession(session: UserSession): UserSession {
    this.sessions.set(session.sessionTokenHash, session);
    return session;
  }

  public findSession(tokenHash: string): UserSession | undefined {
    const session = this.sessions.get(tokenHash);
    if (!session || session.isRevoked) return undefined;
    if (new Date(session.expiresAt).getTime() < Date.now()) {
      session.isRevoked = true;
      return undefined;
    }
    session.lastActivityAt = new Date().toISOString();
    return session;
  }

  public findUserBySession(rawToken: string): User | undefined {
    const tokenHash = computeSha256(rawToken);
    const session = this.findSession(tokenHash);
    if (!session) return undefined;
    const user = this.findUserById(session.userId);
    if (!user || user.status === 'suspended' || user.status === 'deleted') {
      return undefined;
    }
    return user;
  }

  public revokeSession(tokenHash: string): void {
    const session = this.sessions.get(tokenHash);
    if (session) session.isRevoked = true;
  }

  public revokeAllUserSessions(userId: string): void {
    for (const session of this.sessions.values()) {
      if (session.userId === userId) {
        session.isRevoked = true;
      }
    }
  }
}

export const userStore = new UserStore();

