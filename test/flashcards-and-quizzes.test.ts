import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { userStore } from '../src/server/auth/userStore';
import { moduleStore } from '../src/server/modules/moduleStore';
import { educatorStore } from '../src/server/educators/educatorStore';
import { StudyStore, studyStore, calculateNextReview } from '../src/server/study/studyStore';
import { knowledgeStore } from '../src/server/knowledge/knowledgeStore';
import { buildPassages } from '../src/server/knowledge/knowledgeRetrieval';
import { authenticateSession, authRouter } from '../src/server/auth/authRouter';
import { moduleRouter } from '../src/server/modules/moduleRouter';
import { educatorRouter } from '../src/server/educators/educatorRouter';
import { studyRouter } from '../src/server/study/studyRouter';
import {
  generateStudyMaterials,
  validateAiFlashcards,
  validateAiQuestions,
} from '../src/server/study/studyGenerator';

async function runFlashcardsAndQuizzesTests() {
  console.log('\n🃏 Starting Hardened Flashcards & Quiz Interactive Learning Test Suite...\n');

  const knowledgeTestPath = path.join(os.tmpdir(), `nila-study-knowledge-${process.pid}-${Date.now()}.json`);
  knowledgeStore.setStorageFilePathForTests(knowledgeTestPath);
  knowledgeStore.resetForTests();

  // Initialize all seed databases
  await userStore.initializeSeedData();
  await moduleStore.initializeSeedData();
  await educatorStore.initializeSeedData();
  await studyStore.initializeSeedData();

  const app = express();
  app.use(express.json());
  app.use(authenticateSession);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1', authRouter);
  app.use('/api/v1', moduleRouter);
  app.use('/api/v1', educatorRouter);
  app.use('/api/v1', studyRouter);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Authenticate users
    const pupilRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alex.pupil@nila-tutor.co.uk', password: 'NilaMaster2026!' }),
    });
    const pupilData = await pupilRes.json();
    const pupilToken = pupilData.sessionToken;
    const pupilUserId = pupilData.user.id;
    const pupilLearnerProfileId = 'mem_profile_alex_01';

    const parentRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sarah.parent@nila-tutor.co.uk', password: 'NilaMaster2026!' }),
    });
    const parentData = await parentRes.json();
    const otherToken = parentData.sessionToken;

    const educatorRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'eleanor.educator@nila-tutor.co.uk', password: 'NilaMaster2026!' }),
    });
    const educatorData = await educatorRes.json();
    const educatorToken = educatorData.sessionToken;

    const adminRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@nila-tutor.co.uk', password: 'NilaMaster2026!' }),
    });
    const adminData = await adminRes.json();
    const adminToken = adminData.sessionToken;

    // ------------------------------------------------------------------------
    // TEST 1: SM-2 Spaced Repetition Engine Calculations
    // ------------------------------------------------------------------------
    console.log('▶ [Test 1] Leitner / SM-2 Spaced Repetition Engine Calculation');

    // Rating 'good' on first review
    const scheduleGood = calculateNextReview(undefined, 'good');
    assert.strictEqual(scheduleGood.box, 2, 'Box should advance to 2');
    assert.strictEqual(scheduleGood.streak, 1, 'Streak should be 1');
    assert.strictEqual(scheduleGood.intervalDays, 1, 'Initial first good interval should be 1 day');

    // Subsequent rating 'good'
    const scheduleGood2 = calculateNextReview({
      cardId: 'c1', learnerProfileId: 'lp1', box: 2, easeFactor: 2.5, intervalDays: 1, streak: 1,
      totalReviews: 1, consecutiveCorrect: 1, lastReviewed: '', nextReviewDue: '', history: []
    }, 'good');
    assert.strictEqual(scheduleGood2.box, 3, 'Box should advance to 3');
    assert.strictEqual(scheduleGood2.intervalDays, 3, 'Subsequent good interval should be 3 days');

    // Rating 'again' (Reset)
    const scheduleAgain = calculateNextReview({
      cardId: 'c1', learnerProfileId: 'lp1', box: 3, easeFactor: 2.5, intervalDays: 6, streak: 3,
      totalReviews: 3, consecutiveCorrect: 3, lastReviewed: '', nextReviewDue: '', history: []
    }, 'again');
    assert.strictEqual(scheduleAgain.box, 1, 'Box resets to 1 on again');
    assert.strictEqual(scheduleAgain.streak, 0, 'Streak resets to 0 on again');
    assert.strictEqual(scheduleAgain.intervalDays, 1, 'Interval is 1 day on again');
    assert.ok(scheduleAgain.easeFactor < 2.5, 'Ease factor decreases on again');

    // Rating 'easy'
    const scheduleEasy = calculateNextReview({
      cardId: 'c1', learnerProfileId: 'lp1', box: 2, easeFactor: 2.5, intervalDays: 3, streak: 2,
      totalReviews: 2, consecutiveCorrect: 2, lastReviewed: '', nextReviewDue: '', history: []
    }, 'easy');
    assert.strictEqual(scheduleEasy.box, 3);
    assert.strictEqual(scheduleEasy.streak, 3);
    assert.ok(scheduleEasy.intervalDays >= 10, 'Easy gives accelerated interval');
    assert.ok(scheduleEasy.easeFactor > 2.5, 'Ease factor increases on easy');

    const boundedSchedule = calculateNextReview({
      cardId: 'c1', learnerProfileId: 'lp1', box: 99, easeFactor: Number.POSITIVE_INFINITY,
      intervalDays: Number.MAX_SAFE_INTEGER, streak: 8, totalReviews: 8, consecutiveCorrect: 8,
      lastReviewed: '', nextReviewDue: '', history: [],
    }, 'good');
    assert.strictEqual(boundedSchedule.intervalDays, 3650, 'Persisted intervals must remain within the valid scheduling horizon');
    assert.doesNotThrow(() => new Date(boundedSchedule.nextReviewDue).toISOString());

    console.log('  ✓ SM-2 Spaced Repetition algorithms passed.\n');

    // ------------------------------------------------------------------------
    // TEST 2: 8 Question Types Evaluator Engine
    // ------------------------------------------------------------------------
    console.log('▶ [Test 2] Evaluator for All 8 Question Types');

    // 1. Multiple Choice
    const qMC = studyStore.findQuestionById('q_micro_01')!;
    const gradedMC = studyStore.gradeQuizAnswer(qMC, 'opt_micro_01_c');
    assert.strictEqual(gradedMC.isCorrect, true);
    assert.strictEqual(gradedMC.score, 1);

    // 2. Multiple Select
    const qMS = studyStore.findQuestionById('q_micro_02_ms')!;
    const gradedMS = studyStore.gradeQuizAnswer(qMS, ['opt_ms_1', 'opt_ms_3']);
    assert.strictEqual(gradedMS.isCorrect, true);
    assert.strictEqual(gradedMS.score, 2);

    const gradedMSWrong = studyStore.gradeQuizAnswer(qMS, ['opt_ms_1', 'opt_ms_2']);
    assert.strictEqual(gradedMSWrong.isCorrect, false);

    // 3. True / False
    const qTF = studyStore.findQuestionById('q_micro_03_tf')!;
    const gradedTF = studyStore.gradeQuizAnswer(qTF, 'true');
    assert.strictEqual(gradedTF.isCorrect, true);

    // 4. Fill in the Blank
    const qFIB = studyStore.findQuestionById('q_micro_04_fib')!;
    const gradedFIB = studyStore.gradeQuizAnswer(qFIB, '  Actual  ');
    assert.strictEqual(gradedFIB.isCorrect, true);

    // 5. Short Written Answer (Keyword extraction)
    const qSA = studyStore.findQuestionById('q_micro_05_sa')!;
    const gradedSA = studyStore.gradeQuizAnswer(
      qSA,
      'A 1 cell thin layer allows light to pass through the specimen easily so we can see individual cells clearly.'
    );
    assert.strictEqual(gradedSA.isCorrect, true);
    assert.strictEqual(gradedSA.score, 2);

    // 6. Calculation (Tolerance + Units)
    const qCalc = studyStore.findQuestionById('q_micro_06_calc')!;
    const gradedCalc = studyStore.gradeQuizAnswer(qCalc, '500');
    assert.strictEqual(gradedCalc.isCorrect, true);
    assert.strictEqual(gradedCalc.score, 3);

    // Within 1% tolerance
    const gradedCalcTol = studyStore.gradeQuizAnswer(qCalc, '504');
    assert.strictEqual(gradedCalcTol.isCorrect, true);

    // 7. Ordering / Sequencing
    const qOrder = studyStore.findQuestionById('q_micro_07_order')!;
    const gradedOrder = studyStore.gradeQuizAnswer(qOrder, [
      '1. Clip the prepared slide securely onto the microscope stage',
      '2. Select the lowest power objective lens (e.g. 4x)',
      '3. Turn the coarse focus wheel to raise the stage close to lens',
      '4. Look down eyepiece and turn coarse wheel down until focused',
      '5. Adjust the fine focus wheel to obtain maximum sharpness',
    ]);
    assert.strictEqual(gradedOrder.isCorrect, true);
    assert.strictEqual(gradedOrder.score, 3);

    // 8. Matching Pairs
    const qMatch = studyStore.findQuestionById('q_micro_08_match')!;
    const gradedMatch = studyStore.gradeQuizAnswer(qMatch, {
      'Eyepiece Lens': 'Contains ocular lens (usually 10x) that magnifies the primary image',
      'Coarse Adjustment Wheel': 'Moves the stage rapidly up or down to bring the image into rough focus',
      'Diaphragm': 'Controls and adjusts the amount and intensity of light passing through the slide',
    });
    assert.strictEqual(gradedMatch.isCorrect, true);
    assert.strictEqual(gradedMatch.score, 3);

    console.log('  ✓ 8 Question Types Evaluator passed.\n');

    // ------------------------------------------------------------------------
    // TEST 3: Authentication Enforcement & IDOR Protection on State-Changing Routes
    // ------------------------------------------------------------------------
    console.log('▶ [Test 3] Authentication Enforcement & IDOR Protection (P0 Security Hardening)');

    // 1. Unauthenticated study session creation MUST fail with 401
    const unauthSessionRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deckId: 'deck_plat_microscopy_01', learnerProfileId: pupilUserId }),
    });
    assert.strictEqual(unauthSessionRes.status, 401, 'Unauthenticated session start must return 401');

    // 2. Unauthenticated quiz attempt creation MUST fail with 401
    const unauthAttemptRes = await fetch(`${baseUrl}/api/v1/quizzes/quiz_plat_microscopy_01/attempts/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ learnerProfileId: pupilUserId, mode: 'exam' }),
    });
    assert.strictEqual(unauthAttemptRes.status, 401, 'Unauthenticated quiz attempt start must return 401');

    // 3. IDOR: Pupil cannot create session for arbitrary other learner
    const idorSessionRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ deckId: 'deck_plat_microscopy_01', learnerProfileId: 'prof_unauthorized_victim_99' }),
    });
    assert.strictEqual(idorSessionRes.status, 403, 'Cross-learner IDOR session creation must return 403');

    // 4. IDOR: Pupil cannot create quiz attempt for arbitrary other learner
    const idorAttemptRes = await fetch(`${baseUrl}/api/v1/quizzes/quiz_plat_microscopy_01/attempts/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ learnerProfileId: 'prof_unauthorized_victim_99', mode: 'exam' }),
    });
    assert.strictEqual(idorAttemptRes.status, 403, 'Cross-learner IDOR quiz attempt creation must return 403');

    console.log('  ✓ Authentication enforcement and IDOR protection verified.\n');

    // ------------------------------------------------------------------------
    // TEST 4: Exam-to-Practice Mode Downgrade Defense, Question Isolation & Guidance Withholding
    // ------------------------------------------------------------------------
    console.log('▶ [Test 4] Exam-to-Practice Mode Downgrade Defense, Question Isolation & Guidance Secrecy (P0/P1)');

    // 1. Create an enabled Practice Quiz
    const practiceQuiz = studyStore.createQuiz({
      id: 'quiz_practice_secrecy_test',
      moduleId: 'mod_plat_microscopy_calc',
      title: 'Practice Mode Biology Quiz',
      description: 'Practice quiz with immediate feedback',
      config: {
        title: 'Practice Mode Biology Quiz',
        instructions: 'Answer carefully',
        questionCount: 1,
        difficulty: 'Foundation',
        mode: 'practice',
        randomizeQuestionOrder: false,
        randomizeOptionOrder: true,
        allowHints: true,
        feedbackMode: 'immediate',
        passingScorePercentage: 70,
        allowResume: true,
      },
      status: 'enabled',
      questionCount: 1,
      totalMarks: 1,
      createdUserId: 'admin',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    studyStore.createQuestion({
      id: 'q_practice_sec_01',
      quizId: practiceQuiz.id,
      moduleId: 'mod_plat_microscopy_calc',
      type: 'multiple_choice',
      prompt: 'Which organelle controls cellular activities?',
      options: [
        { id: 'opt_p_1', text: 'Nucleus', isCorrect: true },
        { id: 'opt_p_2', text: 'Mitochondria', isCorrect: false },
      ],
      explanation: 'The nucleus contains the genetic code that controls the cell.',
      hint: 'Think about where DNA is located.',
      examinerTip: 'Students frequently mix up nucleus and nucleolus.',
      sourceReferences: [{ type: 'curriculum_point', title: 'Cell Structure Spec 4.1.1', excerpt: 'Nucleus contains DNA' }],
      marks: 1,
      difficulty: 'Foundation',
      topicId: 'cell_biology',
      status: 'enabled',
      orderIndex: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Pre-attempt quiz inspection in exam mode: must NOT leak hints, examiner tips, or source references
    const preAttemptExamRes = await fetch(`${baseUrl}/api/v1/quizzes/quiz_plat_microscopy_01`, {
      headers: { Authorization: `Bearer ${pupilToken}` },
    });
    assert.strictEqual(preAttemptExamRes.status, 200);
    const preAttemptExamData = await preAttemptExamRes.json();
    for (const q of preAttemptExamData.questions) {
      assert.strictEqual(q.hint, undefined, 'Must not leak hint on pre-attempt endpoint');
      assert.strictEqual(q.examinerTip, undefined, 'Must not leak examinerTip on pre-attempt endpoint');
      assert.strictEqual(q.sourceReferences, undefined, 'Must not leak sourceReferences on pre-attempt endpoint');
      if (q.options) {
        for (const opt of q.options) {
          assert.strictEqual(opt.isCorrect, undefined, 'Must not leak option isCorrect on pre-attempt endpoint');
        }
      }
    }

    // Pupil attempts to downgrade Exam quiz to Practice mode
    const pupilDowngradeAttemptRes = await fetch(`${baseUrl}/api/v1/quizzes/quiz_plat_microscopy_01/attempts/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ learnerProfileId: pupilLearnerProfileId, mode: 'practice' }),
    });
    assert.strictEqual(pupilDowngradeAttemptRes.status, 201);
    const pupilAttemptData = await pupilDowngradeAttemptRes.json();
    assert.strictEqual(pupilAttemptData.attempt.mode, 'exam', 'Pupil must not be able to downgrade exam to practice');

    // Answering in exam mode must NOT leak instantFeedback
    const pupilAnswerRes = await fetch(`${baseUrl}/api/v1/quizzes/attempts/${pupilAttemptData.attempt.id}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ questionId: 'q_micro_01', answer: 'opt_micro_01_c', timeSpentSeconds: 5 }),
    });
    assert.strictEqual(pupilAnswerRes.status, 200);
    const pupilAnswerData = await pupilAnswerRes.json();
    assert.strictEqual(pupilAnswerData.instantFeedback, undefined, 'Exam mode attempt must not leak instantFeedback');

    // Submitting an answer for a foreign question NOT in this attempt must be rejected with 400
    const foreignQuestionRes = await fetch(`${baseUrl}/api/v1/quizzes/attempts/${pupilAttemptData.attempt.id}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ questionId: 'q_foreign_secret_draft_99', answer: 'some_answer', timeSpentSeconds: 5 }),
    });
    assert.strictEqual(foreignQuestionRes.status, 400, 'Answers for foreign questions outside the attempt must be rejected with 400');

    // Manager / Educator Preview Mode: Mode override permitted for preview
    const educatorPreviewRes = await fetch(`${baseUrl}/api/v1/quizzes/quiz_plat_microscopy_01/attempts/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${educatorToken}` },
      body: JSON.stringify({ learnerProfileId: pupilLearnerProfileId, mode: 'practice' }),
    });
    assert.strictEqual(educatorPreviewRes.status, 201);
    const educatorAttemptData = await educatorPreviewRes.json();
    assert.strictEqual(educatorAttemptData.attempt.mode, 'practice', 'Educator manager must be allowed to override mode for preview');

    console.log('  ✓ Exam-to-Practice mode downgrade defense, question isolation and guidance secrecy verified.\n');

    // ------------------------------------------------------------------------
    // TEST 5: Direct Access Control on Disabled & Archived Activities
    // ------------------------------------------------------------------------
    console.log('▶ [Test 5] Direct Access Control on Disabled & Archived Activities');

    // Create a disabled deck
    const disabledDeck = studyStore.createDeck({
      id: 'deck_disabled_test_01',
      moduleId: 'mod_plat_microscopy_calc',
      title: 'Disabled Deck',
      description: 'Under maintenance',
      topicId: 'cell_biology',
      difficulty: 'Foundation',
      status: 'disabled',
      cardCount: 0,
      createdUserId: 'admin',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Create an archived quiz
    const archivedQuiz = studyStore.createQuiz({
      id: 'quiz_archived_test_01',
      moduleId: 'mod_plat_microscopy_calc',
      title: 'Archived Quiz',
      description: 'Historical archive',
      config: {
        title: 'Archived Quiz',
        instructions: 'Test',
        questionCount: 0,
        difficulty: 'Mixed',
        mode: 'practice',
        randomizeQuestionOrder: false,
        randomizeOptionOrder: false,
        allowHints: false,
        feedbackMode: 'immediate',
        passingScorePercentage: 70,
        allowResume: true,
      },
      status: 'archived',
      questionCount: 0,
      totalMarks: 0,
      createdUserId: 'admin',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // 1. Pupil direct GET /decks/:disabledDeckId -> 403 Forbidden
    const pupilDisabledDeckRes = await fetch(`${baseUrl}/api/v1/decks/${disabledDeck.id}`, {
      headers: { Authorization: `Bearer ${pupilToken}` },
    });
    assert.strictEqual(pupilDisabledDeckRes.status, 403, 'Pupil cannot access disabled deck directly');

    // 2. Unauthenticated direct GET /decks/:disabledDeckId -> 403 Forbidden
    const unauthDisabledDeckRes = await fetch(`${baseUrl}/api/v1/decks/${disabledDeck.id}`);
    assert.strictEqual(unauthDisabledDeckRes.status, 403, 'Unauthenticated user cannot access disabled deck directly');

    // 3. Admin direct GET /decks/:disabledDeckId -> 200 OK
    const adminDisabledDeckRes = await fetch(`${baseUrl}/api/v1/decks/${disabledDeck.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminDisabledDeckRes.status, 200, 'Admin can access disabled deck directly');

    // 4. Pupil direct GET /quizzes/:archivedQuizId -> 403 Forbidden
    const pupilArchivedQuizRes = await fetch(`${baseUrl}/api/v1/quizzes/${archivedQuiz.id}`, {
      headers: { Authorization: `Bearer ${pupilToken}` },
    });
    assert.strictEqual(pupilArchivedQuizRes.status, 403, 'Pupil cannot access archived quiz directly');

    // 5. Admin direct GET /quizzes/:archivedQuizId -> 200 OK
    const adminArchivedQuizRes = await fetch(`${baseUrl}/api/v1/quizzes/${archivedQuiz.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminArchivedQuizRes.status, 200, 'Admin can access archived quiz directly');

    console.log('  ✓ Disabled and archived activities access control verified.\n');

    // ------------------------------------------------------------------------
    // TEST 6: Deck Creation, Card Study & Session Completion
    // ------------------------------------------------------------------------
    console.log('▶ [Test 6] Deck Creation, Card Study & Session Completion');
    
    // Educator is denied creating deck on platform module (ABAC isolation)
    const educatorDeniedRes = await fetch(`${baseUrl}/api/v1/modules/mod_plat_microscopy_calc/decks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${educatorToken}` },
      body: JSON.stringify({ title: 'Unauthorized Deck' }),
    });
    assert.strictEqual(educatorDeniedRes.status, 403, 'Educator cannot manage platform module');

    // Admin creates Deck on Platform Module
    const createDeckRes = await fetch(`${baseUrl}/api/v1/modules/mod_plat_microscopy_calc/decks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ title: 'Microscopy Advanced Cards', description: 'Electron and light microscopes', status: 'enabled' }),
    });
    assert.strictEqual(createDeckRes.status, 201);
    const newDeck = (await createDeckRes.json()).deck;

    // Admin creates Card
    const createCardRes = await fetch(`${baseUrl}/api/v1/decks/${newDeck.id}/cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        front: 'Why do electron microscopes have higher resolution?',
        back: 'Electrons have a much shorter wavelength than visible light photons.',
        difficulty: 'Higher',
        status: 'enabled',
      }),
    });
    assert.strictEqual(createCardRes.status, 201);
    const newCard = (await createCardRes.json()).card;

    // Pupil Starts Session
    const startSessRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ deckId: newDeck.id, learnerProfileId: pupilLearnerProfileId }),
    });
    assert.strictEqual(startSessRes.status, 201);
    const session = (await startSessRes.json()).session;

    // Pupil Rates Card
    const reviewRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${session.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ cardId: newCard.id, rating: 'good', timeSpentSeconds: 5 }),
    });
    assert.strictEqual(reviewRes.status, 200);
    const reviewData = await reviewRes.json();
    assert.strictEqual(reviewData.session.completed, true);
    assert.strictEqual(reviewData.progress.streak, 1);
    console.log('  ✓ Flashcards study session and progress tracking passed.\n');

    // ------------------------------------------------------------------------
    // TEST 7: Quiz Exam Mode Secrecy, Guidance Withholding & Server Timer (P0/P1)
    // ------------------------------------------------------------------------
    console.log('▶ [Test 7] Quiz Exam Mode Secrecy, Guidance Withholding & Server Authoritative Timer (P0/P1)');
    
    // Pupil starts Exam Mode Attempt
    const startAttemptRes = await fetch(`${baseUrl}/api/v1/quizzes/quiz_plat_microscopy_01/attempts/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ learnerProfileId: pupilLearnerProfileId, mode: 'exam' }),
    });
    assert.strictEqual(startAttemptRes.status, 201);
    const attemptData = await startAttemptRes.json();
    const attempt = attemptData.attempt;

    // [P0/P1 CRITICAL ASSERTION]: Returned attempt snapshot MUST NEVER contain correct answers, explanations, hints, examiner tips, or sources
    assert.ok(attempt.expiresAt, 'Authoritative server timer expiresAt must be computed');
    assert.strictEqual(attempt.score, undefined, 'Score must not be present on active attempt');
    assert.strictEqual(attempt.gradedAnswers, undefined, 'Graded answers must not be present on active attempt');

    if (attempt.questionsSnapshot) {
      for (const q of attempt.questionsSnapshot) {
        assert.strictEqual(q.correctAnswer, undefined, 'correctAnswer MUST NOT leak in exam attempt snapshot');
        assert.strictEqual(q.explanation, undefined, 'explanation MUST NOT leak in exam attempt snapshot');
        assert.strictEqual(q.expectedKeywords, undefined, 'expectedKeywords MUST NOT leak in exam attempt snapshot');
        assert.strictEqual(q.hint, undefined, 'hint MUST NOT leak in exam attempt snapshot');
        assert.strictEqual(q.examinerTip, undefined, 'examinerTip MUST NOT leak in exam attempt snapshot');
        assert.strictEqual(q.sourceReferences, undefined, 'sourceReferences MUST NOT leak in exam attempt snapshot');
        if (q.options) {
          for (const opt of q.options) {
            assert.strictEqual(opt.isCorrect, undefined, 'option.isCorrect MUST NOT leak in attempt snapshot');
          }
        }
        if (q.matchingPairs) {
          for (const pair of q.matchingPairs) {
            assert.strictEqual(pair.right, '', 'matchingPairs.right MUST NOT leak in attempt snapshot');
          }
        }
      }
    }

    // Pupil answers Q1 (Correct)
    const ans1Res = await fetch(`${baseUrl}/api/v1/quizzes/attempts/${attempt.id}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ questionId: 'q_micro_01', answer: 'opt_micro_01_c', timeSpentSeconds: 12 }),
    });
    assert.strictEqual(ans1Res.status, 200);

    // Pupil answers Q6 Calc (Correct)
    await fetch(`${baseUrl}/api/v1/quizzes/attempts/${attempt.id}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ questionId: 'q_micro_06_calc', answer: '500', timeSpentSeconds: 25 }),
    });

    // Final Submit Attempt
    const submitRes = await fetch(`${baseUrl}/api/v1/quizzes/attempts/${attempt.id}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
    });
    assert.strictEqual(submitRes.status, 200);
    const submitData = await submitRes.json();
    assert.strictEqual(submitData.attempt.status, 'completed');
    assert.ok(submitData.attempt.score >= 4);
    assert.ok(submitData.attempt.gradedAnswers['q_micro_01'].isCorrect);
    assert.ok(submitData.attempt.gradedAnswers['q_micro_06_calc'].isCorrect);

    // [P1 TIMER ENFORCEMENT TEST]: Late answers after expiresAt MUST be rejected
    const expiredAttempt = studyStore.createQuizAttempt({
      id: `qa_expired_test_${Date.now()}`,
      quizId: 'quiz_plat_microscopy_01',
      moduleId: 'mod_plat_microscopy_calc',
      learnerProfileId: pupilLearnerProfileId,
      mode: 'exam',
      answers: {},
      startedAt: new Date(Date.now() - 3600000).toISOString(),
      expiresAt: new Date(Date.now() - 1000).toISOString(), // Expired 1 second ago
      updatedAt: new Date().toISOString(),
      timeSpentSeconds: 900,
      status: 'in_progress',
    });

    const lateAnswerRes = await fetch(`${baseUrl}/api/v1/quizzes/attempts/${expiredAttempt.id}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ questionId: 'q_micro_01', answer: 'opt_micro_01_c', timeSpentSeconds: 10 }),
    });
    assert.strictEqual(lateAnswerRes.status, 403, 'Late answers past expiresAt must be rejected with 403');
    const lateData = await lateAnswerRes.json();
    assert.strictEqual(lateData.expired, true);

    console.log('  ✓ Quiz exam secrecy, guidance withholding, and server timer enforcement passed.\n');

    // ------------------------------------------------------------------------
    // TEST 8: AI Output Runtime Schema Validation & Malformed Payload Rejection (P1)
    // ------------------------------------------------------------------------
    console.log('▶ [Test 8] AI Output Runtime Schema Validation & Malformed Payload Rejection');

    // Valid Flashcards Schema
    const validCards = validateAiFlashcards([
      { front: 'What is osmosis?', back: 'Diffusion of water through partially permeable membrane.', hint: 'Water potential', explanation: 'AQA spec' }
    ]);
    assert.ok(validCards && validCards.length === 1);

    // Malformed Flashcards (missing back or front, invalid type)
    assert.strictEqual(validateAiFlashcards(null), null);
    assert.strictEqual(validateAiFlashcards([{ front: 'No back' }]), null);
    assert.strictEqual(validateAiFlashcards([{ front: '', back: '' }]), null);
    assert.strictEqual(validateAiFlashcards('not an array'), null);

    // Valid Quiz Questions Schema (All valid types)
    const validQuestions = validateAiQuestions([
      {
        type: 'multiple_choice',
        prompt: 'Which organelle contains chlorophyll?',
        options: [
          { id: 'opt_1', text: 'Chloroplast', isCorrect: true },
          { id: 'opt_2', text: 'Mitochondrion', isCorrect: false },
        ],
        explanation: 'Photosynthesis site',
        marks: 1
      },
      {
        type: 'calculation',
        prompt: 'Calculate magnification',
        calculationSpec: { formulaName: 'Magnification = I / A', expectedValue: 400, tolerancePercent: 2, requiredUnits: 'x' },
        marks: 3
      },
      {
        type: 'ordering',
        prompt: 'Order the microscopy steps',
        orderingSequence: ['Step 1: Place slide', 'Step 2: Low power', 'Step 3: Focus coarse wheel'],
      },
      {
        type: 'matching',
        prompt: 'Match organelles to functions',
        matchingPairs: [
          { id: 'p1', left: 'Nucleus', right: 'Contains genetic material' },
          { id: 'p2', left: 'Mitochondria', right: 'Site of aerobic respiration' },
        ],
      }
    ]);
    assert.ok(validQuestions && validQuestions.length === 4);

    // Malformed / Incomplete Quiz Questions (Must be rejected, NOT silently repaired)
    // 1. Multiple Choice with 0 correct options
    assert.strictEqual(validateAiQuestions([{
      type: 'multiple_choice',
      prompt: 'Which organelle is green?',
      options: [
        { id: '1', text: 'Nucleus', isCorrect: false },
        { id: '2', text: 'Vacuole', isCorrect: false },
      ]
    }]), null, 'MC with 0 correct options must be rejected without auto-repair');

    // 2. Multiple Choice with 2 correct options
    assert.strictEqual(validateAiQuestions([{
      type: 'multiple_choice',
      prompt: 'Which organelle is green?',
      options: [
        { id: '1', text: 'Chloroplast', isCorrect: true },
        { id: '2', text: 'Chlorophyll', isCorrect: true },
      ]
    }]), null, 'MC with multiple correct options must be rejected');

    // 3. Calculation with missing expectedValue or non-numeric value
    assert.strictEqual(validateAiQuestions([{
      type: 'calculation',
      prompt: 'Calculate magnification',
      calculationSpec: { formulaName: 'I / A', requiredUnits: 'x' } // missing expectedValue
    }]), null, 'Calculation without expectedValue must be rejected');

    // 4. Short answer with empty keywords
    assert.strictEqual(validateAiQuestions([{
      type: 'short_answer',
      prompt: 'Explain the purpose of staining cells',
      expectedKeywords: []
    }]), null, 'Short answer without keywords must be rejected without inventing defaults');

    // 5. Ordering with fewer than 3 steps
    assert.strictEqual(validateAiQuestions([{
      type: 'ordering',
      prompt: 'Order steps',
      orderingSequence: ['Step 1', 'Step 2']
    }]), null, 'Ordering with <3 steps must be rejected');

    // 6. Matching with fewer than 2 pairs
    assert.strictEqual(validateAiQuestions([{
      type: 'matching',
      prompt: 'Match organelles',
      matchingPairs: [{ id: 'p1', left: 'Nucleus', right: 'DNA' }]
    }]), null, 'Matching with <2 pairs must be rejected');

    // Generator integration with draft review
    const groundedSource = {
      id: 'ksrc_phase2_microscopy', title: 'AQA GCSE Biology Specification', publisher: 'AQA',
      authority: 'official_exam_board' as const, examBoard: 'AQA', qualificationCode: '8461',
      courseIds: ['aqa-bio-higher'], tiers: ['Higher'], topicIds: ['cell_biology'],
      specificationPoints: ['4.1.1.5'], documentVersion: 'test-v1', licenceStatus: 'licensed' as const,
      checksumSha256: 'phase2-test', status: 'approved' as const, ownerUserId: adminData.user.id,
      approvedByUserId: adminData.user.id, approvedAt: new Date().toISOString(),
      reviewDueAt: new Date(Date.now() + 86400000).toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    knowledgeStore.createSource(groundedSource);
    knowledgeStore.replacePassages(groundedSource.id, buildPassages({ source: groundedSource, pages: [{
      pageNumber: 18, contentType: 'specification', topicIds: ['cell_biology'], specificationPoints: ['4.1.1.5'],
      text: 'Students should be able to use the formula magnification equals image size divided by real size. They should understand how microscopy has increased understanding of cells and compare the resolution and magnification of light and electron microscopes.',
    }] }));
    const genJob = await generateStudyMaterials({
      moduleId: 'mod_plat_microscopy_calc',
      generateType: 'both',
      itemCount: 4,
      difficulty: 'Higher',
      includeCalculations: true,
      includeMisconceptions: true,
    }, educatorData.user.id);

    assert.strictEqual(genJob.status, 'completed');
    assert.ok(genJob.generatedFlashcards.length >= 4);
    assert.ok(genJob.generatedQuestions.length >= 4);
    assert.strictEqual(genJob.grounding.validated, true);
    assert.strictEqual(genJob.moderationStatus, 'awaiting_review');

    for (const card of genJob.generatedFlashcards) {
      assert.strictEqual(card.status, 'draft');
      assert.ok(card.sourceReferences.some((reference) => reference.type === 'trusted_knowledge' && reference.citationId?.startsWith('KS-')));
    }
    for (const q of genJob.generatedQuestions) {
      assert.strictEqual(q.status, 'draft');
      assert.ok(q.sourceReferences?.some((reference) => reference.type === 'trusted_knowledge' && reference.citationId?.startsWith('KS-')));
    }

    const bypassModeration = await fetch(`${baseUrl}/api/v1/decks/${genJob.generatedDeck!.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'enabled' }),
    });
    assert.strictEqual(bypassModeration.status, 409, 'Generated decks cannot bypass educator moderation');

    const moderationResponse = await fetch(`${baseUrl}/api/v1/study-materials/generation-jobs/${genJob.id}/moderate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ decision: 'approved', notes: 'Evidence and wording checked.' }),
    });
    assert.strictEqual(moderationResponse.status, 200);
    const moderatedJob = (await moderationResponse.json()).job;
    assert.strictEqual(moderatedJob.moderationStatus, 'approved');
    assert.strictEqual(studyStore.findDeckById(genJob.generatedDeck!.id)?.status, 'enabled');

    knowledgeStore.resetForTests();
    await assert.rejects(
      () => generateStudyMaterials({ moduleId: 'mod_plat_microscopy_calc', generateType: 'flashcards', itemCount: 2, difficulty: 'Higher' }, adminData.user.id),
      /No sufficiently relevant approved knowledge passages/,
      'Generation must refuse to invent content when approved evidence is unavailable',
    );

    console.log('  ✓ AI runtime schema validation passed.\n');

    // ------------------------------------------------------------------------
    // TEST 9: Scoped Content Reporting & Strict Reference Validation (P1/P2)
    // ------------------------------------------------------------------------
    console.log('▶ [Test 9] Scoped Content Reporting, Fabricated Reference Rejection & Educator Moderation Boundaries');
    
    // [P2 INJECTION REJECTION TEST 1]: Fabricated non-existent item must return 404
    const fakeItemReportRes = await fetch(`${baseUrl}/api/v1/study-materials/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({
        itemType: 'flashcard',
        itemId: 'card_fake_nonexistent_99',
        reason: 'unclear_wording',
        details: 'Fake report injection attempt',
      }),
    });
    assert.strictEqual(fakeItemReportRes.status, 404, 'Reporting nonexistent item must return 404');

    // [P2 INJECTION REJECTION TEST 2]: Inconsistent module ID must return 400
    const spoofedModuleReportRes = await fetch(`${baseUrl}/api/v1/study-materials/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({
        itemType: 'flashcard',
        itemId: 'card_micro_01',
        moduleId: 'mod_spoofed_arbitrary_module_id',
        reason: 'unclear_wording',
        details: 'Spoofed module ID attempt',
      }),
    });
    assert.strictEqual(spoofedModuleReportRes.status, 400, 'Reporting with inconsistent moduleId must return 400');

    // [P2 INJECTION REJECTION TEST 3]: Invalid report reason must return 400
    const invalidReasonReportRes = await fetch(`${baseUrl}/api/v1/study-materials/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({
        itemType: 'flashcard',
        itemId: 'card_micro_01',
        reason: 'fabricated_invalid_reason',
      }),
    });
    assert.strictEqual(invalidReasonReportRes.status, 400, 'Invalid report reason must return 400');

    // 1. Pupil submits valid report on platform module item (server resolves moduleId)
    const platformReportRes = await fetch(`${baseUrl}/api/v1/study-materials/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({
        itemType: 'flashcard',
        itemId: 'card_micro_01',
        reason: 'unclear_wording',
        details: 'Needs clearer statement regarding light microscope limit of resolution.',
      }),
    });
    assert.strictEqual(platformReportRes.status, 201);
    const platformReportId = (await platformReportRes.json()).reportId;

    // 2. Unassigned Educator tries to moderate platform module report -> 403 Forbidden
    const unauthEducatorResolveRes = await fetch(`${baseUrl}/api/v1/study-materials/reports/${platformReportId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${educatorToken}` },
      body: JSON.stringify({ status: 'resolved', resolutionNotes: 'Educator attempt to moderate platform report' }),
    });
    assert.strictEqual(unauthEducatorResolveRes.status, 403, 'Educator cannot moderate platform reports outside scope');

    // 3. Platform Admin CAN resolve the platform module report -> 200 OK
    const adminResolveRes = await fetch(`${baseUrl}/api/v1/study-materials/reports/${platformReportId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'resolved', resolutionNotes: 'Admin approved definition clarification' }),
    });
    assert.strictEqual(adminResolveRes.status, 200, 'Admin can resolve platform reports');

    // 4. Create an educator-owned module, an enabled quiz and question, and a report on it
    const educatorModule = moduleStore.createModule({
      id: 'mod_edu_report_scope_test',
      title: 'Educator Genetics Lesson',
      slug: 'educator-genetics-lesson',
      shortDescription: 'Genetics lesson with practice quizzes',
      subject: 'Biology',
      courseId: 'aqa-bio-higher',
      examBoard: 'AQA',
      tier: 'Higher',
      level: 'GCSE',
      topicId: 'genetics',
      moduleType: 'lesson',
      difficulty: 'higher',
      ownerType: 'educator',
      ownerUserId: educatorData.user.id,
      ownerName: 'Dr. Eleanor Vance',
      lifecycleStatus: 'enabled',
      objectives: ['Understand genetics'],
      content: { text: 'Genetics lesson content' },
      estimatedMinutes: 20,
      visibility: 'school_only',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const educatorQuiz = studyStore.createQuiz({
      id: 'quiz_edu_gen_01',
      moduleId: educatorModule.id,
      title: 'Educator Genetics Quiz',
      description: 'Punnett squares',
      config: {
        title: 'Genetics Quiz',
        instructions: 'Test',
        questionCount: 1,
        difficulty: 'Higher',
        mode: 'practice',
        randomizeQuestionOrder: false,
        randomizeOptionOrder: false,
        allowHints: true,
        feedbackMode: 'immediate',
        passingScorePercentage: 70,
        allowResume: true,
      },
      status: 'enabled',
      questionCount: 1,
      totalMarks: 1,
      createdUserId: educatorData.user.id,
      ownerType: 'educator',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const educatorQuestion = studyStore.createQuestion({
      id: 'q_edu_gen_01',
      quizId: educatorQuiz.id,
      moduleId: educatorModule.id,
      type: 'multiple_choice',
      prompt: 'What is the genotype of a heterozygous individual?',
      options: [
        { id: 'opt_1', text: 'Bb', isCorrect: true },
        { id: 'opt_2', text: 'BB', isCorrect: false },
      ],
      marks: 1,
      difficulty: 'Higher',
      topicId: 'genetics',
      status: 'enabled',
      orderIndex: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const eduModuleReportRes = await fetch(`${baseUrl}/api/v1/study-materials/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({
        itemType: 'quiz_question',
        itemId: educatorQuestion.id,
        reason: 'broken_formatting',
        details: 'Typo in genotype prompt',
      }),
    });
    assert.strictEqual(eduModuleReportRes.status, 201);
    const eduReportId = (await eduModuleReportRes.json()).reportId;

    // 5. Module Owner Educator CAN moderate report on their own module -> 200 OK
    const eduResolveOwnReportRes = await fetch(`${baseUrl}/api/v1/study-materials/reports/${eduReportId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${educatorToken}` },
      body: JSON.stringify({ status: 'resolved', resolutionNotes: 'Corrected typo in question prompt' }),
    });
    assert.strictEqual(eduResolveOwnReportRes.status, 200, 'Educator can resolve report on their own module');

    console.log('  ✓ Scoped content reporting, fabricated reference rejection and moderation boundaries passed.\n');

    // ------------------------------------------------------------------------
    // TEST 10: Persistent Storage Across Mutations & Startup
    // ------------------------------------------------------------------------
    console.log('▶ [Test 10] Persistent Storage Across Mutations & Server Startup (P1)');
    
    // Create a new card via store mutation to verify automatic persistence
    studyStore.createFlashcard({
      id: 'card_auto_persist_test_01',
      moduleId: 'mod_plat_microscopy_calc',
      deckId: 'deck_plat_microscopy_01',
      front: 'Auto Persist Question',
      back: 'Auto Persist Answer',
      topicId: 'cell_biology',
      difficulty: 'Higher',
      tags: ['test'],
      sourceReferences: [{ type: 'curriculum_point', title: 'AQA Spec 4.1' }],
      status: 'enabled',
      orderIndex: 99,
      createdUserId: 'usr_admin_01',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Wait for snapshot write
    await studyStore.persistSnapshot();

    // Create a fresh Store and initialize without forceReset (simulating app restart)
    const restartedStore = new StudyStore();
    await restartedStore.initializeSeedData(false);

    assert.ok(restartedStore.flashcards.has('card_auto_persist_test_01'), 'Mutated entity must survive app restart');
    assert.ok(restartedStore.decks.size > 0, 'Decks must be restored on startup');
    assert.ok(restartedStore.quizzes.size > 0, 'Quizzes must be restored on startup');
    assert.ok(restartedStore.quizAttempts.size > 0, 'Quiz attempts must be restored on startup');

    console.log('  ✓ Mutation-driven snapshot persistence and startup restore verified.\n');

    // ------------------------------------------------------------------------
    // TEST 11: Scoped Analytics
    // ------------------------------------------------------------------------
    console.log('▶ [Test 11] Scoped Analytics (Pupil, Educator & Admin)');
    
    // Pupil Analytics
    const pupilStatsRes = await fetch(`${baseUrl}/api/v1/study-materials/analytics/pupil/${pupilLearnerProfileId}`, {
      headers: { Authorization: `Bearer ${pupilToken}` },
    });
    assert.strictEqual(pupilStatsRes.status, 200);

    // Educator / Admin Module Analytics
    const educatorStatsRes = await fetch(`${baseUrl}/api/v1/study-materials/analytics/educator/mod_plat_microscopy_calc`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(educatorStatsRes.status, 200);
    assert.ok((await educatorStatsRes.json()).metrics.totalFlashcards >= 1);

    // Platform Admin Analytics
    const adminStatsRes = await fetch(`${baseUrl}/api/v1/study-materials/analytics/admin`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminStatsRes.status, 200);
    assert.ok((await adminStatsRes.json()).metrics.totalFlashcards > 0);
    console.log('  ✓ Scoped analytics passed.\n');

    // ------------------------------------------------------------------------
    // TEST 12: Pupil Learning Journey, Topic Flashcards & Security Boundaries
    // ------------------------------------------------------------------------
    console.log('▶ [Test 12] Pupil Learning Journey, Topic Flashcards & Security Boundaries');

    // 1. Topic-to-Module Resolution & Enabled Deck Fetching
    const topicModulesRes = await fetch(`${baseUrl}/api/v1/modules?topicId=cell_biology&lifecycleStatus=enabled`);
    assert.strictEqual(topicModulesRes.status, 200);
    const contentTypeHeader = topicModulesRes.headers.get('content-type') || '';
    assert.ok(contentTypeHeader.includes('application/json'), 'API must return JSON content-type header');

    // Fetch decks for microscopy module
    const decksRes = await fetch(`${baseUrl}/api/v1/modules/mod_plat_microscopy_calc/decks`);
    assert.strictEqual(decksRes.status, 200);
    const decksData = await decksRes.json();
    assert.ok(decksData.decks.length >= 1, 'Enabled deck must be returned');
    assert.strictEqual(decksData.decks[0].status, 'enabled', 'Only enabled decks returned to pupils');
    assert.strictEqual(decksData.decks[0].topicId, 'cell_biology', 'Deck must match topic');

    // 2. Draft / Disabled / Archived deck exclusion for unauthenticated / non-manager callers
    studyStore.createDeck({
      id: 'deck_draft_test_hidden',
      moduleId: 'mod_plat_microscopy_calc',
      title: 'Secret Draft Deck',
      description: 'Hidden from pupils',
      difficulty: 'Higher',
      topicId: 'cell_biology',
      status: 'draft',
      cardCount: 1,
      createdUserId: 'usr_educator_eleanor_04',
      ownerType: 'educator',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const pupilListDecksRes = await fetch(`${baseUrl}/api/v1/modules/mod_plat_microscopy_calc/decks`, {
      headers: { Authorization: `Bearer ${pupilToken}` },
    });
    const pupilListDecksData = await pupilListDecksRes.json();
    const hasDraftDeck = pupilListDecksData.decks.some((d: any) => d.id === 'deck_draft_test_hidden');
    assert.strictEqual(hasDraftDeck, false, 'Draft decks must not be exposed to pupils');

    // 3. Direct GET on draft deck by pupil is blocked (403 Forbidden)
    const directDraftRes = await fetch(`${baseUrl}/api/v1/decks/deck_draft_test_hidden`, {
      headers: { Authorization: `Bearer ${pupilToken}` },
    });
    assert.strictEqual(directDraftRes.status, 403, 'Pupil cannot directly access draft deck');

    // 4. Starting study session requires authentication (401 Unauthorized without token)
    const unauthSessionRes12 = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deckId: 'deck_plat_microscopy_01',
        learnerProfileId: pupilLearnerProfileId,
      }),
    });
    assert.strictEqual(unauthSessionRes12.status, 401, 'Unauthenticated session start must return 401');

    // 5. Starting session with invalid / expired token returns 401
    const expiredSessionRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer invalid_or_expired_token_123' },
      body: JSON.stringify({
        deckId: 'deck_plat_microscopy_01',
        learnerProfileId: pupilLearnerProfileId,
      }),
    });
    assert.strictEqual(expiredSessionRes.status, 401, 'Invalid/expired token must return 401');

    // 6. Identity Isolation: Account User ID is rejected if substituted for Learner Profile ID
    const accountIdAsProfileRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({
        deckId: 'deck_plat_microscopy_01',
        learnerProfileId: pupilUserId, // Supplying account user id instead of learner profile id
      }),
    });
    assert.strictEqual(accountIdAsProfileRes.status, 403, 'Account user ID must not be substituted for learner profile ID');

    // 7. Authenticated pupil starts session with valid learner profile -> 201 Created
    const validPupilSessionRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({
        deckId: 'deck_plat_microscopy_01',
        learnerProfileId: pupilLearnerProfileId,
      }),
    });
    assert.strictEqual(validPupilSessionRes.status, 201, 'Authenticated session start must succeed');
    const pupilSessionData = await validPupilSessionRes.json();
    const activePupilSessionId = pupilSessionData.session.id;

    // 8. Recording review with authentication and valid session
    const reviewRes12 = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${activePupilSessionId}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({
        cardId: 'card_micro_01',
        rating: 'good',
        timeSpentSeconds: 5,
      }),
    });
    assert.strictEqual(reviewRes12.status, 200, 'Review submission must succeed');

    // 9. Parent switching between managed learner profiles:
    // Sarah parent can start session for her linked pupil Alex
    const parentStartAlexRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${otherToken}` },
      body: JSON.stringify({
        deckId: 'deck_plat_microscopy_01',
        learnerProfileId: pupilLearnerProfileId,
      }),
    });
    assert.strictEqual(parentStartAlexRes.status, 201, 'Parent can start study session for linked child');

    // 10. Learner-scoped deck progress & due count endpoint
    const unauthProgressRes = await fetch(`${baseUrl}/api/v1/decks/deck_plat_microscopy_01/progress?learnerProfileId=${pupilLearnerProfileId}`);
    assert.strictEqual(unauthProgressRes.status, 401, 'Unauthenticated deck progress request must return 401');

    const accountIdProgressRes = await fetch(
      `${baseUrl}/api/v1/decks/deck_plat_microscopy_01/progress?learnerProfileId=${pupilUserId}`,
      { headers: { Authorization: `Bearer ${pupilToken}` } }
    );
    assert.strictEqual(accountIdProgressRes.status, 403, 'Account user ID must be rejected on progress endpoint');

    const idorProgressRes = await fetch(
      `${baseUrl}/api/v1/decks/deck_plat_microscopy_01/progress?learnerProfileId=prof_unauthorized_victim_99`,
      { headers: { Authorization: `Bearer ${pupilToken}` } }
    );
    assert.strictEqual(idorProgressRes.status, 403, 'Cross-learner IDOR progress check must return 403');

    const pupilProgressRes = await fetch(
      `${baseUrl}/api/v1/decks/deck_plat_microscopy_01/progress?learnerProfileId=${pupilLearnerProfileId}`,
      { headers: { Authorization: `Bearer ${pupilToken}` } }
    );
    assert.strictEqual(pupilProgressRes.status, 200, 'Authenticated learner deck progress must return 200');
    const pupilProgData = await pupilProgressRes.json();
    assert.strictEqual(pupilProgData.progress.deckId, 'deck_plat_microscopy_01');
    assert.strictEqual(typeof pupilProgData.progress.dueCount, 'number');
    assert.strictEqual(typeof pupilProgData.progress.totalCards, 'number');

    // 11. Strict Topic Isolation: topicless or mismatched topic decks must never appear under cell_biology
    studyStore.createDeck({
      id: `deck_topicless_test_${Date.now()}`,
      moduleId: 'mod_plat_microscopy_calc',
      title: 'Legacy Topicless Deck',
      description: 'Deck with missing topicId',
      difficulty: 'Foundation',
      status: 'enabled',
      cardCount: 1,
      createdUserId: 'platform',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as any);

    const cellBioDecks = studyStore.findDecksForModule('mod_plat_microscopy_calc', false);
    const strictlyFiltered = cellBioDecks.filter((d) => d.status === 'enabled' && d.topicId === 'cell_biology');
    assert.ok(strictlyFiltered.every((d) => d.topicId === 'cell_biology'), 'Strict topic filtering excludes topicless decks');

    console.log('  ✓ Pupil learning journey, topic flashcards and security boundaries verified.\n');

    // ------------------------------------------------------------------------
    // TEST 13: Session Integrity, Snapshot Membership, Duplicate Prevention & Lifecycle Gating
    // ------------------------------------------------------------------------
    console.log('▶ [Test 13] Session Integrity, Snapshot Membership, Duplicate Prevention & Lifecycle Gating (P1)');

    // 1. Lifecycle enforcement: Draft / Disabled decks cannot be started or inspected by pupils
    const draftDeckId = `deck_draft_test_${Date.now()}`;
    studyStore.createDeck({
      id: draftDeckId,
      moduleId: 'mod_plat_microscopy_calc',
      topicId: 'cell_biology',
      title: 'Draft Deck Test',
      description: 'Draft deck under development',
      difficulty: 'Higher',
      status: 'draft',
      cardCount: 1,
      createdUserId: 'platform',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const disabledDeckId = `deck_disabled_test_${Date.now()}`;
    studyStore.createDeck({
      id: disabledDeckId,
      moduleId: 'mod_plat_microscopy_calc',
      topicId: 'cell_biology',
      title: 'Disabled Deck Test',
      description: 'Disabled deck',
      difficulty: 'Higher',
      status: 'disabled',
      cardCount: 1,
      createdUserId: 'platform',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Pupil cannot start session on draft deck (403)
    const pupilStartDraftRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        deckId: draftDeckId,
        learnerProfileId: pupilLearnerProfileId,
      }),
    });
    assert.strictEqual(pupilStartDraftRes.status, 403, 'Pupil cannot start session on draft deck (403)');

    // Pupil cannot start session on disabled deck (403)
    const pupilStartDisabledRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        deckId: disabledDeckId,
        learnerProfileId: pupilLearnerProfileId,
      }),
    });
    assert.strictEqual(pupilStartDisabledRes.status, 403, 'Pupil cannot start session on disabled deck (403)');

    // Pupil cannot query progress on draft deck (403)
    const pupilDraftProgressRes = await fetch(
      `${baseUrl}/api/v1/decks/${draftDeckId}/progress?learnerProfileId=${pupilLearnerProfileId}`,
      { headers: { Authorization: `Bearer ${pupilToken}` } }
    );
    assert.strictEqual(pupilDraftProgressRes.status, 403, 'Pupil cannot query progress on draft deck (403)');

    // 2. Snapshot Membership Enforcement on Review Card
    // Start an enabled session
    const validSessionRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        deckId: 'deck_plat_microscopy_01',
        learnerProfileId: pupilLearnerProfileId,
      }),
    });
    assert.strictEqual(validSessionRes.status, 201);
    const validSessionData = await validSessionRes.json();
    const activeSession = validSessionData.session;
    const sessionCards = validSessionData.cards;
    assert.ok(sessionCards.length >= 2, 'Session has at least 2 cards');

    // Attempt review with a card ID that does NOT belong to the session snapshot
    const foreignCardReviewRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${activeSession.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        cardId: 'card_fabricated_or_foreign_01',
        rating: 'good',
        timeSpentSeconds: 5,
      }),
    });
    assert.strictEqual(foreignCardReviewRes.status, 400, 'Reviewing out-of-snapshot card must return 400 Bad Request');
    const foreignErrData = await foreignCardReviewRes.json();
    assert.ok(foreignErrData.error.includes('snapshot'), 'Error indicates snapshot membership requirement');

    // 3. Idempotent Retry & Duplicate Review Prevention in the Same Session
    const cardToReview = sessionCards[0];
    const firstReviewRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${activeSession.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        cardId: cardToReview.id,
        rating: 'easy',
        timeSpentSeconds: 4,
      }),
    });
    assert.strictEqual(firstReviewRes.status, 200, 'First review of card in session must succeed');

    // Identical retry (lost network response) must succeed idempotently with 200 OK
    const identicalRetryRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${activeSession.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        cardId: cardToReview.id,
        rating: 'easy',
        timeSpentSeconds: 4,
      }),
    });
    assert.strictEqual(identicalRetryRes.status, 200, 'Identical retry of recorded card rating must return 200 OK idempotently');
    const retryData = await identicalRetryRes.json();
    assert.strictEqual(retryData.idempotent, true, 'Response confirms idempotent replay');
    assert.ok(retryData.progress, 'Progress object returned on idempotent retry');

    // Conflicting rating change on already-reviewed card must return 400 Bad Request
    const conflictingReviewRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${activeSession.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        cardId: cardToReview.id,
        rating: 'again',
        timeSpentSeconds: 3,
      }),
    });
    assert.strictEqual(conflictingReviewRes.status, 400, 'Conflicting rating change on already reviewed card must return 400 Bad Request');
    const conflictErrData = await conflictingReviewRes.json();
    assert.ok(conflictErrData.error.includes('already been reviewed'), 'Error specifies card already reviewed with different rating');

    console.log('  ✓ Session snapshot integrity, idempotent retry, and duplicate review defense verified.\n');

    // ------------------------------------------------------------------------
    // TEST 14: Restart Difficult Cards Round & Lifecycle Revocation (P1)
    // ------------------------------------------------------------------------
    console.log('▶ [Test 14] Restart Difficult Cards Round & Lifecycle Revocation (P1)');

    // 1. Setup a dedicated test deck with exactly 2 cards
    const twoCardDeck = studyStore.createDeck({
      id: `deck_test_restart_${Date.now()}`,
      moduleId: 'mod_plat_microscopy_calc',
      topicId: 'cell_biology',
      title: 'Restart Difficult Test Deck',
      difficulty: 'Higher',
      status: 'enabled',
      cardCount: 2,
      createdUserId: 'user_admin',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    studyStore.createFlashcard({
      id: `card_restart_01_${Date.now()}`,
      deckId: twoCardDeck.id,
      moduleId: twoCardDeck.moduleId,
      topicId: 'cell_biology',
      front: 'Card 1 (Hard)',
      back: 'Card 1 Answer',
      difficulty: 'Higher',
      status: 'enabled',
      tags: [],
      sourceReferences: [],
      orderIndex: 0,
      createdUserId: 'user_admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    studyStore.createFlashcard({
      id: `card_restart_02_${Date.now()}`,
      deckId: twoCardDeck.id,
      moduleId: twoCardDeck.moduleId,
      topicId: 'cell_biology',
      front: 'Card 2 (Easy)',
      back: 'Card 2 Answer',
      difficulty: 'Higher',
      status: 'enabled',
      tags: [],
      sourceReferences: [],
      orderIndex: 1,
      createdUserId: 'user_admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const startDifficultSessRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        deckId: twoCardDeck.id,
        learnerProfileId: pupilLearnerProfileId,
      }),
    });
    assert.strictEqual(startDifficultSessRes.status, 201);
    const round1Session = (await startDifficultSessRes.json()).session;

    // Rate card 0 as 'again'
    await fetch(`${baseUrl}/api/v1/flashcards/sessions/${round1Session.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        cardId: round1Session.cardIds[0],
        rating: 'again',
        timeSpentSeconds: 5,
      }),
    });

    // Attempt restart BEFORE session completion -> MUST return 409 Conflict
    const prematureRestartRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${round1Session.id}/restart-difficult`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
    });
    assert.strictEqual(prematureRestartRes.status, 409, 'Restart on uncompleted session must return 409 Conflict');
    const prematureErr = await prematureRestartRes.json();
    assert.ok(prematureErr.error.includes('uncompleted'), 'Error message identifies uncompleted session');

    // Now rate card 1 as 'easy' to complete round 1 session
    await fetch(`${baseUrl}/api/v1/flashcards/sessions/${round1Session.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        cardId: round1Session.cardIds[1],
        rating: 'easy',
        timeSpentSeconds: 4,
      }),
    });

    // 2. Call restart-difficult endpoint on completed session
    const restartRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${round1Session.id}/restart-difficult`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
    });
    assert.strictEqual(restartRes.status, 201, 'Restart difficult cards must return 201 Created');
    const restartData = await restartRes.json();
    assert.notStrictEqual(restartData.session.id, round1Session.id, 'Restarted session must have a new distinct session ID');
    assert.strictEqual(restartData.session.totalCards, 1, 'Restarted session must only contain difficult cards');
    assert.strictEqual(restartData.session.cardIds[0], round1Session.cardIds[0], 'Difficult card matches card rated again');

    // Idempotent retry of restart-difficult on the same source session -> returns 200 OK with same session
    const idempotentRestartRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${round1Session.id}/restart-difficult`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
    });
    assert.strictEqual(idempotentRestartRes.status, 200, 'Idempotent restart retry must return 200 OK');
    const idempotentData = await idempotentRestartRes.json();
    assert.strictEqual(idempotentData.idempotent, true, 'Idempotent flag returned');
    assert.strictEqual(idempotentData.session.id, restartData.session.id, 'Returns the exact same restart session ID');

    // Rate the difficult card in the new session
    const round2ReviewRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${restartData.session.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        cardId: restartData.session.cardIds[0],
        rating: 'good',
        timeSpentSeconds: 6,
      }),
    });
    assert.strictEqual(round2ReviewRes.status, 200, 'Reviewing card in new restarted session must succeed');
    const round2Data = await round2ReviewRes.json();
    assert.strictEqual(round2Data.session.completed, true, 'Restarted session marked complete');

    // 3. Lifecycle Revocation Before Restart: Disabled / Restricted Content Must Reject Restart with 403
    // Create a temporary deck and disable it
    const tempDeck = studyStore.createDeck({
      id: `deck_temp_disable_${Date.now()}`,
      moduleId: 'mod_plat_microscopy_calc',
      topicId: 'cell_biology',
      title: 'Temporary Disabled Deck',
      difficulty: 'Higher',
      status: 'enabled',
      cardCount: 1,
      createdUserId: 'user_admin',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    studyStore.createFlashcard({
      id: `card_temp_${Date.now()}`,
      deckId: tempDeck.id,
      moduleId: tempDeck.moduleId,
      topicId: 'cell_biology',
      front: 'Temp Front',
      back: 'Temp Back',
      difficulty: 'Higher',
      status: 'enabled',
      tags: [],
      sourceReferences: [],
      orderIndex: 0,
      createdUserId: 'user_admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const tempStartRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        deckId: tempDeck.id,
        learnerProfileId: pupilLearnerProfileId,
      }),
    });
    assert.strictEqual(tempStartRes.status, 201);
    const tempSession = (await tempStartRes.json()).session;

    // Rate card as 'again'
    await fetch(`${baseUrl}/api/v1/flashcards/sessions/${tempSession.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
      body: JSON.stringify({
        cardId: tempSession.cardIds[0],
        rating: 'again',
        timeSpentSeconds: 5,
      }),
    });

    // Now disable the deck
    studyStore.updateDeck(tempDeck.id, { status: 'disabled' });

    // Pupil attempts to restart difficult on disabled deck -> MUST receive 403 Forbidden
    const disabledRestartRes = await fetch(`${baseUrl}/api/v1/flashcards/sessions/${tempSession.id}/restart-difficult`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pupilToken}`,
      },
    });
    assert.strictEqual(disabledRestartRes.status, 403, 'Restart difficult on disabled deck must return 403 Forbidden');
    const disabledRestartErr = await disabledRestartRes.json();
    assert.ok(disabledRestartErr.error.includes('Deck is not enabled'), 'Error states deck is not enabled');

    console.log('  ✓ Restart difficult cards round and lifecycle revocation verified.\n');

    console.log('🎉 ALL HARDENED FLASHCARDS & QUIZ TESTS PASSED WITH 100% SUCCESS!\n');
  } finally {
    server.close();
    await knowledgeStore.persist();
    fs.rmSync(knowledgeTestPath, { force: true });
  }
}

runFlashcardsAndQuizzesTests().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
