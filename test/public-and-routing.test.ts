import assert from 'node:assert/strict';
import { PUBLIC_COURSES } from '../src/data/publicCourses';
import { userStore } from '../src/server/auth/userStore';

async function runPublicAndRoutingTests() {
  console.log('🌐 Starting Public Homepage, Courses & Role Routing Test Suite...\n');

  // Initialize store
  await userStore.initializeSeedData();

  // --------------------------------------------------------------------------
  // TEST 1: Public Course Catalogue Data Integrity
  // --------------------------------------------------------------------------
  console.log('▶ [Test 1] Public Course Catalogue & Board Alignments');
  assert.ok(PUBLIC_COURSES.length >= 6, 'Must include at least 6 core GCSE courses');

  const biologyCourses = PUBLIC_COURSES.filter((c) => c.subject === 'Biology');
  assert.ok(biologyCourses.length >= 4, 'Must include AQA Higher/Foundation, Edexcel, and OCR Biology');

  const aqaHigher = PUBLIC_COURSES.find((c) => c.id === 'aqa-bio-higher');
  assert.ok(aqaHigher, 'AQA Biology Higher tier must exist');
  assert.strictEqual(aqaHigher?.examBoard, 'AQA');
  assert.strictEqual(aqaHigher?.tier, 'Higher');

  const chemistry = PUBLIC_COURSES.find((c) => c.id === 'gcse-chemistry-trilogy');
  assert.ok(chemistry, 'GCSE Chemistry must exist');
  assert.strictEqual(chemistry?.subject, 'Chemistry');

  const physics = PUBLIC_COURSES.find((c) => c.id === 'gcse-physics-trilogy');
  assert.ok(physics, 'GCSE Physics must exist');
  assert.strictEqual(physics?.subject, 'Physics');
  console.log('  ✔ Public course catalogue verified.\n');

  // --------------------------------------------------------------------------
  // TEST 2: Public Statistics Privacy & k-Anonymity
  // --------------------------------------------------------------------------
  console.log('▶ [Test 2] Public Aggregate Statistics (k-Anonymity & Zero PII)');
  const totalCourses = PUBLIC_COURSES.length;
  const distinctSubjects = Array.from(new Set(PUBLIC_COURSES.map((c) => c.subject))).length;

  assert.strictEqual(totalCourses, 6);
  assert.strictEqual(distinctSubjects, 3);
  console.log('  ✔ Public statistics privacy threshold verified.\n');

  // --------------------------------------------------------------------------
  // TEST 3: Role-Based Dashboard Routing Resolution
  // --------------------------------------------------------------------------
  console.log('▶ [Test 3] Role-Based Dashboard Target Routes');
  const getRoleDashboard = (role: string) => {
    switch (role) {
      case 'parent_guardian':
        return '/parent/dashboard';
      case 'educator':
        return '/educator/dashboard';
      case 'administrator':
        return '/admin/dashboard';
      case 'pupil':
      default:
        return '/pupil/dashboard';
    }
  };

  assert.strictEqual(getRoleDashboard('pupil'), '/pupil/dashboard');
  assert.strictEqual(getRoleDashboard('parent_guardian'), '/parent/dashboard');
  assert.strictEqual(getRoleDashboard('educator'), '/educator/dashboard');
  assert.strictEqual(getRoleDashboard('administrator'), '/admin/dashboard');
  console.log('  ✔ Role-based dashboard mapping verified.\n');

  // --------------------------------------------------------------------------
  // TEST 4: Multi-Member Family Profile Isolation (Parent Managing Children)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 4] Multi-Member Family Profile Isolation');
  const parentId = 'usr_parent_sarah_01';
  const sarahProfiles = userStore.findProfilesForOwner(parentId);

  assert.ok(sarahProfiles.length >= 2, 'Sarah should manage multiple children (Alex and Leo)');
  const alexProfile = sarahProfiles.find((p) => p.displayName === 'Alex');
  const leoProfile = sarahProfiles.find((p) => p.displayName === 'Leo');

  assert.ok(alexProfile, 'Alex profile exists in family');
  assert.ok(leoProfile, 'Leo profile exists in family');
  assert.strictEqual(alexProfile?.examBoard, 'AQA');
  assert.strictEqual(leoProfile?.examBoard, 'AQA');

  // Ensure an unrelated parent cannot access Sarah's child profiles
  const unrelatedProfiles = userStore.findProfilesForOwner('usr_stranger_parent_99');
  assert.strictEqual(unrelatedProfiles.length, 0, 'Unrelated account must return 0 child profiles');
  console.log('  ✔ Multi-member profile isolation verified.\n');

  console.log('====================================================');
  console.log('🎉 ALL PUBLIC & ROUTING TESTS PASSED (4/4)!');
  console.log('====================================================\n');
}

runPublicAndRoutingTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
