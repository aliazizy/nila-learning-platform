import { Router, Request, Response, NextFunction } from 'express';
import { userStore } from './userStore';
import {
  hashPassword,
  verifyPassword,
  calculateAgeCategory,
  generateSecureToken,
  computeSha256,
  anonymizeIpAddress,
  verifyGoogleIdToken,
} from './cryptoUtils';
import {
  canAccessLearnerProfile,
  canManageLearnerProfile,
  canAccessLessonNotes,
  canWriteLessonNote,
} from './authorization';
import {
  User,
  UserRole,
  AccountStatus,
  UserSession,
  LearnerProfile,
  AuditEvent,
  DataSubjectRequest,
} from '../../types/userManagement';

export const authRouter = Router();

// Middleware: Extract and authenticate active session
export async function authenticateSession(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : req.headers['x-session-token'];

  if (!token || typeof token !== 'string') {
    (req as any).user = null;
    (req as any).session = null;
    return next();
  }

  const tokenHash = computeSha256(token);
  const session = userStore.findSession(tokenHash);

  if (!session) {
    (req as any).user = null;
    (req as any).session = null;
    return next();
  }

  const user = userStore.findUserById(session.userId);
  if (!user || user.status === 'suspended' || user.status === 'deleted') {
    (req as any).user = null;
    (req as any).session = null;
    return next();
  }

  (req as any).user = user;
  (req as any).session = session;
  next();
}

export function requireAuth(roles?: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user: User | null = (req as any).user;
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (roles && !roles.includes(user.primaryRole)) {
      return res.status(403).json({ error: 'Insufficient permissions for this resource' });
    }

    next();
  };
}

export const optionalAuth = authenticateSession;

// ----------------------------------------------------------------------------
// 1. REGISTRATION WITH AGE-GATING & VERIFIABLE CONSENT DISPATCH
// ----------------------------------------------------------------------------
authRouter.post('/register', async (req, res) => {
  const {
    firstName,
    lastName,
    email,
    password,
    phoneNumber,
    birthMonth,
    birthYear,
    role = 'pupil',
    countryCode = 'GB',
    preferredLanguage = 'en-GB',
    guardianEmail,
    guardianRelationship = 'mother',
    termsAccepted,
    privacyPolicyVersion = '2026-v2.1',
    marketingConsent = false,
  } = req.body || {};

  if (!firstName || !lastName || !email || !password || !birthMonth || !birthYear) {
    return res.status(400).json({ error: 'Missing required registration fields' });
  }

  if (!termsAccepted) {
    return res.status(400).json({ error: 'You must review and accept the Terms of Service and Privacy Notice' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = userStore.findUserByEmail(normalizedEmail);

  // Anti-enumeration: generic response
  if (existing) {
    return res.status(200).json({
      status: 'pending_email_verification',
      message: 'If the provided email is eligible, a verification link has been dispatched.',
    });
  }

  const ageData = calculateAgeCategory(Number(birthMonth), Number(birthYear), countryCode);
  const targetRole: UserRole = role === 'parent_guardian' || role === 'educator' ? role : 'pupil';

  // For pupils below digital consent age, require linked parent
  const isUnderAgePupil = targetRole === 'pupil' && ageData.requiresParentalConsent;
  const accountStatus: AccountStatus = isUnderAgePupil ? 'pending_guardian_consent' : 'pending_email_verification';

  const userId = `usr_${Date.now()}_${generateSecureToken(4)}`;
  const passwordHash = await hashPassword(String(password));

  const newUser: User = {
    id: userId,
    email: normalizedEmail,
    emailNormalized: normalizedEmail,
    firstName: String(firstName).trim(),
    lastName: String(lastName).trim(),
    phoneNumber: phoneNumber ? String(phoneNumber).trim() : undefined,
    birthMonth: Number(birthMonth),
    birthYear: Number(birthYear),
    approximateAgeGroup: ageData.ageGroup,
    countryCode: countryCode.toUpperCase(),
    preferredLanguage,
    primaryRole: targetRole,
    status: accountStatus,
    isEmailVerified: false,
    isPhoneVerified: false,
    termsAcceptedAt: new Date().toISOString(),
    privacyPolicyVersion,
    privacyPolicyAcceptedAt: new Date().toISOString(),
    marketingConsent: Boolean(marketingConsent),
    marketingConsentUpdatedAt: new Date().toISOString(),
    failedLoginAttempts: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  userStore.createUser(newUser);
  userStore.createIdentity({
    id: `ident_${userId}_password`,
    userId,
    provider: 'password',
    passwordHash,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  // Create default Learner Profile for learning persona
  userStore.createLearnerProfile({
    id: `lrn_${userId}`,
    accountOwnerUserId: userId,
    learnerUserId: userId,
    displayName: newUser.firstName,
    avatarId: 'nila_spark_emerald',
    examBoard: 'AQA',
    tier: 'Higher',
    targetGrade: 8,
    currentGradeEstimate: 6.0,
    voicePitch: 1.05,
    voiceRate: 1.02,
    narratorVoice: 'InstantUK',
    aiProvider: 'mistral',
    aiModel: 'mistral-medium-3.5',
    isActive: false, // Inactive until verified
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  // If under-age pupil, dispatch guardian consent token
  let guardianConsentToken = '';
  let emailVerificationToken = '';

  if (isUnderAgePupil) {
    const parentEmailNormalized = guardianEmail ? String(guardianEmail).trim().toLowerCase() : '';
    guardianConsentToken = generateSecureToken(24);
    const tokenHash = computeSha256(guardianConsentToken);

    userStore.createGuardianConsent({
      id: `consent_${Date.now()}`,
      relationshipId: `rel_${userId}_guardian`,
      pupilUserId: userId,
      guardianUserId: '',
      guardianEmail: parentEmailNormalized,
      status: 'pending',
      verificationMethod: 'email_two_factor_link',
      privacyPolicyVersion,
      verificationProofHash: tokenHash,
      ipAddressHash: anonymizeIpAddress(req.ip || ''),
      userAgentSnippet: String(req.headers['user-agent'] || '').substring(0, 100),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } else {
    // Generate and store email verification token (TTL 24 hours)
    emailVerificationToken = generateSecureToken(24);
    const emailTokenHash = computeSha256(emailVerificationToken);
    const expiresAt = new Date(Date.now() + 24 * 3600000).toISOString();
    userStore.saveVerificationToken(userId, normalizedEmail, emailTokenHash, expiresAt);
  }

  // Audit event
  userStore.logAuditEvent({
    id: `audit_${Date.now()}`,
    actorUserId: userId,
    actorRole: targetRole,
    ipAddressHash: anonymizeIpAddress(req.ip || ''),
    eventType: 'USER_REGISTERED',
    resourceType: 'user',
    resourceId: userId,
    payload: { role: targetRole, status: accountStatus, underAge: isUnderAgePupil },
    isSystemEvent: false,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({
    status: accountStatus,
    userId,
    approximateAgeGroup: ageData.ageGroup,
    requiresParentApproval: isUnderAgePupil,
    message: isUnderAgePupil
      ? `Account created. Because you are under ${ageData.digitalConsentThresholdAge}, an approval request has been sent to your parent/guardian.`
      : 'Account created. Please verify your email address to activate your account.',
  });
});

// ----------------------------------------------------------------------------
// 2. EMAIL VERIFICATION ENDPOINT
// ----------------------------------------------------------------------------
authRouter.post('/verify-email', async (req, res) => {
  const { token } = req.body || {};

  if (!token || typeof token !== 'string') {
    return res.status(400).json({ error: 'Missing verification token' });
  }

  const tokenHash = computeSha256(token.trim());
  const record = userStore.consumeVerificationToken(tokenHash);

  if (!record) {
    return res.status(400).json({ error: 'Invalid or expired email verification token' });
  }

  const user = userStore.findUserById(record.userId);
  if (!user) {
    return res.status(404).json({ error: 'User account not found' });
  }

  // Activate account and mark email verified
  userStore.updateUser(user.id, {
    status: 'active',
    isEmailVerified: true,
  });

  // Activate learner profile
  const profiles = userStore.findLearnerProfilesForOwner(user.id);
  if (profiles[0]) {
    userStore.updateLearnerProfile(profiles[0].id, { isActive: true });
  }

  userStore.logAuditEvent({
    id: `audit_${Date.now()}`,
    actorUserId: user.id,
    actorRole: user.primaryRole,
    ipAddressHash: anonymizeIpAddress(req.ip || ''),
    eventType: 'EMAIL_VERIFIED',
    resourceType: 'user',
    resourceId: user.id,
    payload: { email: user.email },
    isSystemEvent: false,
    createdAt: new Date().toISOString(),
  });

  res.json({
    status: 'email_verified',
    message: 'Your email has been verified and your account is now active. You may now sign in.',
  });
});

// ----------------------------------------------------------------------------
// 3. LOGIN (Email & Password with strict status enforcement & lockout)
// ----------------------------------------------------------------------------
authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'Please enter both email and password' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = userStore.findUserByEmail(normalizedEmail);

  // Check account lockout
  if (user?.lockoutUntil && new Date(user.lockoutUntil).getTime() > Date.now()) {
    const remainingMins = Math.ceil((new Date(user.lockoutUntil).getTime() - Date.now()) / 60000);
    return res.status(429).json({
      error: `Account temporarily locked due to repeated failed logins. Please try again in ${remainingMins} minutes.`,
    });
  }

  let isMatch = false;
  if (user) {
    const identity = userStore.findIdentity(user.id, 'password');
    if (identity?.passwordHash) {
      isMatch = await verifyPassword(String(password), identity.passwordHash);
    }
  } else {
    await verifyPassword(String(password), '');
  }

  if (!user || !isMatch) {
    if (user) {
      const attempts = (user.failedLoginAttempts || 0) + 1;
      const updates: Partial<User> = { failedLoginAttempts: attempts };
      if (attempts >= 5) {
        updates.lockoutUntil = new Date(Date.now() + 15 * 60000).toISOString();
      }
      userStore.updateUser(user.id, updates);
    }
    return res.status(401).json({ error: 'Invalid email address or password' });
  }

  // Enforce account status checks
  if (user.status === 'pending_email_verification') {
    return res.status(403).json({
      error: 'Please verify your email address to activate your account.',
      status: 'pending_email_verification',
    });
  }

  if (user.status === 'pending_guardian_consent') {
    return res.status(403).json({
      error: 'Parental consent pending. Please ask your parent or legal guardian to complete the approval link sent to their email.',
      status: 'pending_guardian_consent',
    });
  }

  if (user.status === 'suspended') {
    return res.status(403).json({ error: 'This account has been suspended by an administrator.' });
  }

  if (user.status !== 'active') {
    return res.status(403).json({ error: `Account is not active (Status: ${user.status}).` });
  }

  // Reset failed attempts
  userStore.updateUser(user.id, {
    failedLoginAttempts: 0,
    lockoutUntil: undefined,
    lastLoginAt: new Date().toISOString(),
  });

  // Issue high-entropy session tokens
  const sessionToken = generateSecureToken(32);
  const refreshToken = generateSecureToken(48);

  const session: UserSession = {
    id: `sess_${Date.now()}`,
    userId: user.id,
    sessionTokenHash: computeSha256(sessionToken),
    refreshTokenHash: computeSha256(refreshToken),
    ipAddressHash: anonymizeIpAddress(req.ip || ''),
    userAgent: String(req.headers['user-agent'] || '').substring(0, 100),
    isRevoked: false,
    lastActivityAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    createdAt: new Date().toISOString(),
  };

  userStore.createSession(session);
  const profiles = userStore.findLearnerProfilesForOwner(user.id);

  userStore.logAuditEvent({
    id: `audit_${Date.now()}`,
    actorUserId: user.id,
    actorRole: user.primaryRole,
    ipAddressHash: anonymizeIpAddress(req.ip || ''),
    eventType: 'USER_LOGGED_IN',
    resourceType: 'session',
    resourceId: session.id,
    payload: { provider: 'password' },
    isSystemEvent: false,
    createdAt: new Date().toISOString(),
  });

  res.json({
    status: 'ok',
    sessionToken,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      primaryRole: user.primaryRole,
      status: user.status,
      approximateAgeGroup: user.approximateAgeGroup,
      marketingConsent: user.marketingConsent,
    },
    profiles,
  });
});

// ----------------------------------------------------------------------------
// 4. GOOGLE OAUTH / OIDC (Cryptographic ID Token Verification)
// ----------------------------------------------------------------------------
authRouter.post('/google', async (req, res) => {
  const { idToken } = req.body || {};

  if (!idToken || typeof idToken !== 'string') {
    return res.status(400).json({ error: 'Missing Google ID token in request payload' });
  }

  const verifiedPayload = await verifyGoogleIdToken(idToken);
  if (!verifiedPayload || !verifiedPayload.emailVerified) {
    return res.status(401).json({ error: 'Invalid, unverified, or expired Google ID token' });
  }

  const normalizedEmail = verifiedPayload.email;
  let user = userStore.findUserByEmail(normalizedEmail);

  if (!user) {
    const userId = `usr_g_${Date.now()}`;
    const nameParts = (verifiedPayload.name || 'Google User').split(' ');
    const firstName = nameParts[0] || 'Google';
    const lastName = nameParts.slice(1).join(' ') || 'User';

    user = {
      id: userId,
      email: normalizedEmail,
      emailNormalized: normalizedEmail,
      firstName,
      lastName,
      birthMonth: 1,
      birthYear: 1995,
      approximateAgeGroup: 'adult_18_plus',
      countryCode: 'GB',
      preferredLanguage: 'en-GB',
      primaryRole: 'parent_guardian',
      status: 'active',
      isEmailVerified: true,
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

    userStore.createUser(user);
    userStore.createLearnerProfile({
      id: `lrn_${userId}`,
      accountOwnerUserId: userId,
      learnerUserId: userId,
      displayName: firstName,
      avatarId: 'nila_spark_emerald',
      examBoard: 'AQA',
      tier: 'Higher',
      targetGrade: 8,
      currentGradeEstimate: 6.0,
      voicePitch: 1.05,
      voiceRate: 1.02,
      narratorVoice: 'InstantUK',
      aiProvider: 'mistral',
      aiModel: 'mistral-medium-3.5',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  const googleIdentity = userStore.findIdentity(user.id, 'google');
  if (!googleIdentity) {
    userStore.createIdentity({
      id: `ident_${user.id}_google`,
      userId: user.id,
      provider: 'google',
      providerSubjectId: verifiedPayload.sub,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  const sessionToken = generateSecureToken(32);
  const refreshToken = generateSecureToken(48);

  const session: UserSession = {
    id: `sess_g_${Date.now()}`,
    userId: user.id,
    sessionTokenHash: computeSha256(sessionToken),
    refreshTokenHash: computeSha256(refreshToken),
    ipAddressHash: anonymizeIpAddress(req.ip || ''),
    userAgent: String(req.headers['user-agent'] || '').substring(0, 100),
    isRevoked: false,
    lastActivityAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    createdAt: new Date().toISOString(),
  };

  userStore.createSession(session);
  const profiles = userStore.findLearnerProfilesForOwner(user.id);

  res.json({
    status: 'ok',
    sessionToken,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      primaryRole: user.primaryRole,
      status: user.status,
      approximateAgeGroup: user.approximateAgeGroup,
    },
    profiles,
  });
});

// ----------------------------------------------------------------------------
// 5. VERIFIABLE PARENTAL CONSENT (Approve / Revoke)
// ----------------------------------------------------------------------------
authRouter.post('/guardian/consent/approve', async (req, res) => {
  const { consentToken, parentName, relationshipType = 'mother', allowEducators = true } = req.body || {};

  if (!consentToken) {
    return res.status(400).json({ error: 'Missing consent verification token' });
  }

  const tokenHash = computeSha256(String(consentToken));
  const consent = userStore.findConsentByTokenHash(tokenHash);

  if (!consent) {
    return res.status(404).json({ error: 'Invalid or expired parental consent token' });
  }

  if (consent.status === 'granted') {
    return res.json({ status: 'already_granted', message: 'Parental consent has already been granted.' });
  }

  const pupil = userStore.findUserById(consent.pupilUserId);
  if (!pupil) {
    return res.status(404).json({ error: 'Pupil account not found' });
  }

  userStore.updateGuardianConsent(consent.id, {
    status: 'granted',
    guardianName: parentName ? String(parentName).trim() : consent.guardianName || 'Parent/Guardian',
    consentGrantedAt: new Date().toISOString(),
    notes: `Verified via email link. Allow educators: ${allowEducators}. Relationship: ${relationshipType}`,
  });

  userStore.updateUser(pupil.id, {
    status: 'active',
    isEmailVerified: true,
  });

  const profiles = userStore.findLearnerProfilesForOwner(pupil.id);
  if (profiles[0]) {
    userStore.updateLearnerProfile(profiles[0].id, { isActive: true });
  }

  userStore.logAuditEvent({
    id: `audit_${Date.now()}`,
    actorUserId: pupil.id,
    actorRole: 'parent_guardian',
    ipAddressHash: anonymizeIpAddress(req.ip || ''),
    eventType: 'GUARDIAN_CONSENT_GRANTED',
    resourceType: 'guardian_consent',
    resourceId: consent.id,
    payload: { pupilId: pupil.id, relationshipType },
    isSystemEvent: false,
    createdAt: new Date().toISOString(),
  });

  res.json({
    status: 'consent_granted',
    pupilId: pupil.id,
    pupilName: `${pupil.firstName} ${pupil.lastName}`,
    message: `Parental consent successfully recorded. ${pupil.firstName}'s account is now fully active!`,
  });
});

authRouter.post('/guardian/consent/revoke', requireAuth(['parent_guardian', 'administrator']), async (req, res) => {
  const { pupilUserId, reason } = req.body || {};
  const caller: User = (req as any).user;

  if (!pupilUserId) {
    return res.status(400).json({ error: 'Missing pupil user ID' });
  }

  // ABAC: Check registered guardian relationship
  if (caller.primaryRole !== 'administrator') {
    const relationship = userStore.findRelationship(String(pupilUserId), caller.id);
    if (!relationship) {
      return res.status(403).json({
        error: 'Forbidden: You do not have a registered parental relationship with this student.',
      });
    }
  }

  const consent = userStore.findConsentByPupilId(String(pupilUserId));
  if (consent) {
    userStore.updateGuardianConsent(consent.id, {
      status: 'revoked',
      consentRevokedAt: new Date().toISOString(),
      notes: reason ? String(reason) : 'Consent revoked by parent',
    });
  }

  userStore.updateUser(String(pupilUserId), {
    status: 'suspended',
  });

  userStore.logAuditEvent({
    id: `audit_${Date.now()}`,
    actorUserId: caller.id,
    actorRole: caller.primaryRole,
    ipAddressHash: anonymizeIpAddress(req.ip || ''),
    eventType: 'GUARDIAN_CONSENT_REVOKED',
    resourceType: 'user',
    resourceId: String(pupilUserId),
    payload: { reason },
    isSystemEvent: false,
    createdAt: new Date().toISOString(),
  });

  res.json({ status: 'consent_revoked', message: 'Parental consent revoked and student learning access suspended.' });
});

// ----------------------------------------------------------------------------
// 6. SESSION & CURRENT USER PROFILE
// ----------------------------------------------------------------------------
authRouter.get('/me', requireAuth(), (req, res) => {
  const user: User = (req as any).user;
  const profiles = userStore.findLearnerProfilesForOwner(user.id);
  const dsrs = userStore.findDsrsForUser(user.id);

  res.json({
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phoneNumber: user.phoneNumber,
      primaryRole: user.primaryRole,
      status: user.status,
      approximateAgeGroup: user.approximateAgeGroup,
      marketingConsent: user.marketingConsent,
      privacyPolicyVersion: user.privacyPolicyVersion,
    },
    profiles,
    dataSubjectRequests: dsrs,
  });
});

authRouter.post('/logout', requireAuth(), (req, res) => {
  const session: UserSession = (req as any).session;
  if (session) {
    userStore.revokeSession(session.sessionTokenHash);
  }
  res.json({ status: 'logged_out' });
});

authRouter.post('/logout-all', requireAuth(), (req, res) => {
  const user: User = (req as any).user;
  userStore.revokeAllUserSessions(user.id);
  res.json({ status: 'all_sessions_revoked', message: 'Logged out from all devices successfully.' });
});

// ----------------------------------------------------------------------------
// 7. LEARNER PROFILE MANAGEMENT (Canonical /learner-profiles & Deprecated /members)
// ----------------------------------------------------------------------------

// Canonical: GET /api/v1/learner-profiles
authRouter.get('/learner-profiles', requireAuth(['parent_guardian', 'administrator', 'pupil']), (req, res) => {
  const user: User = (req as any).user;
  const profiles = userStore.findLearnerProfilesForOwner(user.id);
  res.json({ profiles });
});

// Compatibility Alias: GET /api/v1/members
authRouter.get('/members', requireAuth(['parent_guardian', 'administrator', 'pupil']), (req, res) => {
  res.setHeader('X-Deprecated-Endpoint', '/api/v1/members is deprecated. Use /api/v1/learner-profiles instead.');
  const user: User = (req as any).user;
  const profiles = userStore.findLearnerProfilesForOwner(user.id);
  res.json({ profiles });
});

// Canonical: POST /api/v1/learner-profiles
authRouter.post('/learner-profiles', requireAuth(['parent_guardian', 'administrator']), (req, res) => {
  const user: User = (req as any).user;
  const { displayName, examBoard = 'AQA', tier = 'Higher', targetGrade = 8 } = req.body || {};

  if (!displayName) {
    return res.status(400).json({ error: 'Display name is required' });
  }

  const profile = userStore.createLearnerProfile({
    id: `lrn_${Date.now()}_${generateSecureToken(4)}`,
    accountOwnerUserId: user.id,
    displayName: String(displayName).trim(),
    avatarId: 'nila_spark_emerald',
    examBoard,
    tier,
    targetGrade: Number(targetGrade) || 8,
    currentGradeEstimate: 6.0,
    voicePitch: 1.05,
    voiceRate: 1.02,
    narratorVoice: 'InstantUK',
    aiProvider: 'mistral',
    aiModel: 'mistral-medium-3.5',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  res.status(201).json({ profile });
});

// Compatibility Alias: POST /api/v1/members
authRouter.post('/members', requireAuth(['parent_guardian', 'administrator']), (req, res) => {
  res.setHeader('X-Deprecated-Endpoint', '/api/v1/members is deprecated. Use /api/v1/learner-profiles instead.');
  const user: User = (req as any).user;
  const { displayName, examBoard = 'AQA', tier = 'Higher', targetGrade = 8 } = req.body || {};

  if (!displayName) {
    return res.status(400).json({ error: 'Display name is required' });
  }

  const profile = userStore.createLearnerProfile({
    id: `lrn_${Date.now()}_${generateSecureToken(4)}`,
    accountOwnerUserId: user.id,
    displayName: String(displayName).trim(),
    avatarId: 'nila_spark_emerald',
    examBoard,
    tier,
    targetGrade: Number(targetGrade) || 8,
    currentGradeEstimate: 6.0,
    voicePitch: 1.05,
    voiceRate: 1.02,
    narratorVoice: 'InstantUK',
    aiProvider: 'mistral',
    aiModel: 'mistral-medium-3.5',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  res.status(201).json({ profile });
});

// Canonical: GET /api/v1/learner-profiles/:id
authRouter.get('/learner-profiles/:id', requireAuth(), (req, res) => {
  const caller: User = (req as any).user;
  const profileId = req.params.id;

  if (!canAccessLearnerProfile(caller, profileId)) {
    return res.status(403).json({ error: 'Forbidden: You do not have permission to view this learner profile.' });
  }

  const profile = userStore.findLearnerProfileById(profileId);
  if (!profile) {
    return res.status(404).json({ error: 'Learner profile not found' });
  }

  res.json({ profile });
});

// Canonical: PATCH /api/v1/learner-profiles/:id
authRouter.patch('/learner-profiles/:id', requireAuth(), (req, res) => {
  const caller: User = (req as any).user;
  const profileId = req.params.id;

  if (!canManageLearnerProfile(caller, profileId)) {
    return res.status(403).json({ error: 'Forbidden: You do not have permission to manage this learner profile.' });
  }

  const { displayName, examBoard, tier, targetGrade, voicePitch, voiceRate, narratorVoice, aiProvider, aiModel } = req.body || {};
  
  // Conditionally build partial update payload without undefined keys
  const patchPayload: Partial<LearnerProfile> = {};
  if (displayName !== undefined && String(displayName).trim()) patchPayload.displayName = String(displayName).trim();
  if (examBoard !== undefined) patchPayload.examBoard = examBoard;
  if (tier !== undefined) patchPayload.tier = tier;
  if (targetGrade !== undefined) patchPayload.targetGrade = Number(targetGrade);
  if (voicePitch !== undefined) patchPayload.voicePitch = Number(voicePitch);
  if (voiceRate !== undefined) patchPayload.voiceRate = Number(voiceRate);
  if (narratorVoice !== undefined) patchPayload.narratorVoice = String(narratorVoice);
  if (aiProvider !== undefined) patchPayload.aiProvider = aiProvider;
  if (aiModel !== undefined) patchPayload.aiModel = String(aiModel);

  const updated = userStore.updateLearnerProfile(profileId, patchPayload);

  if (!updated) {
    return res.status(404).json({ error: 'Learner profile not found' });
  }

  res.json({ profile: updated });
});

// ----------------------------------------------------------------------------
// 8. EDUCATOR ASSIGNMENTS & LESSON NOTES (Strict ABAC & Assignment Validation)
// ----------------------------------------------------------------------------
authRouter.get('/educators/pupils', requireAuth(['educator', 'administrator']), (req, res) => {
  const user: User = (req as any).user;
  const assignments = userStore.findAssignmentsForEducator(user.id);
  res.json({ assignments });
});

authRouter.post('/educators/notes', requireAuth(['educator', 'administrator']), (req, res) => {
  const caller: User = (req as any).user;
  const { assignmentId, topicId, summaryText, identifiedMisconceptions = [], recommendedHomework, visibility = 'shared_with_learner' } = req.body || {};

  if (!assignmentId || !summaryText) {
    return res.status(400).json({ error: 'Missing assignmentId or summaryText' });
  }

  const authResult = canWriteLessonNote(caller, String(assignmentId));
  if (!authResult.allowed || !authResult.assignment) {
    return res.status(403).json({ error: authResult.error || 'Forbidden' });
  }

  const assignment = authResult.assignment;
  const learnerProfileId = assignment.learnerProfileId || assignment.memberProfileId;

  const note = userStore.createLessonNote({
    id: `note_${Date.now()}`,
    assignmentId: assignment.id,
    educatorUserId: caller.id,
    educatorName: `${caller.firstName} ${caller.lastName}`,
    learnerProfileId,
    topicId: topicId || 'cell_biology',
    summaryText: String(summaryText).trim(),
    identifiedMisconceptions: Array.isArray(identifiedMisconceptions) ? identifiedMisconceptions : [],
    recommendedHomework: recommendedHomework ? String(recommendedHomework).trim() : undefined,
    visibility: ['shared_with_learner', 'educator_only', 'safeguarding_confidential'].includes(visibility)
      ? visibility
      : 'shared_with_learner',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  res.status(201).json({ note });
});

// Canonical: GET /api/v1/learner-profiles/:id/lesson-notes
authRouter.get('/learner-profiles/:id/lesson-notes', requireAuth(), (req, res) => {
  const caller: User = (req as any).user;
  const learnerProfileId = req.params.id;

  if (!canAccessLessonNotes(caller, learnerProfileId)) {
    return res.status(403).json({
      error: 'Forbidden: You do not have permission to view this learner profile’s lesson notes.',
    });
  }

  const notes = userStore.getNotesForLearner(learnerProfileId, caller.primaryRole, caller.id);
  res.json({ notes });
});

// Compatibility Alias: GET /api/v1/members/:id/notes
authRouter.get('/members/:id/notes', requireAuth(), (req, res) => {
  res.setHeader('X-Deprecated-Endpoint', '/api/v1/members/:id/notes is deprecated. Use /api/v1/learner-profiles/:id/lesson-notes instead.');
  const caller: User = (req as any).user;
  const learnerProfileId = req.params.id;

  if (!canAccessLessonNotes(caller, learnerProfileId)) {
    return res.status(403).json({
      error: 'Forbidden: You do not have permission to view this learner’s lesson notes.',
    });
  }

  const notes = userStore.getNotesForLearner(learnerProfileId, caller.primaryRole, caller.id);
  res.json({ notes });
});

// ----------------------------------------------------------------------------
// 9. GDPR DATA SUBJECT REQUESTS (Export & Erasure)
// ----------------------------------------------------------------------------
authRouter.post('/privacy/data-subject-request', requireAuth(), (req, res) => {
  const user: User = (req as any).user;
  const { requestType = 'access_export', reason } = req.body || {};

  const dsr: DataSubjectRequest = {
    id: `dsr_${Date.now()}`,
    userId: user.id,
    requesterUserId: user.id,
    requesterRole: user.primaryRole,
    requestType,
    status: 'submitted',
    reason: reason ? String(reason) : undefined,
    safeguardingReviewCompleted: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  userStore.createDsr(dsr);

  userStore.logAuditEvent({
    id: `audit_${Date.now()}`,
    actorUserId: user.id,
    actorRole: user.primaryRole,
    ipAddressHash: anonymizeIpAddress(req.ip || ''),
    eventType: 'GDPR_DSR_SUBMITTED',
    resourceType: 'data_subject_request',
    resourceId: dsr.id,
    payload: { requestType },
    isSystemEvent: false,
    createdAt: new Date().toISOString(),
  });

  res.status(202).json({
    status: 'submitted',
    requestId: dsr.id,
    message: 'Your GDPR request has been logged. Under UK GDPR guidelines, this will be processed within 30 days.',
  });
});

// ----------------------------------------------------------------------------
// 10. ADMIN CONSOLE & USER MANAGEMENT
// ----------------------------------------------------------------------------
authRouter.get('/admin/users', requireAuth(['administrator']), (req, res) => {
  const allUsers = Array.from(userStore.users.values()).map((u) => ({
    id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    primaryRole: u.primaryRole,
    status: u.status,
    approximateAgeGroup: u.approximateAgeGroup,
    isEmailVerified: u.isEmailVerified,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  }));
  res.json({ users: allUsers });
});

authRouter.post('/admin/users/status', requireAuth(['administrator']), (req, res) => {
  const { targetUserId, newStatus } = req.body || {};

  if (!targetUserId || !newStatus) {
    return res.status(400).json({ error: 'Missing targetUserId or newStatus' });
  }

  const updated = userStore.updateUser(targetUserId, { status: newStatus as AccountStatus });
  if (!updated) {
    return res.status(404).json({ error: 'Target user not found' });
  }

  res.json({ status: 'ok', user: updated });
});

authRouter.get('/admin/audit-logs', requireAuth(['administrator']), (req, res) => {
  res.json({ auditEvents: userStore.auditEvents.slice(-100).reverse() });
});
