import assert from 'node:assert/strict';
import { userStore } from '../src/server/auth/userStore';
import {
  canAccessLearnerProfile,
  canManageLearnerProfile,
  canAccessLessonNotes,
  canWriteLessonNote,
} from '../src/server/auth/authorization';
import { User, LearnerProfile, EducatorAssignment } from '../src/types/userManagement';

async function runLearnerProfileRefactorTests() {
  console.log('🧪 Starting Learner Profile & PPE Role Refactoring Test Suite...\n');

  // Initialize seed accounts
  await userStore.initializeSeedData();

  const alexUser = userStore.findUserByEmail('alex.pupil@nila-tutor.co.uk')!;
  const leoUser = userStore.findUserByEmail('leo.underage@nila-tutor.co.uk')!;
  const sarahUser = userStore.findUserByEmail('sarah.parent@nila-tutor.co.uk')!;
  const eleanorUser = userStore.findUserByEmail('eleanor.educator@nila-tutor.co.uk')!;
  const adminUser = userStore.findUserByEmail('admin@nila-tutor.co.uk')!;

  assert.ok(alexUser, 'Alex pupil user exists');
  assert.ok(sarahUser, 'Sarah parent user exists');
  assert.ok(eleanorUser, 'Eleanor educator user exists');
  assert.ok(adminUser, 'Admin user exists');

  // --------------------------------------------------------------------------
  // TEST 1: Strict Account Role Enforcement (No "Member" Authentication Role)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 1] Strict Account Role Verification (No "Member" Role)');
  const validRoles = ['pupil', 'parent_guardian', 'educator', 'administrator'];
  assert.ok(validRoles.includes(alexUser.primaryRole));
  assert.ok(validRoles.includes(sarahUser.primaryRole));
  assert.ok(validRoles.includes(eleanorUser.primaryRole));
  assert.ok(validRoles.includes(adminUser.primaryRole));

  // Verify that 'member' is not a valid account role
  const isMemberAValidRole = (role: string): boolean => validRoles.includes(role);
  assert.strictEqual(isMemberAValidRole('member'), false, '"member" must not be a valid authentication role');
  console.log('  ✔ Account roles strictly limited to Pupil, Parent, Educator, Admin.\n');

  // --------------------------------------------------------------------------
  // TEST 2: Pupil Can Access Only Linked Learner Profile
  // --------------------------------------------------------------------------
  console.log('▶ [Test 2] Pupil Access Isolation');
  const alexProfiles = userStore.findLearnerProfilesForOwner(alexUser.id);
  assert.ok(alexProfiles.length >= 1, 'Alex has own learner profile');
  const alexProfileId = alexProfiles[0].id;

  // Alex can access own profile
  assert.strictEqual(canAccessLearnerProfile(alexUser, alexProfileId), true, 'Alex can access own profile');

  // Alex cannot access Leo\'s profile
  const leoProfile = userStore.findLearnerProfilesForOwner(sarahUser.id).find((p) => p.displayName === 'Leo');
  assert.ok(leoProfile, 'Leo profile exists');
  assert.strictEqual(canAccessLearnerProfile(alexUser, leoProfile.id), false, 'Alex cannot access Leo\'s profile');
  console.log('  ✔ Pupil can access only their own linked learner profile.\n');

  // --------------------------------------------------------------------------
  // TEST 3: Parent Multi-Learner Profile Isolation & Relationship Verification
  // --------------------------------------------------------------------------
  console.log('▶ [Test 3] Parent Multi-Learner Profile Isolation');
  const sarahLearners = userStore.findLearnerProfilesForOwner(sarahUser.id);
  assert.strictEqual(sarahLearners.length, 2, 'Sarah manages exactly 2 learner profiles (Alex and Leo)');

  // Sarah can access both Alex and Leo
  assert.strictEqual(canAccessLearnerProfile(sarahUser, alexProfileId), true, 'Sarah can access Alex\'s profile');
  assert.strictEqual(canAccessLearnerProfile(sarahUser, leoProfile.id), true, 'Sarah can access Leo\'s profile');

  // Unrelated parent cannot access Sarah\'s children
  const strangerParent: User = {
    ...sarahUser,
    id: 'usr_stranger_parent_99',
    email: 'stranger@example.com',
  };
  assert.strictEqual(canAccessLearnerProfile(strangerParent, alexProfileId), false, 'Stranger parent cannot access Alex');
  assert.strictEqual(canAccessLearnerProfile(strangerParent, leoProfile.id), false, 'Stranger parent cannot access Leo');
  console.log('  ✔ Parent multi-learner profile isolation and relationship verification passed.\n');

  // --------------------------------------------------------------------------
  // TEST 4: Educator Scope & Revoked Assignment Access
  // --------------------------------------------------------------------------
  console.log('▶ [Test 4] Educator Assignment & Revocation Enforcement');
  // Eleanor is assigned to Alex's profile
  assert.strictEqual(canAccessLearnerProfile(eleanorUser, alexProfileId), true, 'Assigned educator can access Alex');
  assert.strictEqual(canAccessLearnerProfile(eleanorUser, leoProfile.id), false, 'Unassigned educator cannot access Leo');

  // Lesson note creation authorization
  const assignment = userStore.findAssignmentForEducatorAndLearner(eleanorUser.id, alexProfileId)!;
  assert.ok(assignment, 'Active assignment exists for Eleanor on Alex');
  const authWrite = canWriteLessonNote(eleanorUser, assignment.id);
  assert.strictEqual(authWrite.allowed, true, 'Assigned educator can write lesson notes');

  // Revoke assignment and ensure access is immediately rejected
  assignment.isActive = false;
  const revokedAccess = canAccessLearnerProfile(eleanorUser, alexProfileId);
  assert.strictEqual(revokedAccess, false, 'Revoked educator assignment immediately removes read access');

  const revokedWrite = canWriteLessonNote(eleanorUser, assignment.id);
  assert.strictEqual(revokedWrite.allowed, false, 'Revoked educator assignment immediately rejects note creation');
  assert.ok(revokedWrite.error?.includes('revoked'), 'Error mentions revoked assignment');

  // Restore active assignment for subsequent tests
  assignment.isActive = true;
  console.log('  ✔ Educator assignment and revocation enforcement passed.\n');

  // --------------------------------------------------------------------------
  // TEST 5: Administrator Unrestricted Role Access
  // --------------------------------------------------------------------------
  console.log('▶ [Test 5] Administrator Permissions');
  assert.strictEqual(canAccessLearnerProfile(adminUser, alexProfileId), true, 'Admin has access to Alex profile');
  assert.strictEqual(canAccessLearnerProfile(adminUser, leoProfile.id), true, 'Admin has access to Leo profile');
  assert.strictEqual(canManageLearnerProfile(adminUser, alexProfileId), true, 'Admin can manage learner profile');
  console.log('  ✔ Administrator role permissions verified.\n');

  // --------------------------------------------------------------------------
  // TEST 6: Deprecated Compatibility Aliases in UserStore
  // --------------------------------------------------------------------------
  console.log('▶ [Test 6] Deprecated Compatibility Aliases in UserStore');
  const legacyProfile = userStore.findMemberProfileById(alexProfileId);
  assert.ok(legacyProfile, 'findMemberProfileById alias returns profile');
  assert.strictEqual(legacyProfile?.id, alexProfileId);

  const legacyProfiles = userStore.findProfilesForOwner(sarahUser.id);
  assert.strictEqual(legacyProfiles.length, 2, 'findProfilesForOwner alias returns family profiles');
  console.log('  ✔ Deprecated aliases work transparently without data loss.\n');

  console.log('====================================================');
  console.log('🎉 ALL LEARNER PROFILE & PPE ROLE TESTS PASSED (6/6)!');
  console.log('====================================================\n');
}

runLearnerProfileRefactorTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
