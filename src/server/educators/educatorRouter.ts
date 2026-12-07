import { Router, Request, Response } from 'express';
import { educatorStore } from './educatorStore';
import { userStore } from '../auth/userStore';
import { moduleStore } from '../modules/moduleStore';
import { requireAuth } from '../auth/authRouter';
import {
  canViewEducator,
  canCreateEducator,
  canEditEducator,
  canEnableEducator,
  canDisableEducator,
  canSuspendEducator,
  canArchiveEducator,
  canDeleteEducator,
  canManageEducatorAssignments,
  canTransferEducatorModules,
  canViewEducatorAnalytics,
} from '../auth/authorization';
import {
  generateSecureToken,
  computeSha256,
  hashPassword,
  calculateAgeCategory,
} from '../auth/cryptoUtils';
import { User, EducatorAssignment, AuthenticationIdentity, UserSession } from '../../types/userManagement';
import {
  EducatorProfile,
  EducatorType,
  QualificationStatus,
  SafeguardingStatus,
} from '../../types/educatorManagement';

export const educatorRouter = Router();

// ============================================================================
// 1. INVITATION VERIFICATION & ACCEPTANCE (PUBLIC ENDPOINTS)
// ============================================================================

/**
 * Public endpoint to verify an educator invitation token.
 */
educatorRouter.get('/auth/invitations/verify', (req: Request, res: Response) => {
  const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  if (!token) {
    return res.status(400).json({ valid: false, error: 'Invitation token is required.' });
  }

  const invitation = educatorStore.findActiveInvitationByToken(token);
  if (!invitation) {
    return res.status(400).json({
      valid: false,
      error: 'Invitation link is invalid, expired, or has already been used.',
    });
  }

  const educatorUser = userStore.findUserByEmail(invitation.emailNormalized);
  const profile = educatorUser ? educatorStore.findProfileByUserId(educatorUser.id) : undefined;

  return res.json({
    valid: true,
    email: invitation.emailNormalized,
    firstName: educatorUser?.firstName || '',
    lastName: educatorUser?.lastName || '',
    professionalDisplayName: profile?.professionalDisplayName || (educatorUser ? `${educatorUser.firstName} ${educatorUser.lastName}` : ''),
    subjects: profile?.subjects || [],
    expiresAt: invitation.expiresAt,
  });
});

/**
 * Public endpoint to accept an educator invitation, set credentials, and establish consent.
 */
educatorRouter.post('/auth/invitations/accept', async (req: Request, res: Response) => {
  const {
    token,
    password,
    birthMonth,
    birthYear,
    approximateAgeGroup,
    termsAccepted,
    privacyPolicyAccepted,
    marketingConsent = false,
  } = req.body || {};

  if (!token || typeof token !== 'string') {
    return res.status(400).json({ error: 'Invitation token is required.' });
  }

  const invitation = educatorStore.findActiveInvitationByToken(token);
  if (!invitation) {
    return res.status(400).json({ error: 'Invitation link is invalid, expired, or has already been used.' });
  }

  if (!password || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'A secure password of at least 8 characters is required.' });
  }

  if (!termsAccepted || !privacyPolicyAccepted) {
    return res.status(400).json({ error: 'You must accept the Terms of Service and Privacy Policy to activate your account.' });
  }

  const parsedMonth = Number(birthMonth);
  const parsedYear = Number(birthYear);
  if (!parsedMonth || !parsedYear || parsedMonth < 1 || parsedMonth > 12 || parsedYear < 1920 || parsedYear > new Date().getFullYear()) {
    return res.status(400).json({ error: 'Valid birth month (1-12) and birth year are required.' });
  }

  const ageData = calculateAgeCategory(parsedMonth, parsedYear, 'GB');
  if (ageData.approximateAge < 18) {
    return res.status(400).json({ error: 'Educators and tutors must be at least 18 years of age.' });
  }

  const educatorUser = userStore.findUserByEmail(invitation.emailNormalized);
  if (!educatorUser || educatorUser.deletedAt) {
    return res.status(404).json({ error: 'Educator account record not found.' });
  }

  // 1. Establish authentication credentials
  const passwordHash = await hashPassword(password);
  const identityId = `ident_${Date.now()}_${generateSecureToken(4)}`;
  const identity: AuthenticationIdentity = {
    id: identityId,
    userId: educatorUser.id,
    provider: 'password',
    passwordHash,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  userStore.identities.set(identity.id, identity);

  // 2. Mark invitation as accepted
  educatorStore.acceptInvitation(invitation.id);

  // 3. Determine active vs pending safeguarding status
  const profile = educatorStore.findProfileByUserId(educatorUser.id);
  const isSafeguardingApproved = profile?.safeguardingStatus === 'approved';
  const newStatus = isSafeguardingApproved ? 'active' : 'pending_safeguarding_review';

  // 4. Update user record with actual supplied age and policy consent
  const now = new Date().toISOString();
  userStore.updateUser(educatorUser.id, {
    birthMonth: parsedMonth,
    birthYear: parsedYear,
    approximateAgeGroup: (approximateAgeGroup as any) || ageData.ageGroup,
    isEmailVerified: true,
    status: newStatus,
    termsAcceptedAt: now,
    privacyPolicyVersion: '2026-v2.1',
    privacyPolicyAcceptedAt: now,
    marketingConsent: Boolean(marketingConsent),
    marketingConsentUpdatedAt: now,
    updatedAt: now,
  });

  // 5. Issue session
  const rawSessionToken = generateSecureToken(32);
  const session: UserSession = {
    id: `sess_${Date.now()}_${generateSecureToken(4)}`,
    userId: educatorUser.id,
    sessionTokenHash: computeSha256(rawSessionToken),
    refreshTokenHash: computeSha256(generateSecureToken(32)),
    ipAddressHash: computeSha256(String(req.ip || '127.0.0.1')),
    userAgent: String(req.headers['user-agent'] || 'Unknown Browser'),
    isRevoked: false,
    lastActivityAt: now,
    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    createdAt: now,
  };
  userStore.createSession(session);

  educatorStore.logAuditEvent({
    id: `ea_${Date.now()}_${generateSecureToken(4)}`,
    educatorUserId: educatorUser.id,
    performedByUserId: educatorUser.id,
    action: 'educator_profile_updated',
    metadata: {
      action: 'invitation_accepted',
      status: newStatus,
      isEmailVerified: true,
    },
    occurredAt: now,
  });

  const updatedUser = userStore.findUserById(educatorUser.id);
  return res.status(200).json({
    user: updatedUser,
    profile,
    sessionToken: rawSessionToken,
    message: isSafeguardingApproved
      ? 'Invitation accepted and account activated successfully.'
      : 'Invitation accepted. Your account is pending final safeguarding/DBS review before full activation.',
  });
});

// ============================================================================
// 2. ANALYTICS (Ordered BEFORE /:id to prevent route shadowing)
// ============================================================================

educatorRouter.get(
  '/admin/educators/analytics',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    if (!canViewEducatorAnalytics(caller)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const metrics = educatorStore.calculateMetrics();
    res.json({ metrics });
  }
);

// ============================================================================
// 3. LIST & SEARCH EDUCATORS
// ============================================================================

educatorRouter.get(
  '/admin/educators',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    if (!canViewEducator(caller)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const {
      status,
      safeguardingStatus,
      qualificationStatus,
      subject,
      search,
      page,
      limit,
      sortBy,
      sortDir,
    } = req.query;

    const result = educatorStore.listEducators({
      status: typeof status === 'string' ? (status as any) : undefined,
      safeguardingStatus: typeof safeguardingStatus === 'string' ? (safeguardingStatus as any) : undefined,
      qualificationStatus: typeof qualificationStatus === 'string' ? (qualificationStatus as any) : undefined,
      subject: typeof subject === 'string' ? subject : undefined,
      search: typeof search === 'string' ? search : undefined,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
      sortBy: typeof sortBy === 'string' ? sortBy : 'createdAt',
      sortDir: sortDir === 'asc' ? 'asc' : 'desc',
    });

    res.json(result);
  }
);

// ============================================================================
// 4. CREATE / INVITE EDUCATOR
// ============================================================================

educatorRouter.post(
  '/admin/educators',
  requireAuth(['administrator']),
  async (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    if (!canCreateEducator(caller)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const {
      firstName,
      lastName,
      email,
      phoneNumber,
      professionalDisplayName,
      educatorType = 'teacher',
      subjects = ['Biology'],
      examBoards = ['AQA'],
      qualificationSummary = '',
      qualificationStatus = 'unreviewed',
      safeguardingStatus = 'unreviewed',
      countryCode = 'GB',
      internalNotes,
      expiresInDays = 14,
    } = req.body || {};

    if (!firstName || !lastName || !email) {
      return res.status(400).json({ error: 'First name, last name, and email are required.' });
    }

    const emailNormalized = email.trim().toLowerCase();

    // Check duplicate account
    const existing = userStore.findUserByEmail(emailNormalized);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email address already exists.' });
    }

    const educatorUserId = `usr_edu_${Date.now()}_${generateSecureToken(4)}`;
    // Note: Do NOT fabricate birth dates or policy acceptance timestamps prior to actual registration
    const newEducatorUser: User = {
      id: educatorUserId,
      email: emailNormalized,
      emailNormalized,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phoneNumber: phoneNumber ? String(phoneNumber).trim() : undefined,
      countryCode: countryCode || 'GB',
      preferredLanguage: 'en-GB',
      primaryRole: 'educator', // Strictly derived server-side
      status: 'invited', // Defaults to invited
      isEmailVerified: false,
      isPhoneVerified: false,
      marketingConsent: false,
      failedLoginAttempts: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    userStore.createUser(newEducatorUser);

    const profileId = `prof_edu_${Date.now()}_${generateSecureToken(4)}`;
    const newProfile: EducatorProfile = {
      id: profileId,
      userId: educatorUserId,
      professionalDisplayName: professionalDisplayName
        ? professionalDisplayName.trim()
        : `${firstName.trim()} ${lastName.trim()}`,
      educatorType: educatorType as EducatorType,
      subjects: Array.isArray(subjects) ? subjects : [subjects],
      examBoards: Array.isArray(examBoards) ? examBoards : [examBoards],
      qualificationSummary: qualificationSummary ? String(qualificationSummary).trim() : '',
      qualificationStatus: qualificationStatus as QualificationStatus,
      safeguardingStatus: safeguardingStatus as SafeguardingStatus,
      countryCode: countryCode || 'GB',
      internalNotes: internalNotes ? String(internalNotes).trim() : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    educatorStore.createProfile(newProfile);

    // Create single-use cryptographic invitation (atomically revoking any previous pending invitations)
    const { invitation, rawToken } = educatorStore.createInvitation({
      email: emailNormalized,
      invitedByUserId: caller.id,
      expiresInDays: Number(expiresInDays) || 14,
    });

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId,
      performedByUserId: caller.id,
      action: 'educator_invited',
      metadata: { email: emailNormalized, educatorType, profileId },
      occurredAt: new Date().toISOString(),
    });

    // Explicit test-only flag gating; never return token based on loose NODE_ENV checks
    const devToken = process.env.EXPOSE_DEV_INVITATION_TOKENS === 'true' ? rawToken : undefined;

    res.status(201).json({
      educator: {
        user: newEducatorUser,
        profile: newProfile,
        invitation: educatorStore.sanitizeInvitation(invitation),
      },
      devInvitationToken: devToken,
      message: 'Educator invited successfully. A single-use invitation token has been dispatched.',
    });
  }
);

// ============================================================================
// 5. GET EDUCATOR COMPLETE ADMINISTRATIVE PROFILE
// ============================================================================

educatorRouter.get(
  '/admin/educators/:id',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator' || educatorUser.deletedAt) {
      return res.status(404).json({ error: 'Educator not found' });
    }

    if (!canViewEducator(caller, educatorUser)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const profile = educatorStore.findProfileByUserId(educatorUser.id);
    const invitation = educatorStore.findInvitationByEmail(educatorUser.email);
    const assignments = userStore.findAssignmentsForEducator(educatorUser.id);
    const ownedModules = moduleStore.listModules({ ownerUserId: educatorUser.id });
    const auditEvents = educatorStore.getAuditEventsForEducator(educatorUser.id);

    // Filter active module access links
    const accessLinks = Array.from(moduleStore.accessLinks.values()).filter((l) => {
      const mod = moduleStore.findModuleById(l.moduleId);
      return mod && mod.ownerUserId === educatorUser.id;
    });

    res.json({
      user: educatorUser,
      profile,
      invitation: invitation ? educatorStore.sanitizeInvitation(invitation) : undefined,
      assignments,
      ownedModules,
      accessLinks,
      auditEvents,
    });
  }
);

// ============================================================================
// 6. PARTIAL PATCH UPDATE FOR EDUCATOR (STRICT ALLOWLIST)
// ============================================================================

const ALLOWED_EDUCATOR_PATCH_FIELDS = new Set([
  'firstName',
  'lastName',
  'phoneNumber',
  'professionalDisplayName',
  'educatorType',
  'subjects',
  'examBoards',
  'qualificationSummary',
  'qualificationStatus',
  'safeguardingStatus',
  'safeguardingDbsReference',
  'internalNotes',
  'countryCode',
]);

educatorRouter.patch(
  '/admin/educators/:id',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator' || educatorUser.deletedAt) {
      return res.status(404).json({ error: 'Educator not found' });
    }

    if (!canEditEducator(caller, educatorUser)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const payload = req.body || {};

    // Strict validation: Reject ANY unrecognized or immutable field
    for (const key of Object.keys(payload)) {
      if (!ALLOWED_EDUCATOR_PATCH_FIELDS.has(key)) {
        return res.status(400).json({ error: `Unrecognized or immutable field: '${key}'` });
      }
    }

    // Validate enum types if provided
    const validEducatorTypes = ['teacher', 'private_tutor', 'teaching_assistant', 'subject_specialist'];
    if (payload.educatorType && !validEducatorTypes.includes(payload.educatorType)) {
      return res.status(400).json({ error: `Invalid educatorType: '${payload.educatorType}'` });
    }

    const validQualificationStatuses = ['unreviewed', 'in_review', 'verified', 'rejected'];
    if (payload.qualificationStatus && !validQualificationStatuses.includes(payload.qualificationStatus)) {
      return res.status(400).json({ error: `Invalid qualificationStatus: '${payload.qualificationStatus}'` });
    }

    const validSafeguardingStatuses = ['unreviewed', 'in_review', 'approved', 'rejected', 'expired'];
    if (payload.safeguardingStatus && !validSafeguardingStatuses.includes(payload.safeguardingStatus)) {
      return res.status(400).json({ error: `Invalid safeguardingStatus: '${payload.safeguardingStatus}'` });
    }

    // Update User fields if provided
    const userUpdates: Partial<User> = {};
    if (payload.phoneNumber !== undefined) userUpdates.phoneNumber = payload.phoneNumber;
    if (payload.firstName !== undefined) userUpdates.firstName = payload.firstName;
    if (payload.lastName !== undefined) userUpdates.lastName = payload.lastName;

    if (Object.keys(userUpdates).length > 0) {
      userStore.updateUser(educatorUser.id, userUpdates);
    }

    // Update Profile fields
    let profile = educatorStore.findProfileByUserId(educatorUser.id);
    if (!profile) {
      profile = {
        id: `prof_${educatorUser.id}`,
        userId: educatorUser.id,
        professionalDisplayName: `${educatorUser.firstName} ${educatorUser.lastName}`,
        educatorType: 'teacher',
        subjects: ['Biology'],
        examBoards: ['AQA'],
        qualificationSummary: '',
        qualificationStatus: 'unreviewed',
        safeguardingStatus: 'unreviewed',
        countryCode: 'GB',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      educatorStore.createProfile(profile);
    }

    const profileUpdates: Partial<EducatorProfile> = {};
    if (payload.professionalDisplayName !== undefined) profileUpdates.professionalDisplayName = payload.professionalDisplayName;
    if (payload.educatorType !== undefined) profileUpdates.educatorType = payload.educatorType;
    if (payload.subjects !== undefined) profileUpdates.subjects = Array.isArray(payload.subjects) ? payload.subjects : [payload.subjects];
    if (payload.examBoards !== undefined) profileUpdates.examBoards = Array.isArray(payload.examBoards) ? payload.examBoards : [payload.examBoards];
    if (payload.qualificationSummary !== undefined) profileUpdates.qualificationSummary = payload.qualificationSummary;
    if (payload.qualificationStatus !== undefined) profileUpdates.qualificationStatus = payload.qualificationStatus;
    if (payload.safeguardingStatus !== undefined) {
      profileUpdates.safeguardingStatus = payload.safeguardingStatus;
      profileUpdates.safeguardingReviewedByUserId = caller.id;
      profileUpdates.safeguardingReviewedAt = new Date().toISOString();
    }
    if (payload.safeguardingDbsReference !== undefined) profileUpdates.safeguardingDbsReference = payload.safeguardingDbsReference;
    if (payload.internalNotes !== undefined) profileUpdates.internalNotes = payload.internalNotes;
    if (payload.countryCode !== undefined) profileUpdates.countryCode = payload.countryCode;

    const updatedProfile = educatorStore.updateProfile(profile.id, profileUpdates);

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'educator_profile_updated',
      metadata: { modifiedFields: Object.keys({ ...userUpdates, ...profileUpdates }) },
      occurredAt: new Date().toISOString(),
    });

    res.json({
      user: userStore.findUserById(educatorUser.id),
      profile: updatedProfile,
      message: 'Educator profile updated successfully.',
    });
  }
);

// ============================================================================
// 7. LIFECYCLE ACTIONS: ENABLE, DISABLE, SUSPEND, ARCHIVE, RESTORE, REMOVE
// ============================================================================

educatorRouter.post(
  '/admin/educators/:id/enable',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator' || educatorUser.deletedAt) {
      return res.status(404).json({ error: 'Educator not found' });
    }

    const profile = educatorStore.findProfileByUserId(educatorUser.id);
    const check = canEnableEducator(caller, educatorUser, profile);
    if (!check.allowed) {
      return res.status(400).json({ error: check.reason });
    }

    userStore.updateUser(educatorUser.id, { status: 'active' });

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'educator_enabled',
      occurredAt: new Date().toISOString(),
    });

    res.json({ status: 'active', message: 'Educator account enabled successfully.' });
  }
);

educatorRouter.post(
  '/admin/educators/:id/disable',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator' || educatorUser.deletedAt) {
      return res.status(404).json({ error: 'Educator not found' });
    }

    if (!canDisableEducator(caller, educatorUser)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { reason = 'Disabled by administrator' } = req.body || {};

    userStore.updateUser(educatorUser.id, { status: 'disabled' });
    // Revoke all active sessions
    userStore.revokeAllUserSessions(educatorUser.id);

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'educator_disabled',
      reason,
      occurredAt: new Date().toISOString(),
    });

    res.json({
      status: 'disabled',
      message: 'Educator disabled and all active sessions have been revoked.',
    });
  }
);

educatorRouter.post(
  '/admin/educators/:id/suspend',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator' || educatorUser.deletedAt) {
      return res.status(404).json({ error: 'Educator not found' });
    }

    if (!canSuspendEducator(caller, educatorUser)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { reason } = req.body || {};
    if (!reason || typeof reason !== 'string' || reason.trim() === '') {
      return res.status(400).json({ error: 'An administrative reason is required to suspend an educator.' });
    }

    userStore.updateUser(educatorUser.id, { status: 'suspended' });
    // Immediately revoke all sessions
    userStore.revokeAllUserSessions(educatorUser.id);

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'educator_suspended',
      reason: reason.trim(),
      occurredAt: new Date().toISOString(),
    });

    res.json({
      status: 'suspended',
      message: 'Educator suspended immediately and sessions terminated.',
    });
  }
);

educatorRouter.post(
  '/admin/educators/:id/archive',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator' || educatorUser.deletedAt) {
      return res.status(404).json({ error: 'Educator not found' });
    }

    if (!canArchiveEducator(caller, educatorUser)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { reason = 'Archived by administrator' } = req.body || {};

    userStore.updateUser(educatorUser.id, { status: 'archived' });
    userStore.revokeAllUserSessions(educatorUser.id);

    const profile = educatorStore.findProfileByUserId(educatorUser.id);
    if (profile) {
      educatorStore.updateProfile(profile.id, { archivedAt: new Date().toISOString() });
    }

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'educator_archived',
      reason,
      occurredAt: new Date().toISOString(),
    });

    res.json({
      status: 'archived',
      message: 'Educator account archived successfully.',
    });
  }
);

educatorRouter.post(
  '/admin/educators/:id/restore',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator') {
      return res.status(404).json({ error: 'Educator not found' });
    }

    const profile = educatorStore.findProfileByUserId(educatorUser.id);

    // Enforce enablement requirements: check email verification and safeguarding approval before activating
    const check = canEnableEducator(caller, educatorUser, profile);
    if (!check.allowed) {
      return res.status(400).json({
        error: check.reason || 'Cannot restore to active status: verification or safeguarding requirements are incomplete.',
      });
    }

    userStore.updateUser(educatorUser.id, { status: 'active', deletedAt: undefined });

    if (profile) {
      educatorStore.updateProfile(profile.id, { archivedAt: undefined });
    }

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'educator_restored',
      occurredAt: new Date().toISOString(),
    });

    res.json({
      status: 'active',
      message: 'Educator account restored to active status.',
    });
  }
);

educatorRouter.delete(
  '/admin/educators/:id',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator') {
      return res.status(404).json({ error: 'Educator not found' });
    }

    if (!canDeleteEducator(caller, educatorUser)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Check for existing records (modules, assignments, notes)
    const ownedModules = moduleStore.listModules({ ownerUserId: educatorUser.id });
    const assignments = userStore.findAssignmentsForEducator(educatorUser.id);
    const hasHistory = ownedModules.length > 0 || assignments.length > 0;

    if (hasHistory) {
      // Soft deletion / archival to preserve learner audit trail
      userStore.updateUser(educatorUser.id, {
        status: 'deleted',
        deletedAt: new Date().toISOString(),
      });
      userStore.revokeAllUserSessions(educatorUser.id);

      educatorStore.logAuditEvent({
        id: `ea_${Date.now()}_${generateSecureToken(4)}`,
        educatorUserId: educatorUser.id,
        performedByUserId: caller.id,
        action: 'educator_archived',
        reason: 'Soft-deleted due to existing modules and learner history.',
        occurredAt: new Date().toISOString(),
      });

      return res.json({
        status: 'archived',
        message: 'Educator account has historical learning records and was safely archived rather than permanently purged.',
      });
    }

    // Unused draft/invitation -> Hard delete
    userStore.users.delete(educatorUser.id);
    const profile = educatorStore.findProfileByUserId(educatorUser.id);
    if (profile) educatorStore.profiles.delete(profile.id);
    const invitation = educatorStore.findInvitationByEmail(educatorUser.email);
    if (invitation) educatorStore.invitations.delete(invitation.id);

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'educator_removed',
      reason: 'Unused invitation / draft account permanently deleted.',
      occurredAt: new Date().toISOString(),
    });

    res.json({
      status: 'deleted',
      message: 'Unused educator invitation removed permanently.',
    });
  }
);

// ============================================================================
// 8. INVITATION & SESSION ACTIONS
// ============================================================================

educatorRouter.post(
  '/admin/educators/:id/resend-invitation',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator') {
      return res.status(404).json({ error: 'Educator not found' });
    }

    // Atomically revokes all previous invitations and generates new token
    const { invitation, rawToken } = educatorStore.createInvitation({
      email: educatorUser.email,
      invitedByUserId: caller.id,
      expiresInDays: 14,
    });

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'educator_invitation_resent',
      occurredAt: new Date().toISOString(),
    });

    const devToken = process.env.EXPOSE_DEV_INVITATION_TOKENS === 'true' ? rawToken : undefined;

    res.json({
      invitation: educatorStore.sanitizeInvitation(invitation),
      devInvitationToken: devToken,
      message: 'Invitation resent successfully.',
    });
  }
);

educatorRouter.post(
  '/admin/educators/:id/revoke-sessions',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator') {
      return res.status(404).json({ error: 'Educator not found' });
    }

    userStore.revokeAllUserSessions(educatorUser.id);

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'educator_sessions_revoked',
      occurredAt: new Date().toISOString(),
    });

    res.json({ message: 'All active sessions for this educator have been revoked.' });
  }
);

// ============================================================================
// 9. ASSIGNMENT MANAGEMENT
// ============================================================================

educatorRouter.get(
  '/admin/educators/:id/assignments',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator') {
      return res.status(404).json({ error: 'Educator not found' });
    }

    const assignments = userStore.findAssignmentsForEducator(educatorUser.id);
    const enriched = assignments.map((a) => {
      const learnerId = a.learnerProfileId || a.memberProfileId;
      const learner = learnerId ? userStore.findLearnerProfileById(learnerId) : undefined;
      return {
        ...a,
        learner,
      };
    });

    res.json({ assignments: enriched });
  }
);

educatorRouter.post(
  '/admin/educators/:id/assignments',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator') {
      return res.status(404).json({ error: 'Educator not found' });
    }

    if (!canManageEducatorAssignments(caller)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { learnerProfileId, subject = 'Biology', courseId = 'aqa-bio-higher' } = req.body || {};
    if (!learnerProfileId) {
      return res.status(400).json({ error: 'learnerProfileId is required' });
    }

    // 1. Confirm educator is active
    if (educatorUser.status !== 'active') {
      return res.status(400).json({ error: 'Cannot create assignment: Educator account is not active.' });
    }

    // 2. Confirm safeguarding check is complete
    const profile = educatorStore.findProfileByUserId(educatorUser.id);
    if (!profile || profile.safeguardingStatus !== 'approved') {
      return res.status(400).json({ error: 'Cannot create assignment: Educator safeguarding check is not approved.' });
    }

    // 3. Confirm learner profile exists and is active
    const learner = userStore.findLearnerProfileById(learnerProfileId);
    if (!learner || !learner.isActive) {
      return res.status(404).json({ error: 'Learner profile not found or inactive.' });
    }

    // 4. Prevent duplicate active assignments
    const existing = userStore.findAssignmentForEducatorAndLearner(educatorUser.id, learnerProfileId);
    if (existing && existing.isActive) {
      return res.status(409).json({ error: 'An active assignment already exists for this educator and learner.' });
    }

    const assignment: EducatorAssignment = {
      id: `asn_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      learnerProfileId,
      memberProfileId: learnerProfileId,
      subject,
      courseId,
      isActive: true,
      assignedByUserId: caller.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    userStore.createEducatorAssignment(assignment);

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'assignment_created',
      metadata: { learnerProfileId, subject, assignmentId: assignment.id },
      occurredAt: new Date().toISOString(),
    });

    res.status(201).json({ assignment, message: 'Learner assigned to educator successfully.' });
  }
);

educatorRouter.post(
  '/admin/educators/:id/assignments/:assignmentId/revoke',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator') {
      return res.status(404).json({ error: 'Educator not found' });
    }

    const assignment = userStore.findAssignment(req.params.assignmentId);
    if (!assignment || assignment.educatorUserId !== educatorUser.id) {
      return res.status(404).json({ error: 'Assignment not found for this educator' });
    }

    assignment.isActive = false;
    assignment.updatedAt = new Date().toISOString();

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'assignment_revoked',
      metadata: { assignmentId: assignment.id },
      occurredAt: new Date().toISOString(),
    });

    res.json({ status: 'revoked', message: 'Assignment revoked successfully.' });
  }
);

// ============================================================================
// 10. MODULE OWNERSHIP & TRANSFER
// ============================================================================

educatorRouter.get(
  '/admin/educators/:id/modules',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator') {
      return res.status(404).json({ error: 'Educator not found' });
    }

    const modules = moduleStore.listModules({ ownerUserId: educatorUser.id });
    res.json({ modules });
  }
);

educatorRouter.post(
  '/admin/educators/:id/modules/:moduleId/transfer',
  requireAuth(['administrator']),
  (req: Request, res: Response) => {
    const caller: User = (req as any).user;
    if (!canTransferEducatorModules(caller)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const educatorUser = userStore.findUserById(req.params.id);
    if (!educatorUser || educatorUser.primaryRole !== 'educator') {
      return res.status(404).json({ error: 'Source educator not found' });
    }

    const mod = moduleStore.findModuleById(req.params.moduleId);
    if (!mod || mod.ownerUserId !== educatorUser.id) {
      return res.status(404).json({ error: 'Module not found or not owned by source educator' });
    }

    const { targetUserId, reason } = req.body || {};
    if (!targetUserId) {
      return res.status(400).json({ error: 'targetUserId is required (educator user ID or "platform")' });
    }

    if (targetUserId === 'platform') {
      mod.ownerUserId = 'platform';
      mod.ownerType = 'platform';
      mod.ownerName = 'Nila Curriculum Team';
    } else {
      const targetEducator = userStore.findUserById(targetUserId);
      if (!targetEducator || targetEducator.primaryRole !== 'educator' || targetEducator.status !== 'active') {
        return res.status(400).json({ error: 'Target educator must be an active educator account.' });
      }
      mod.ownerUserId = targetEducator.id;
      mod.ownerType = 'educator';
      mod.ownerName = `${targetEducator.firstName} ${targetEducator.lastName}`;
    }

    mod.updatedAt = new Date().toISOString();

    educatorStore.logAuditEvent({
      id: `ea_${Date.now()}_${generateSecureToken(4)}`,
      educatorUserId: educatorUser.id,
      performedByUserId: caller.id,
      action: 'module_ownership_transferred',
      reason,
      metadata: { moduleId: mod.id, previousOwner: educatorUser.id, newOwner: targetUserId },
      occurredAt: new Date().toISOString(),
    });

    res.json({ module: mod, message: 'Module ownership transferred successfully.' });
  }
);
