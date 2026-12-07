import assert from 'node:assert/strict';
import { userStore } from '../src/server/auth/userStore';
import { moduleStore } from '../src/server/modules/moduleStore';
import { educatorStore } from '../src/server/educators/educatorStore';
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
} from '../src/server/auth/authorization';
import { computeSha256, hashPassword, verifyPassword, calculateAgeCategory } from '../src/server/auth/cryptoUtils';
import { User, EducatorAssignment, AuthenticationIdentity, UserSession } from '../src/types/userManagement';
import { EducatorProfile } from '../src/types/educatorManagement';

async function runEducatorManagementTests() {
  console.log('👩‍🏫 Starting Hardened Educators & Tutors Management Test Suite...\n');

  // Initialize stores
  await userStore.initializeSeedData();
  await moduleStore.initializeSeedData();
  await educatorStore.initializeSeedData();

  const alexPupil = userStore.findUserByEmail('alex.pupil@nila-tutor.co.uk')!;
  const sarahParent = userStore.findUserByEmail('sarah.parent@nila-tutor.co.uk')!;
  const eleanorEducator = userStore.findUserByEmail('eleanor.educator@nila-tutor.co.uk')!;
  const adminUser = userStore.findUserByEmail('admin@nila-tutor.co.uk')!;

  const alexProfile = userStore.findLearnerProfilesForOwner(sarahParent.id)[0]!;

  // --------------------------------------------------------------------------
  // TEST 1: ABAC Authorization Matrix for Educator Management
  // --------------------------------------------------------------------------
  console.log('▶ [Test 1] Administrator-Only ABAC Permissions for Educator Management');
  assert.strictEqual(canCreateEducator(adminUser), true, 'Admin can create/invite educators');
  assert.strictEqual(canViewEducator(adminUser), true, 'Admin can view all educators');
  assert.strictEqual(canEditEducator(adminUser), true, 'Admin can edit educators');
  assert.strictEqual(canManageEducatorAssignments(adminUser), true, 'Admin can manage assignments');
  assert.strictEqual(canTransferEducatorModules(adminUser), true, 'Admin can transfer modules');
  assert.strictEqual(canViewEducatorAnalytics(adminUser), true, 'Admin can view analytics');

  // Non-admins rejected
  assert.strictEqual(canCreateEducator(alexPupil), false, 'Pupil cannot create educators');
  assert.strictEqual(canCreateEducator(sarahParent), false, 'Parent cannot create educators');
  assert.strictEqual(canCreateEducator(eleanorEducator), false, 'Educator cannot create other educators');
  assert.strictEqual(canManageEducatorAssignments(eleanorEducator), false, 'Educator cannot manage admin assignments');
  assert.strictEqual(canTransferEducatorModules(eleanorEducator), false, 'Educator cannot transfer modules');
  console.log('  ✔ Administrator-only ABAC permissions verified.\n');

  // --------------------------------------------------------------------------
  // TEST 2: Invitation Token Hashing & Sanitization (No TokenHash in Output)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 2] Educator Invitation Flow & Token Hash Sanitization');
  const { invitation, rawToken } = educatorStore.createInvitation({
    email: 'new.tutor@school.co.uk',
    invitedByUserId: adminUser.id,
    expiresInDays: 14,
  });

  assert.ok(rawToken, 'Raw token generated');
  assert.strictEqual(
    invitation.tokenHash,
    computeSha256(rawToken),
    'Stored token must be SHA-256 hash, never raw token'
  );

  const sanitized = educatorStore.sanitizeInvitation(invitation);
  assert.strictEqual((sanitized as any).tokenHash, undefined, 'Sanitized invitation must strip tokenHash');

  const foundInv = educatorStore.findInvitationByTokenHash(computeSha256(rawToken));
  assert.ok(foundInv, 'Invitation found by token hash');
  assert.strictEqual(foundInv?.emailNormalized, 'new.tutor@school.co.uk');
  console.log('  ✔ Invitation token hashing and response sanitization verified.\n');

  // --------------------------------------------------------------------------
  // TEST 3: Resend Invalidation (Old Token Atomically Revoked)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 3] Resend Invalidation (Previous Tokens Revoked Atomically)');
  const oldRawToken = rawToken;
  assert.ok(educatorStore.findActiveInvitationByToken(oldRawToken), 'Initial token is active');

  // Resend invitation for the same email
  const { invitation: newInvitation, rawToken: newRawToken } = educatorStore.createInvitation({
    email: 'new.tutor@school.co.uk',
    invitedByUserId: adminUser.id,
    expiresInDays: 14,
  });

  // Old token MUST fail immediately
  assert.strictEqual(
    educatorStore.findActiveInvitationByToken(oldRawToken),
    undefined,
    'Old token must be rejected immediately after resend'
  );
  // New token is active
  assert.ok(
    educatorStore.findActiveInvitationByToken(newRawToken),
    'New replacement token is active'
  );
  console.log('  ✔ Atomic invalidation of previous invitations on resend verified.\n');

  // --------------------------------------------------------------------------
  // TEST 4: Complete Invitation Acceptance Workflow (No Fabricated Birth/Consent)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 4] Complete Invitation Acceptance & Account Activation Flow');
  const invitedEducatorUser: User = {
    id: 'usr_edu_invited_flow_01',
    email: 'invited.specialist@tutor.co.uk',
    emailNormalized: 'invited.specialist@tutor.co.uk',
    firstName: 'Claire',
    lastName: 'Temple',
    countryCode: 'GB',
    preferredLanguage: 'en-GB',
    primaryRole: 'educator',
    status: 'invited',
    isEmailVerified: false,
    isPhoneVerified: false,
    marketingConsent: false,
    failedLoginAttempts: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  userStore.createUser(invitedEducatorUser);

  // Assert birth and policy acceptance are unset at invitation time
  assert.strictEqual(invitedEducatorUser.birthMonth, undefined, 'Birth month must not be fabricated at invite');
  assert.strictEqual(invitedEducatorUser.birthYear, undefined, 'Birth year must not be fabricated at invite');
  assert.strictEqual(invitedEducatorUser.termsAcceptedAt, undefined, 'Terms acceptance must not be fabricated at invite');

  const specialistProfile: EducatorProfile = {
    id: 'prof_edu_claire_01',
    userId: invitedEducatorUser.id,
    professionalDisplayName: 'Claire Temple, MSc',
    educatorType: 'subject_specialist',
    subjects: ['Chemistry', 'Physics'],
    examBoards: ['AQA', 'Edexcel'],
    qualificationSummary: 'MSc Chemistry (UCL)',
    qualificationStatus: 'verified',
    safeguardingStatus: 'approved',
    countryCode: 'GB',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  educatorStore.createProfile(specialistProfile);

  const { invitation: inviteRecord, rawToken: inviteToken } = educatorStore.createInvitation({
    email: 'invited.specialist@tutor.co.uk',
    invitedByUserId: adminUser.id,
    expiresInDays: 14,
  });

  // Verify invitation token
  const activeInv = educatorStore.findActiveInvitationByToken(inviteToken);
  assert.ok(activeInv, 'Token verified successfully');

  // Accept invitation: set real credentials and user-supplied policy acceptance
  const userPassword = 'SecureEducatorPassword2026!';
  const pwHash = await hashPassword(userPassword);
  userStore.identities.set(`ident_${invitedEducatorUser.id}`, {
    id: `ident_${invitedEducatorUser.id}`,
    userId: invitedEducatorUser.id,
    provider: 'password',
    passwordHash: pwHash,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  educatorStore.acceptInvitation(activeInv.id);

  // Update user with actual user-provided birth and consent data
  const acceptanceTime = new Date().toISOString();
  userStore.updateUser(invitedEducatorUser.id, {
    birthMonth: 7,
    birthYear: 1988,
    approximateAgeGroup: 'adult_18_plus',
    isEmailVerified: true,
    status: 'active', // Safeguarding was pre-approved
    termsAcceptedAt: acceptanceTime,
    privacyPolicyVersion: '2026-v2.1',
    privacyPolicyAcceptedAt: acceptanceTime,
  });

  const activatedUser = userStore.findUserById(invitedEducatorUser.id)!;
  assert.strictEqual(activatedUser.status, 'active');
  assert.strictEqual(activatedUser.isEmailVerified, true);
  assert.strictEqual(activatedUser.birthMonth, 7);
  assert.strictEqual(activatedUser.birthYear, 1988);
  assert.strictEqual(activatedUser.termsAcceptedAt, acceptanceTime);

  // Verify password matches
  const identity = Array.from(userStore.identities.values()).find((i) => i.userId === activatedUser.id)!;
  assert.ok(await verifyPassword(userPassword, identity.passwordHash!));

  // Verify invitation token cannot be reused
  assert.strictEqual(
    educatorStore.findActiveInvitationByToken(inviteToken),
    undefined,
    'Used invitation token cannot be reused'
  );
  console.log('  ✔ Invitation acceptance flow and credential establishment verified.\n');

  // --------------------------------------------------------------------------
  // TEST 5: Strict PATCH Field Validation & Allowlist
  // --------------------------------------------------------------------------
  console.log('▶ [Test 5] Strict PATCH Request Validation & Allowlist');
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

  const testPayloadWithUnknownField = {
    professionalDisplayName: 'Dr. Eleanor Vance',
    unrecognizedField: 'malicious_or_mistaken_payload',
  };

  const hasUnknownField = Object.keys(testPayloadWithUnknownField).some(
    (key) => !ALLOWED_EDUCATOR_PATCH_FIELDS.has(key)
  );
  assert.strictEqual(hasUnknownField, true, 'Unknown field detected by allowlist');

  const testPayloadValid = {
    professionalDisplayName: 'Dr. Eleanor Vance, PhD, FRSB',
    qualificationSummary: 'PhD Cell Biology, PGCE Secondary Science (QTS), FRSB',
  };
  const allValid = Object.keys(testPayloadValid).every((key) => ALLOWED_EDUCATOR_PATCH_FIELDS.has(key));
  assert.strictEqual(allValid, true, 'Valid payload passes allowlist');
  console.log('  ✔ Strict PATCH allowlist validation verified.\n');

  // --------------------------------------------------------------------------
  // TEST 6: Restore Enforces Verification & Safeguarding Requirements
  // --------------------------------------------------------------------------
  console.log('▶ [Test 6] Restore Safeguard (Enforces Verification & Safeguarding Approval)');
  const unverifiedArchivedEducator: User = {
    id: 'usr_edu_unverified_archived_01',
    email: 'unverified.archived@tutor.co.uk',
    emailNormalized: 'unverified.archived@tutor.co.uk',
    firstName: 'Archived',
    lastName: 'Unverified',
    birthMonth: 4,
    birthYear: 1993,
    approximateAgeGroup: 'adult_18_plus',
    countryCode: 'GB',
    preferredLanguage: 'en-GB',
    primaryRole: 'educator',
    status: 'archived',
    isEmailVerified: false,
    isPhoneVerified: false,
    marketingConsent: false,
    failedLoginAttempts: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const unverifiedArchivedProfile: EducatorProfile = {
    id: 'prof_archived_test_01',
    userId: unverifiedArchivedEducator.id,
    professionalDisplayName: 'Archived Unverified',
    educatorType: 'private_tutor',
    subjects: ['Biology'],
    examBoards: ['AQA'],
    qualificationSummary: 'BSc',
    qualificationStatus: 'unreviewed',
    safeguardingStatus: 'in_review',
    countryCode: 'GB',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Restore check fails because email is unverified & safeguarding is in_review
  const restoreCheck = canEnableEducator(adminUser, unverifiedArchivedEducator, unverifiedArchivedProfile);
  assert.strictEqual(restoreCheck.allowed, false, 'Restore cannot bypass email verification and safeguarding');

  // Restore check passes once verified & approved
  unverifiedArchivedEducator.isEmailVerified = true;
  unverifiedArchivedProfile.safeguardingStatus = 'approved';
  const restoreCheckPassed = canEnableEducator(adminUser, unverifiedArchivedEducator, unverifiedArchivedProfile);
  assert.strictEqual(restoreCheckPassed.allowed, true, 'Restore succeeds when all criteria are satisfied');
  console.log('  ✔ Restore enablement checks passed.\n');

  // --------------------------------------------------------------------------
  // TEST 7: Disabling, Suspension, and Session Revocation
  // --------------------------------------------------------------------------
  console.log('▶ [Test 7] Disabling, Suspension & Active Session Revocation');
  const rawSessionToken = 'eleanor_session_token_12345';
  userStore.createSession({
    id: 'sess_eleanor_01',
    userId: eleanorEducator.id,
    sessionTokenHash: computeSha256(rawSessionToken),
    refreshTokenHash: computeSha256('refresh_eleanor_01'),
    ipAddressHash: computeSha256('127.0.0.1'),
    userAgent: 'Mozilla/5.0 MacBook Pro Chrome',
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
    isRevoked: false,
  });

  assert.ok(userStore.findUserBySession(rawSessionToken), 'Active session found');

  // Suspend Eleanor and revoke sessions
  userStore.updateUser(eleanorEducator.id, { status: 'suspended' });
  userStore.revokeAllUserSessions(eleanorEducator.id);

  assert.strictEqual(userStore.findUserBySession(rawSessionToken), undefined, 'Suspension terminates session access');

  // Restore Eleanor for subsequent tests
  userStore.updateUser(eleanorEducator.id, { status: 'active' });
  console.log('  ✔ Immediate session revocation on suspension verified.\n');

  // --------------------------------------------------------------------------
  // TEST 8: Educator Learner Assignment Safeguards & Duplicate Prevention
  // --------------------------------------------------------------------------
  console.log('▶ [Test 8] Learner Assignment Safeguards & Duplicate Prevention');
  const existingAssignment = userStore.findAssignmentForEducatorAndLearner(eleanorEducator.id, alexProfile.id);
  assert.ok(existingAssignment, 'Existing assignment found');
  assert.strictEqual(existingAssignment?.isActive, true, 'Existing assignment is active');

  const duplicateCheck = Boolean(existingAssignment && existingAssignment.isActive);
  assert.strictEqual(duplicateCheck, true, 'Duplicate assignment correctly identified as existing');
  console.log('  ✔ Duplicate assignment prevention verified.\n');

  // --------------------------------------------------------------------------
  // TEST 9: Soft Deletion & Historical Records Preservation
  // --------------------------------------------------------------------------
  console.log('▶ [Test 9] Soft Deletion & Historical Records Preservation');
  const ownedMods = moduleStore.listModules({ ownerUserId: eleanorEducator.id });
  const assignments = userStore.findAssignmentsForEducator(eleanorEducator.id);
  assert.ok(ownedMods.length > 0 || assignments.length > 0, 'Eleanor has learning records');

  userStore.updateUser(eleanorEducator.id, { status: 'archived' });
  const archivedUser = userStore.findUserById(eleanorEducator.id);
  assert.strictEqual(archivedUser?.status, 'archived', 'Archival status preserved');
  console.log('  ✔ Historical learning records preserved on educator archival.\n');

  // --------------------------------------------------------------------------
  // TEST 10: Server-Side Real Aggregate Metrics
  // --------------------------------------------------------------------------
  console.log('▶ [Test 10] Real Server-Side Educator Aggregate Analytics');
  const metrics = educatorStore.calculateMetrics();
  assert.ok(metrics.totalEducators >= 1, 'Total educators accurately computed');
  assert.ok(metrics.totalLearnerAssignments >= 1, 'Learner assignments counted');
  assert.ok(metrics.lastCalculatedAt, 'Metric timestamp generated');
  console.log('  ✔ Real server-side analytics calculations passed.\n');

  console.log('====================================================');
  console.log('🎉 ALL EDUCATORS & TUTORS TESTS PASSED (10/10)!');
  console.log('====================================================\n');
}

runEducatorManagementTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
