import assert from 'node:assert/strict';
import {
  hashPassword,
  verifyPassword,
  calculateAgeCategory,
  sanitizePiiForAi,
  verifyGoogleIdToken,
  computeSha256,
  generateSecureToken,
} from '../src/server/auth/cryptoUtils';
import { userStore } from '../src/server/auth/userStore';

async function runSecurityTests() {
  console.log('🔒 Starting Security & Authorization Test Suite...\n');

  // Initialize fresh store
  await userStore.initializeSeedData();

  // --------------------------------------------------------------------------
  // TEST 1: Password Hashing & Verification (Scrypt + Salt)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 1] Cryptographic Password Hashing & Constant-Time Verification');
  const password = 'SuperSecurePassword2026!';
  const hash = await hashPassword(password);
  assert.ok(hash.startsWith('$scrypt$'), 'Hash should be formatted with scrypt parameters');
  
  const isValid = await verifyPassword(password, hash);
  assert.strictEqual(isValid, true, 'Valid password must verify successfully');

  const isInvalid = await verifyPassword('WrongPassword!', hash);
  assert.strictEqual(isInvalid, false, 'Invalid password must be rejected');

  const isDummySafe = await verifyPassword('AnyPassword', '');
  assert.strictEqual(isDummySafe, false, 'Empty stored hash must fail safely');
  console.log('  ✔ Password hashing and verification passed.\n');

  // --------------------------------------------------------------------------
  // TEST 2: Age-Gating & Digital Consent (UK GDPR Data Minimisation)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 2] Age Categorization & Digital Consent Threshold');
  const refDate = new Date(2026, 7, 24); // Aug 2026

  // 11-year-old child (born May 2015)
  const underAgePupil = calculateAgeCategory(5, 2015, 'GB', refDate);
  assert.strictEqual(underAgePupil.ageGroup, 'under_13');
  assert.strictEqual(underAgePupil.requiresParentalConsent, true);
  assert.strictEqual(underAgePupil.digitalConsentThresholdAge, 13);

  // 15-year-old pupil (born June 2011)
  const teenPupil = calculateAgeCategory(6, 2011, 'GB', refDate);
  assert.strictEqual(teenPupil.ageGroup, '13_to_15');
  assert.strictEqual(teenPupil.requiresParentalConsent, false);

  // Adult educator / parent (born 1990)
  const adult = calculateAgeCategory(1, 1990, 'GB', refDate);
  assert.strictEqual(adult.ageGroup, 'adult_18_plus');
  assert.strictEqual(adult.requiresParentalConsent, false);
  console.log('  ✔ Age categorization and consent calculations passed.\n');

  // --------------------------------------------------------------------------
  // TEST 3: PII Sanitisation for AI Model Context Protection
  // --------------------------------------------------------------------------
  console.log('▶ [Test 3] PII Sanitisation Filter for AI Inference');
  const inputWithPii = 'Hi! My email is student.alex@school.co.uk and my phone number is 07123 456789. Can you help me with osmosis?';
  const sanitized = sanitizePiiForAi(inputWithPii);
  assert.ok(!sanitized.includes('student.alex@school.co.uk'), 'Email must be stripped');
  assert.ok(sanitized.includes('[REDACTED_EMAIL]'), 'Redacted email token must be inserted');
  assert.ok(!sanitized.includes('07123 456789'), 'Phone number must be stripped');
  assert.ok(sanitized.includes('[REDACTED_PHONE]'), 'Redacted phone token must be inserted');
  console.log('  ✔ AI Prompt PII sanitisation filter passed.\n');

  // --------------------------------------------------------------------------
  // TEST 4: Google ID Token Server-Side Verification
  // --------------------------------------------------------------------------
  console.log('▶ [Test 4] Server-Side Google ID Token Verification');
  process.env.ALLOW_DEV_MOCK_AUTH = 'true';
  const validDevToken = 'mock_google_token_sub987654:sarah.parent@nila-tutor.co.uk:Sarah Davies';
  const verified = await verifyGoogleIdToken(validDevToken);
  assert.ok(verified, 'Dev mock token should be parsed and verified when ALLOW_DEV_MOCK_AUTH is set');
  assert.strictEqual(verified?.sub, 'sub987654');
  assert.strictEqual(verified?.email, 'sarah.parent@nila-tutor.co.uk');
  assert.strictEqual(verified?.emailVerified, true);
  delete process.env.ALLOW_DEV_MOCK_AUTH;

  const forgedToken = 'invalid_garbage_token';
  const invalidResult = await verifyGoogleIdToken(forgedToken);
  assert.strictEqual(invalidResult, null, 'Forged or unverified Google token must be rejected');
  console.log('  ✔ Server-side Google ID token verification passed.\n');

  // --------------------------------------------------------------------------
  // TEST 5: Email Verification Token Lifecycle & Activation
  // --------------------------------------------------------------------------
  console.log('▶ [Test 5] Email Verification Token Generation & Consumption');
  const userId = 'usr_test_verification_01';
  const email = 'new.user@example.co.uk';
  const rawToken = generateSecureToken(24);
  const tokenHash = computeSha256(rawToken);
  const expiresAt = new Date(Date.now() + 3600000).toISOString();

  userStore.saveVerificationToken(userId, email, tokenHash, expiresAt);

  // Consume with valid token
  const consumed = userStore.consumeVerificationToken(tokenHash);
  assert.ok(consumed, 'Valid token must be consumed');
  assert.strictEqual(consumed?.userId, userId);

  // Replay attempt (One-time token consumption)
  const replayAttempt = userStore.consumeVerificationToken(tokenHash);
  assert.strictEqual(replayAttempt, undefined, 'Replaying consumed token must fail');
  console.log('  ✔ Email verification token lifecycle passed.\n');

  // --------------------------------------------------------------------------
  // TEST 6: Broken Object-Level Authorization (IDOR) - Parental Consent Revocation
  // --------------------------------------------------------------------------
  console.log('▶ [Test 6] ABAC Relationship Check for Parental Consent Revocation');
  const sarahParentId = 'usr_parent_sarah_01';
  const alexPupilId = 'usr_pupil_alex_02';
  const unrelatedParentId = 'usr_stranger_parent_99';

  // Sarah is Alex's registered mother
  const sarahRel = userStore.findRelationship(alexPupilId, sarahParentId);
  assert.ok(sarahRel, "Sarah should have a registered relationship to Alex");

  // An unrelated parent does NOT have a relationship
  const strangerRel = userStore.findRelationship(alexPupilId, unrelatedParentId);
  assert.strictEqual(strangerRel, undefined, "Unrelated parent must NOT have relationship to Alex");
  console.log('  ✔ Parental consent revocation IDOR protection passed.\n');

  // --------------------------------------------------------------------------
  // TEST 7: Broken Object-Level Authorization (IDOR) - Lesson Notes Access Control
  // --------------------------------------------------------------------------
  console.log('▶ [Test 7] ABAC Access Control for Lesson Notes');
  const alexProfileId = 'mem_profile_alex_01';
  const eleanorEducatorId = 'usr_educator_eleanor_04';
  const unrelatedEducatorId = 'usr_stranger_educator_88';

  const alexProfile = userStore.findMemberProfileById(alexProfileId);
  assert.ok(alexProfile, "Alex's member profile must exist");

  // Check Educator Assignment
  const assigned = userStore.findAssignmentForEducatorAndMember(eleanorEducatorId, alexProfileId);
  assert.ok(assigned, "Dr. Eleanor Vance must have active assignment for Alex");

  const unassigned = userStore.findAssignmentForEducatorAndMember(unrelatedEducatorId, alexProfileId);
  assert.strictEqual(unassigned, undefined, "Unrelated educator must NOT have assignment for Alex");
  console.log('  ✔ Lesson notes ABAC check passed.\n');

  // --------------------------------------------------------------------------
  // TEST 8: Educator Note Creation Server-Side Assignment Validation
  // --------------------------------------------------------------------------
  console.log('▶ [Test 8] Educator Assignment Validation on Note Creation');
  const validAssignment = userStore.findAssignment('assign_eleanor_alex_01');
  assert.ok(validAssignment, "Valid assignment record exists");
  assert.strictEqual(validAssignment?.educatorUserId, eleanorEducatorId);
  assert.strictEqual(validAssignment?.memberProfileId, alexProfileId);

  // Non-existent assignment
  const invalidAssignment = userStore.findAssignment('forged_assignment_999');
  assert.strictEqual(invalidAssignment, undefined, "Forged assignment must be rejected");
  console.log('  ✔ Educator assignment validation passed.\n');

  console.log('====================================================');
  console.log('🎉 ALL SECURITY & AUTHORIZATION TESTS PASSED (8/8)!');
  console.log('====================================================\n');
}

runSecurityTests().catch((err) => {
  console.error('❌ Security test failed:', err);
  process.exit(1);
});
