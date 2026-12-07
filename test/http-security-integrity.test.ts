import assert from 'node:assert/strict';
import { userStore } from '../src/server/auth/userStore';
import {
  canAccessLearnerProfile,
  canManageLearnerProfile,
  canAccessLessonNotes,
  canWriteLessonNote,
} from '../src/server/auth/authorization';
import { verifyGoogleIdToken } from '../src/server/auth/cryptoUtils';
import { User, LearnerProfile, EducatorAssignment, GuardianRelationship } from '../src/types/userManagement';

async function runHttpSecurityIntegrityTests() {
  console.log('🛡️ Starting HTTP Security, Authorization & Data Integrity Test Suite...\n');

  // Initialize seed accounts
  await userStore.initializeSeedData();

  const alexUser = userStore.findUserByEmail('alex.pupil@nila-tutor.co.uk')!;
  const leoUser = userStore.findUserByEmail('leo.underage@nila-tutor.co.uk')!;
  const sarahUser = userStore.findUserByEmail('sarah.parent@nila-tutor.co.uk')!;
  const eleanorUser = userStore.findUserByEmail('eleanor.educator@nila-tutor.co.uk')!;
  const adminUser = userStore.findUserByEmail('admin@nila-tutor.co.uk')!;

  // --------------------------------------------------------------------------
  // TEST 1: [P1] Partial Updates Preserve Required Profile Fields
  // --------------------------------------------------------------------------
  console.log('▶ [Test 1] Partial Updates Must Not Overwrite Untouched Fields with undefined');
  const testProfileId = 'lrn_test_partial_update_01';
  userStore.createLearnerProfile({
    id: testProfileId,
    accountOwnerUserId: sarahUser.id,
    displayName: 'Original Name',
    avatarId: 'nila_spark_emerald',
    examBoard: 'AQA',
    tier: 'Higher',
    targetGrade: 9,
    currentGradeEstimate: 7.5,
    voicePitch: 1.1,
    voiceRate: 1.0,
    narratorVoice: 'InstantUK',
    aiProvider: 'mistral',
    aiModel: 'mistral-medium-3.5',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  // Perform partial update with ONLY displayName
  const partialUpdatePayload: Partial<LearnerProfile> = {
    displayName: 'Updated Name Only',
  };
  const updatedProfile = userStore.updateLearnerProfile(testProfileId, partialUpdatePayload);

  assert.ok(updatedProfile, 'Updated profile must exist');
  assert.strictEqual(updatedProfile?.displayName, 'Updated Name Only');
  assert.strictEqual(updatedProfile?.examBoard, 'AQA', 'examBoard must remain intact');
  assert.strictEqual(updatedProfile?.tier, 'Higher', 'tier must remain intact');
  assert.strictEqual(updatedProfile?.targetGrade, 9, 'targetGrade must remain intact');
  assert.strictEqual(updatedProfile?.aiProvider, 'mistral', 'aiProvider must remain intact');
  assert.strictEqual(updatedProfile?.narratorVoice, 'InstantUK', 'voice settings must remain intact');
  console.log('  ✔ Partial profile updates preserve required fields without undefined overwrites.\n');

  // --------------------------------------------------------------------------
  // TEST 2: [P1] Unverified Guardian Relationships Deny Access
  // --------------------------------------------------------------------------
  console.log('▶ [Test 2] Guardian Safeguarding Verification & Consent Enforcement');
  const fakeParent: User = {
    ...sarahUser,
    id: 'usr_unverified_parent_88',
    email: 'unverified.parent@nila-tutor.co.uk',
  };

  const fakePupil: User = {
    ...alexUser,
    id: 'usr_pupil_victim_77',
    email: 'victim.pupil@nila-tutor.co.uk',
  };

  const fakePupilProfileId = 'lrn_pupil_victim_77';
  userStore.createLearnerProfile({
    id: fakePupilProfileId,
    accountOwnerUserId: fakePupil.id,
    learnerUserId: fakePupil.id,
    displayName: 'Victim Learner',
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

  // Create UNVERIFIED relationship (safeguardingVerified: false)
  const unverifiedRel: GuardianRelationship = {
    id: 'rel_fake_unverified_01',
    pupilUserId: fakePupil.id,
    guardianUserId: fakeParent.id,
    relationshipType: 'legal_guardian',
    isPrimaryContact: false,
    safeguardingVerified: false, // NOT VERIFIED
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  userStore.relationships.set(unverifiedRel.id, unverifiedRel);

  // Unverified guardian must NOT have access
  const hasAccessUnverified = canAccessLearnerProfile(fakeParent, fakePupilProfileId);
  assert.strictEqual(hasAccessUnverified, false, 'Unverified guardian must be denied access');

  // Now verify relationship
  unverifiedRel.safeguardingVerified = true;
  const hasAccessVerified = canAccessLearnerProfile(fakeParent, fakePupilProfileId);
  assert.strictEqual(hasAccessVerified, true, 'Verified guardian relationship must grant access');
  console.log('  ✔ Safeguarding verification requirement strictly enforced on guardian access.\n');

  // --------------------------------------------------------------------------
  // TEST 3: [P1] Lesson Note Audience & Confidentiality Segregation
  // --------------------------------------------------------------------------
  console.log('▶ [Test 3] Lesson Note Audience & Confidentiality Boundaries');
  const sharedNote = userStore.createLessonNote({
    id: 'note_shared_01',
    assignmentId: 'assign_eleanor_alex_01',
    educatorUserId: eleanorUser.id,
    educatorName: 'Dr. Eleanor Vance',
    learnerProfileId: testProfileId,
    topicId: 'cell_biology',
    summaryText: 'Student completed active transport practice.',
    identifiedMisconceptions: [],
    visibility: 'shared_with_learner',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const educatorOnlyNote = userStore.createLessonNote({
    id: 'note_private_02',
    assignmentId: 'assign_eleanor_alex_01',
    educatorUserId: eleanorUser.id,
    educatorName: 'Dr. Eleanor Vance',
    learnerProfileId: testProfileId,
    topicId: 'cell_biology',
    summaryText: 'Internal note: student exhibits severe exam anxiety before timed calculations.',
    identifiedMisconceptions: ['Maths anxiety'],
    visibility: 'educator_only',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  // Pupil retrieval: must receive only shared notes
  const pupilNotes = userStore.getNotesForLearner(testProfileId, 'pupil', alexUser.id);
  assert.ok(pupilNotes.some((n) => n.id === sharedNote.id), 'Pupil can read shared note');
  assert.strictEqual(
    pupilNotes.some((n) => n.id === educatorOnlyNote.id),
    false,
    'Pupil CANNOT read educator-only note'
  );

  // Parent retrieval: must receive only shared notes
  const parentNotes = userStore.getNotesForLearner(testProfileId, 'parent_guardian', sarahUser.id);
  assert.strictEqual(
    parentNotes.some((n) => n.id === educatorOnlyNote.id),
    false,
    'Parent CANNOT read educator-only note'
  );

  // Educator retrieval: receives both shared and educator-only
  const educatorNotes = userStore.getNotesForLearner(testProfileId, 'educator', eleanorUser.id);
  assert.ok(educatorNotes.some((n) => n.id === sharedNote.id), 'Educator can read shared note');
  assert.ok(educatorNotes.some((n) => n.id === educatorOnlyNote.id), 'Educator can read educator-only note');

  // Administrator retrieval: receives all
  const adminNotes = userStore.getNotesForLearner(testProfileId, 'administrator', adminUser.id);
  assert.ok(adminNotes.some((n) => n.id === sharedNote.id));
  assert.ok(adminNotes.some((n) => n.id === educatorOnlyNote.id));
  console.log('  ✔ Lesson note audience segregation and confidentiality boundaries passed.\n');

  // --------------------------------------------------------------------------
  // TEST 4: Mock Google Token Strictly Gated
  // --------------------------------------------------------------------------
  console.log('▶ [Test 4] Mock Google Token Security Gating');
  const mockToken = 'mock_google_token_12345:mock.user@gmail.com:Mock User';

  // When ALLOW_DEV_MOCK_AUTH is NOT set, mock token is rejected
  delete process.env.ALLOW_DEV_MOCK_AUTH;
  const rejectedMock = await verifyGoogleIdToken(mockToken);
  assert.strictEqual(rejectedMock, null, 'Mock token must be rejected when ALLOW_DEV_MOCK_AUTH is disabled');

  // When ALLOW_DEV_MOCK_AUTH === 'true', mock token is accepted in dev
  process.env.ALLOW_DEV_MOCK_AUTH = 'true';
  const allowedMock = await verifyGoogleIdToken(mockToken);
  assert.ok(allowedMock, 'Mock token accepted when explicit flag enabled');
  assert.strictEqual(allowedMock?.email, 'mock.user@gmail.com');
  delete process.env.ALLOW_DEV_MOCK_AUTH;
  console.log('  ✔ Mock Google tokens strictly gated behind ALLOW_DEV_MOCK_AUTH flag.\n');

  console.log('====================================================');
  console.log('🎉 ALL HTTP SECURITY & INTEGRITY TESTS PASSED (4/4)!');
  console.log('====================================================\n');
}

runHttpSecurityIntegrityTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
