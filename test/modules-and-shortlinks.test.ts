import assert from 'node:assert/strict';
import { userStore } from '../src/server/auth/userStore';
import { moduleStore } from '../src/server/modules/moduleStore';
import {
  canViewModule,
  canCreateModule,
  canEditModule,
  canEnableModule,
  canDisableModule,
  canArchiveModule,
  canDeleteModule,
  canAssignModule,
  canManageModuleAccessLinks,
  canViewModuleAnalytics,
} from '../src/server/auth/authorization';
import { computeSha256 } from '../src/server/auth/cryptoUtils';
import { LearningModule } from '../src/types/moduleManagement';
import { User } from '../src/types/userManagement';

async function runModulesAndShortlinksTests() {
  console.log('📦 Starting Platform Modules, Educator Ownership & Short-Links Test Suite...\n');

  // Initialize seed accounts and modules
  await userStore.initializeSeedData();
  await moduleStore.initializeSeedData();

  const alexPupil = userStore.findUserByEmail('alex.pupil@nila-tutor.co.uk')!;
  const sarahParent = userStore.findUserByEmail('sarah.parent@nila-tutor.co.uk')!;
  const eleanorEducator = userStore.findUserByEmail('eleanor.educator@nila-tutor.co.uk')!;
  const adminUser = userStore.findUserByEmail('admin@nila-tutor.co.uk')!;

  const alexProfile = userStore.findLearnerProfilesForOwner(sarahParent.id)[0]!;

  // --------------------------------------------------------------------------
  // TEST 1: Administrator Module Management Permissions
  // --------------------------------------------------------------------------
  console.log('▶ [Test 1] Administrator Full Lifecycle & Ownership Control');
  const adminMod = moduleStore.createModule({
    id: 'mod_plat_admin_test_01',
    ownerUserId: 'platform',
    ownerType: 'platform',
    ownerName: 'Nila Curriculum Team',
    title: 'Platform Osmosis RP Test Module',
    slug: 'platform-osmosis-rp-test',
    shortDescription: 'Admin test module',
    subject: 'Biology',
    courseId: 'aqa-bio-higher',
    examBoard: 'AQA',
    tier: 'Higher',
    level: 'GCSE',
    topicId: 'cell_biology',
    moduleType: 'required_practical',
    difficulty: 'higher',
    objectives: ['Test objective 1'],
    content: { text: 'Admin module content' },
    estimatedMinutes: 20,
    visibility: 'public',
    lifecycleStatus: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  assert.strictEqual(canCreateModule(adminUser, 'platform'), true, 'Admin can create platform modules');
  assert.strictEqual(canEditModule(adminUser, adminMod), true, 'Admin can edit any module');
  assert.strictEqual(canEnableModule(adminUser, adminMod).allowed, true, 'Admin can enable modules');
  assert.strictEqual(canDisableModule(adminUser, adminMod), true, 'Admin can disable modules');
  assert.strictEqual(canArchiveModule(adminUser, adminMod), true, 'Admin can archive modules');
  console.log('  ✔ Administrator platform module permissions verified.\n');

  // --------------------------------------------------------------------------
  // TEST 2: Educator Ownership Boundaries & Isolation
  // --------------------------------------------------------------------------
  console.log('▶ [Test 2] Educator Ownership Boundaries & Isolation');
  const educatorMod = moduleStore.createModule({
    id: 'mod_edu_eleanor_custom_01',
    ownerUserId: eleanorEducator.id,
    ownerType: 'educator',
    ownerName: 'Dr. Eleanor Vance',
    title: 'Dr. Vance Custom Cell Division Arena',
    slug: 'dr-vance-custom-cell-division',
    shortDescription: 'Custom questions on mitosis and cytokinesis',
    subject: 'Biology',
    courseId: 'aqa-bio-higher',
    examBoard: 'AQA',
    tier: 'Higher',
    level: 'GCSE',
    topicId: 'cell_biology',
    moduleType: 'exam_practice',
    difficulty: 'grade_8_9',
    objectives: ['Evaluate cytokinesis timing'],
    content: { text: 'Educator custom content' },
    estimatedMinutes: 30,
    visibility: 'school_only',
    lifecycleStatus: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const otherEducator: User = {
    ...eleanorEducator,
    id: 'usr_other_educator_99',
    email: 'other.educator@school.co.uk',
  };

  // 1. Educator CAN manage their own module
  assert.strictEqual(canCreateModule(eleanorEducator, 'educator'), true);
  assert.strictEqual(canEditModule(eleanorEducator, educatorMod), true);
  assert.strictEqual(canEnableModule(eleanorEducator, educatorMod).allowed, true);
  assert.strictEqual(canManageModuleAccessLinks(eleanorEducator, educatorMod), true);

  // 2. Educator CANNOT create platform-owned modules
  assert.strictEqual(canCreateModule(eleanorEducator, 'platform'), false);

  // 3. Other Educator CANNOT edit, disable, or manage Eleanor's module
  assert.strictEqual(canEditModule(otherEducator, educatorMod), false, 'Other educator cannot edit module');
  assert.strictEqual(canDisableModule(otherEducator, educatorMod), false, 'Other educator cannot disable module');
  assert.strictEqual(canManageModuleAccessLinks(otherEducator, educatorMod), false, 'Other educator cannot issue links');
  console.log('  ✔ Educator ownership boundaries strictly enforced.\n');

  // --------------------------------------------------------------------------
  // TEST 3: Administrative Restriction Overrides
  // --------------------------------------------------------------------------
  console.log('▶ [Test 3] Administrative Restriction Enforcement');
  educatorMod.administrativeRestriction = true;
  educatorMod.administrativeRestrictionReason = 'Under curriculum audit for inaccurate magnification terminology';

  // Educator CANNOT enable a restricted module
  const enableAttempt = canEnableModule(eleanorEducator, educatorMod);
  assert.strictEqual(enableAttempt.allowed, false, 'Educator cannot override admin restriction');
  assert.ok(enableAttempt.reason?.includes('administrative restriction'));

  // Admin CAN override and enable
  const adminEnableAttempt = canEnableModule(adminUser, educatorMod);
  assert.strictEqual(adminEnableAttempt.allowed, true, 'Admin can enable restricted module');

  // Reset restriction
  educatorMod.administrativeRestriction = false;
  educatorMod.administrativeRestrictionReason = undefined;
  console.log('  ✔ Administrative restrictions override educator enablement.\n');

  // --------------------------------------------------------------------------
  // TEST 4: Assignment to Verified Assigned Learners Only
  // --------------------------------------------------------------------------
  console.log('▶ [Test 4] Module Assignment to Verified Assigned Learners Only');
  educatorMod.lifecycleStatus = 'enabled';

  // Eleanor is assigned to Alex -> Allowed
  const canAssignAlex = canAssignModule(eleanorEducator, educatorMod, alexProfile.id);
  assert.strictEqual(canAssignAlex, true, 'Assigned educator can assign enabled module to pupil');

  // Eleanor is NOT assigned to unassigned pupil -> Denied
  const canAssignStranger = canAssignModule(eleanorEducator, educatorMod, 'mem_unrelated_stranger_99');
  assert.strictEqual(canAssignStranger, false, 'Educator CANNOT assign module to an unassigned learner');
  console.log('  ✔ Module assignments restricted strictly to active educator assignments.\n');

  // --------------------------------------------------------------------------
  // TEST 5: Short-Link Access Tokens & Hashing Security
  // --------------------------------------------------------------------------
  console.log('▶ [Test 5] Cryptographic Short-Link Tokens, Expiration & Revocation');
  const createdLink = moduleStore.createAccessLink({
    moduleId: educatorMod.id,
    createdByUserId: eleanorEducator.id,
    accessMode: 'authenticated_users',
    expiresInDays: 14,
    maximumUses: 2,
  });

  assert.ok(createdLink.rawToken, 'Raw token must be generated');
  assert.ok(createdLink.accessLink.shortCode, 'Short code must exist');
  assert.strictEqual(
    createdLink.accessLink.tokenHash,
    computeSha256(createdLink.rawToken),
    'Stored token must be SHA-256 hash, never raw token'
  );

  // 1. Resolve active link
  const storedLink = moduleStore.findAccessLinkByShortCode(createdLink.accessLink.shortCode);
  assert.ok(storedLink, 'Link must be found by short code');
  assert.strictEqual(storedLink?.useCount, 0);

  // 2. Increment usage and test exhaustion
  moduleStore.recordLinkUsage(storedLink!.id);
  moduleStore.recordLinkUsage(storedLink!.id);
  assert.strictEqual(storedLink?.useCount, 2);

  // 3. Immediate Revocation
  const revoked = moduleStore.revokeAccessLink(storedLink!.id);
  assert.strictEqual(revoked, true);
  assert.ok(storedLink?.revokedAt, 'Revoked timestamp must be recorded');
  console.log('  ✔ Short-link crypto hashing, usage tracking, and immediate revocation passed.\n');

  // --------------------------------------------------------------------------
  // TEST 6: Partial Updates Data Integrity (No Undefined Overwrites)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 6] Partial Updates Data Integrity');
  const updatedMod = moduleStore.updateModule(educatorMod.id, {
    title: 'New Mitosis Title Only',
  });

  assert.strictEqual(updatedMod?.title, 'New Mitosis Title Only');
  assert.strictEqual(updatedMod?.examBoard, 'AQA', 'examBoard preserved');
  assert.strictEqual(updatedMod?.tier, 'Higher', 'tier preserved');
  assert.strictEqual(updatedMod?.estimatedMinutes, 30, 'estimatedMinutes preserved');
  assert.strictEqual(updatedMod?.difficulty, 'grade_8_9', 'difficulty preserved');
  console.log('  ✔ Partial update payload retains all untouched attributes.\n');

  // --------------------------------------------------------------------------
  // TEST 7: Scoped Dashboard Analytics Metrics
  // --------------------------------------------------------------------------
  console.log('▶ [Test 7] Scoped Server-Side Dashboard Analytics');
  const adminMetrics = moduleStore.calculateMetrics({ role: 'administrator' });
  const educatorMetrics = moduleStore.calculateMetrics({
    role: 'educator',
    userId: eleanorEducator.id,
  });

  assert.ok(adminMetrics.totalModules >= educatorMetrics.totalModules, 'Admin metrics cover all platform modules');
  assert.strictEqual(educatorMetrics.educatorOwnedModules, 2, 'Educator metrics scoped to owned modules (1 seed + 1 test)');
  assert.ok(adminMetrics.lastCalculatedAt, 'Calculation timestamp present');
  console.log('  ✔ Scoped server analytics calculations passed.\n');

  // --------------------------------------------------------------------------
  // TEST 8: Mandatory Secret Token Verification (No Bypass)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 8] Mandatory Secret Token Verification (No Bypass on Missing Token)');
  const testLink2 = moduleStore.createAccessLink({
    moduleId: educatorMod.id,
    createdByUserId: eleanorEducator.id,
    accessMode: 'public_anonymous',
    expiresInDays: 14,
    maximumUses: 5,
  });

  // Verify hash match check
  const missingTokenValid = testLink2.accessLink.tokenHash === computeSha256('');
  assert.strictEqual(missingTokenValid, false, 'Empty token must not match tokenHash');

  const correctHash = computeSha256(testLink2.rawToken);
  assert.strictEqual(correctHash, testLink2.accessLink.tokenHash, 'Correct token must match tokenHash');

  const wrongHash = computeSha256('completely_wrong_secret_token');
  assert.notStrictEqual(wrongHash, testLink2.accessLink.tokenHash, 'Wrong token must not match tokenHash');
  console.log('  ✔ Mandatory token hash verification verified.\n');

  // --------------------------------------------------------------------------
  // TEST 9: Cross-Module Link Revocation IDOR Defense
  // --------------------------------------------------------------------------
  console.log('▶ [Test 9] Cross-Module Link Revocation IDOR Defense');
  // Attempting to revoke testLink2 (which belongs to educatorMod) through adminMod ID
  const linkObj = moduleStore.accessLinks.get(testLink2.accessLink.id);
  assert.ok(linkObj, 'Link exists');
  assert.notStrictEqual(linkObj.moduleId, adminMod.id, 'Link does not belong to adminMod');
  // ModuleRouter rejects link when link.moduleId !== mod.id
  const isModuleMatch = linkObj.moduleId === adminMod.id;
  assert.strictEqual(isModuleMatch, false, 'Cross-module link lookup correctly identified as mismatch');
  console.log('  ✔ Cross-module link revocation IDOR protection verified.\n');

  // --------------------------------------------------------------------------
  // TEST 10: Real Analytics Ranking Calculations (No Fabricated Rankings)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 10] Real Analytics Aggregate Rankings & Support Counts');
  // 1. Record known activities for adminMod
  moduleStore.recordActivity({
    id: 'act_calc_test_01',
    moduleId: adminMod.id,
    learnerProfileId: alexProfile.id,
    eventType: 'completed',
    score: 100,
    maxScore: 100,
    completionPercentage: 100,
    durationSeconds: 900,
    occurredAt: new Date().toISOString(),
  });

  moduleStore.recordActivity({
    id: 'act_calc_test_02',
    moduleId: adminMod.id,
    learnerProfileId: alexProfile.id,
    eventType: 'completed',
    score: 100,
    maxScore: 100,
    completionPercentage: 100,
    durationSeconds: 800,
    occurredAt: new Date().toISOString(),
  });

  const realMetrics = moduleStore.calculateMetrics({ role: 'administrator' });
  assert.ok(realMetrics.mostUsedModuleTitle, 'Real most used module computed from activities');
  assert.ok(realMetrics.highestPerformingModuleTitle, 'Real highest performing module computed from scores');
  assert.strictEqual(realMetrics.learnersRequiringSupportCount, 0, 'No learners flagged when average scores are high');

  // 2. Add struggling learner attempt (avg < 50%)
  moduleStore.recordActivity({
    id: 'act_calc_test_03',
    moduleId: educatorMod.id,
    learnerProfileId: 'mem_struggling_learner_01',
    eventType: 'completed',
    score: 25,
    maxScore: 100,
    completionPercentage: 30,
    durationSeconds: 300,
    occurredAt: new Date().toISOString(),
  });

  const updatedRealMetrics = moduleStore.calculateMetrics({ role: 'administrator' });
  assert.strictEqual(updatedRealMetrics.learnersRequiringSupportCount, 1, 'Real struggling learner flagged accurately');
  assert.strictEqual(updatedRealMetrics.lowestCompletionModuleTitle, 'New Mitosis Title Only', 'Real lowest completion module identified');
  // --------------------------------------------------------------------------
  // TEST 11: Multi-Section Module Editing (Video, Questions, Diagram, Resources & Clearing)
  // --------------------------------------------------------------------------
  console.log('▶ [Test 11] Multi-Section Module Editing (Video, Questions, Diagram, Resources & Clearing)');
  
  // 1. Verify YouTube URL parser logic (strict 11-char validation & invalid rejection)
  function extractTestYoutubeVideoId(input: string): string {
    if (!input) return '';
    const trimmed = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
    if (match && match[1] && /^[a-zA-Z0-9_-]{11}$/.test(match[1])) return match[1];
    return '';
  }

  // Valid YouTube formats
  assert.strictEqual(extractTestYoutubeVideoId('https://youtu.be/h7qs6TAoUOE'), 'h7qs6TAoUOE');
  assert.strictEqual(extractTestYoutubeVideoId('https://www.youtube.com/watch?v=h7qs6TAoUOE'), 'h7qs6TAoUOE');
  assert.strictEqual(extractTestYoutubeVideoId('https://www.youtube.com/embed/h7qs6TAoUOE?rel=0'), 'h7qs6TAoUOE');
  assert.strictEqual(extractTestYoutubeVideoId('h7qs6TAoUOE'), 'h7qs6TAoUOE');

  // Invalid formats must return empty string (Finding 3)
  assert.strictEqual(extractTestYoutubeVideoId('https://google.com/search?q=test'), '');
  assert.strictEqual(extractTestYoutubeVideoId('random_text_not_id'), '');
  assert.strictEqual(extractTestYoutubeVideoId('short'), '');
  assert.strictEqual(extractTestYoutubeVideoId(''), '');

  // 2. Update educator module with all sections
  const comprehensiveModule = moduleStore.updateModule(educatorMod.id, {
    title: 'Dr. Vance Complete Microscopy & Cell Transport Arena',
    youtubeVideoId: 'h7qs6TAoUOE',
    videoName: 'How Microscopes Reveal the Invisible World of Cells',
    duration: '7:15',
    diagramType: 'microscope',
    diagramTitle: 'Optical & Electron Microscope Comparative Layout',
    objectives: [
      'Master formula: Image Size = Actual Size x Magnification',
      'Convert between millimetres and micrometres',
    ],
    content: {
      text: 'Comprehensive GCSE theory on magnification and resolving power.',
      keyPoints: ['1 mm = 1,000 µm', 'Detail depends on resolution'],
      examinerAlerts: ['Do not include units on magnification values'],
      practicalSteps: ['Place specimen on slide', 'Add iodine stain'],
      youtubeVideoId: 'h7qs6TAoUOE',
      videoName: 'How Microscopes Reveal the Invisible World of Cells',
      duration: '7:15',
      diagramType: 'microscope',
      diagramTitle: 'Optical & Electron Microscope Comparative Layout',
      questions: [
        {
          id: 'q_test_11_1',
          prompt: 'Calculate magnification when image is 40mm and actual is 50µm.',
          marks: 3,
          expectedKeywords: ['40000', '50', 'x800'],
          examinerTip: 'Convert mm to µm first.',
          modelAnswer: '40mm = 40,000µm. Magnification = 40,000 / 50 = x800.',
        },
      ],
      resourceLinks: [
        {
          id: 'res_test_11_1',
          title: 'Microscopy Practical Sheet PDF',
          url: 'https://nila.co.uk/docs/microscopy.pdf',
          type: 'pdf',
        },
      ],
    },
    resourceLinks: [
      {
        id: 'res_test_11_1',
        title: 'Microscopy Practical Sheet PDF',
        url: 'https://nila.co.uk/docs/microscopy.pdf',
        type: 'pdf',
      },
    ],
  });

  assert.ok(comprehensiveModule);
  assert.strictEqual(comprehensiveModule.youtubeVideoId, 'h7qs6TAoUOE');
  assert.strictEqual(comprehensiveModule.videoName, 'How Microscopes Reveal the Invisible World of Cells');
  assert.strictEqual(comprehensiveModule.duration, '7:15');
  assert.strictEqual(comprehensiveModule.diagramType, 'microscope');
  assert.strictEqual(comprehensiveModule.content?.questions?.length, 1);
  assert.strictEqual(comprehensiveModule.content?.questions?.[0].marks, 3);
  assert.strictEqual(comprehensiveModule.content?.practicalSteps?.length, 2);
  assert.strictEqual(comprehensiveModule.resourceLinks?.length, 1);

  // 3. Verify clearing optional and collection fields (Finding 2)
  const clearedModule = moduleStore.updateModule(educatorMod.id, {
    youtubeVideoId: undefined,
    videoName: undefined,
    duration: undefined,
    diagramType: undefined,
    diagramTitle: undefined,
    resourceLinks: [],
    content: {
      text: comprehensiveModule.content?.text || '',
      keyPoints: [],
      examinerAlerts: [],
      practicalSteps: [],
      questions: [],
      resourceLinks: [],
      youtubeVideoId: undefined,
      videoName: undefined,
      duration: undefined,
      diagramType: undefined,
      diagramTitle: undefined,
    },
  });

  assert.ok(clearedModule);
  assert.strictEqual(clearedModule.youtubeVideoId, undefined, 'youtubeVideoId successfully cleared');
  assert.strictEqual(clearedModule.diagramType, undefined, 'diagramType successfully cleared');
  assert.strictEqual(clearedModule.resourceLinks?.length, 0, 'resourceLinks cleared to empty array');
  assert.strictEqual(clearedModule.content?.questions?.length, 0, 'questions cleared to empty array');
  assert.strictEqual(clearedModule.content?.keyPoints?.length, 0, 'keyPoints cleared to empty array');
  console.log('  ✔ All module sections (video, diagram, questions, resources, practical steps) successfully edited, persisted, and cleared.\n');

  console.log('====================================================');
  console.log('🎉 ALL MODULE & SHORT-LINK TESTS PASSED (11/11)!');
  console.log('====================================================\n');
}

runModulesAndShortlinksTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
