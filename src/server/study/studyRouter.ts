import { Router, Request, Response } from 'express';
import { User } from '../../types/userManagement';
import {
  FlashcardDeck,
  Flashcard,
  FlashcardRating,
  FlashcardStudySession,
  Quiz,
  QuizQuestion,
  QuizAttempt,
  QuizMode,
  ContentReport,
  ContentReportReason,
  GenerateStudyMaterialsRequest,
} from '../../types/studyManagement';
import { requireAuth, optionalAuth } from '../auth/authRouter';
import {
  canManageStudyContent,
  canAccessStudySession,
  canAccessQuizAttempt,
  canViewContentReport,
  canModerateContentReport,
} from '../auth/authorization';
import { moduleStore } from '../modules/moduleStore';
import { studyStore } from './studyStore';
import { generateStudyMaterials } from './studyGenerator';

export const studyRouter = Router();

function generationJobForItem(itemId: string) {
  return Array.from(studyStore.generationJobs.values()).find((job) =>
    job.generatedDeck?.id === itemId || job.generatedQuiz?.id === itemId ||
    job.generatedFlashcards.some((item) => item.id === itemId) || job.generatedQuestions.some((item) => item.id === itemId));
}

function blocksUnmoderatedEnable(itemId: string, requestedStatus: unknown): boolean {
  if (requestedStatus !== 'enabled') return false;
  const job = generationJobForItem(itemId);
  return Boolean(job && job.moderationStatus !== 'approved');
}

// Sanitizer: strip private model answers, explanation keys, and guidance from unsubmitted pupil attempts
export function sanitizeAttemptForPupil(attempt: QuizAttempt, isManager = false): QuizAttempt {
  if (isManager || attempt.status === 'completed') {
    return attempt;
  }

  // Deep clone attempt
  const safeAttempt: QuizAttempt = JSON.parse(JSON.stringify(attempt));

  // Sanitize questionsSnapshot so no answers, hints, examiner tips, or source references leak
  if (safeAttempt.questionsSnapshot) {
    safeAttempt.questionsSnapshot = safeAttempt.questionsSnapshot.map((q) => {
      const {
        correctAnswer,
        explanation,
        expectedKeywords,
        calculationSpec,
        orderingSequence,
        matchingPairs,
        hint,
        examinerTip,
        sourceReferences,
        ...rest
      } = q;

      // Guidance secrecy:
      // - In Exam mode: hints, examinerTips, and sourceReferences are strictly withheld.
      // - In Practice mode incomplete attempts: examinerTips and sourceReferences are withheld (to prevent answer leakage via tips/excerpts); hint is allowed only if allowHints !== false.
      const safeHint =
        safeAttempt.mode === 'practice' && safeAttempt.quizSnapshot?.config?.allowHints !== false
          ? hint
          : undefined;

      return {
        ...rest,
        hint: safeHint,
        examinerTip: undefined, // withheld during active/incomplete attempts
        sourceReferences: undefined, // withheld during active/incomplete attempts
        options: q.options ? q.options.map((o) => ({ id: o.id, text: o.text })) : undefined,
        calculationSpec: calculationSpec
          ? {
              formulaName: calculationSpec.formulaName,
              requiredUnits: calculationSpec.requiredUnits,
            }
          : undefined,
        orderingSequence: orderingSequence
          ? [...orderingSequence].sort(() => 0.5 - Math.random())
          : undefined,
        matchingPairs: matchingPairs
          ? matchingPairs.map((p) => ({ id: p.id, left: p.left, right: '' }))
          : undefined,
      };
    });
  }

  // Never leak grading/score breakdown before completion
  safeAttempt.gradedAnswers = undefined;
  safeAttempt.score = undefined;
  safeAttempt.scorePercentage = undefined;
  safeAttempt.passed = undefined;

  return safeAttempt;
}

// ============================================================================
// FLASHCARDS: DECKS & CARDS ENDPOINTS
// ============================================================================

// List decks for a module
studyRouter.get('/modules/:moduleId/decks', optionalAuth, (req: Request, res: Response) => {
  const caller: User | undefined = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.moduleId);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  const includeDrafts = caller ? canManageStudyContent(caller, mod) : false;
  const decks = studyStore.findDecksForModule(mod.id, includeDrafts);
  return res.json({ decks });
});

// Create Deck for a module (Educator / Admin)
studyRouter.post('/modules/:moduleId/decks', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.moduleId);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  if (!canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot manage decks for this module' });
  }

  const { title, description, difficulty, status } = req.body || {};
  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    return res.status(400).json({ error: 'Deck title is required' });
  }

  const deck: FlashcardDeck = {
    id: `deck_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    moduleId: mod.id,
    title: title.trim(),
    description: description ? String(description).trim() : undefined,
    topicId: mod.topicId || 'cell_biology',
    subtopic: mod.subtopic,
    difficulty: difficulty || 'Mixed',
    status: status || 'draft',
    cardCount: 0,
    createdUserId: caller.id,
    ownerType: mod.ownerType,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  studyStore.createDeck(deck);
  return res.status(201).json({ deck });
});

// Get Deck details with cards
studyRouter.get('/decks/:deckId', optionalAuth, (req: Request, res: Response) => {
  const caller: User | undefined = (req as any).user;
  const deck = studyStore.findDeckById(req.params.deckId);
  if (!deck) return res.status(404).json({ error: 'Deck not found' });

  const mod = moduleStore.findModuleById(deck.moduleId);
  const isManager = caller && mod ? (canManageStudyContent(caller, mod) || caller.primaryRole === 'administrator') : false;

  // Non-managers can only access enabled decks (draft, disabled, archived are blocked)
  if (deck.status !== 'enabled' && !isManager) {
    return res.status(403).json({ error: 'Deck is not enabled' });
  }

  const cards = studyStore.findFlashcardsForDeck(deck.id, isManager);
  return res.json({ deck, cards });
});

// Get Deck progress and due counts for learner
studyRouter.get('/decks/:deckId/progress', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const { learnerProfileId } = req.query;
  const deck = studyStore.findDeckById(req.params.deckId);
  if (!deck) return res.status(404).json({ error: 'Deck not found' });

  const mod = moduleStore.findModuleById(deck.moduleId);
  const isManager = caller && mod ? (canManageStudyContent(caller, mod) || caller.primaryRole === 'administrator') : false;

  // Enforce deck, module & administrative restrictions for non-managers
  if (deck.status !== 'enabled' && !isManager) {
    return res.status(403).json({ error: 'Deck is not enabled' });
  }

  if (mod && mod.lifecycleStatus !== 'enabled' && !isManager) {
    return res.status(403).json({ error: 'Module is not enabled' });
  }

  if (mod && mod.administrativeRestriction && caller?.primaryRole !== 'administrator') {
    return res.status(403).json({ error: 'Module is administratively restricted' });
  }

  if (typeof learnerProfileId !== 'string' || !learnerProfileId) {
    return res.status(400).json({ error: 'learnerProfileId query parameter is required' });
  }

  if (!canAccessStudySession(caller, learnerProfileId)) {
    return res.status(403).json({ error: 'Forbidden: Cannot access this learner profile progress' });
  }

  const progress = studyStore.getDeckProgressForLearner(deck.id, learnerProfileId);
  return res.json({ progress });
});

// Update Deck (Educator / Admin)
studyRouter.patch('/decks/:deckId', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const deck = studyStore.findDeckById(req.params.deckId);
  if (!deck) return res.status(404).json({ error: 'Deck not found' });

  const mod = moduleStore.findModuleById(deck.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot modify this deck' });
  }
  if (blocksUnmoderatedEnable(deck.id, req.body?.status)) {
    return res.status(409).json({ error: 'AI-generated content requires explicit educator moderation before enablement' });
  }

  const updated = studyStore.updateDeck(deck.id, req.body || {});
  return res.json({ deck: updated });
});

// Delete Deck (Educator / Admin)
studyRouter.delete('/decks/:deckId', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const deck = studyStore.findDeckById(req.params.deckId);
  if (!deck) return res.status(404).json({ error: 'Deck not found' });

  const mod = moduleStore.findModuleById(deck.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot delete this deck' });
  }
  studyStore.deleteDeck(deck.id);
  return res.json({ success: true, message: 'Deck deleted successfully' });
});

// Create Flashcard in a Deck
studyRouter.post('/decks/:deckId/cards', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const deck = studyStore.findDeckById(req.params.deckId);
  if (!deck) return res.status(404).json({ error: 'Deck not found' });

  const mod = moduleStore.findModuleById(deck.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot add cards to this deck' });
  }
  const { front, back, hint, explanation, difficulty, tags, sourceReferences, status } = req.body || {};
  if (!front || !back || String(front).trim() === '' || String(back).trim() === '') {
    return res.status(400).json({ error: 'Front (question) and Back (answer) are required' });
  }

  const existingCards = studyStore.findFlashcardsForDeck(deck.id, true);
  const card: Flashcard = {
    id: `card_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    moduleId: deck.moduleId,
    deckId: deck.id,
    front: String(front).trim(),
    back: String(back).trim(),
    hint: hint ? String(hint).trim() : undefined,
    explanation: explanation ? String(explanation).trim() : undefined,
    topicId: deck.topicId,
    subtopic: deck.subtopic,
    difficulty: difficulty || 'Mixed',
    tags: Array.isArray(tags) ? tags : [],
    sourceReferences: Array.isArray(sourceReferences) ? sourceReferences : [],
    status: status || 'draft',
    orderIndex: existingCards.length,
    createdUserId: caller.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  studyStore.createFlashcard(card);
  return res.status(201).json({ card });
});

// Update Flashcard
studyRouter.patch('/cards/:cardId', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const card = studyStore.findFlashcardById(req.params.cardId);
  if (!card) return res.status(404).json({ error: 'Flashcard not found' });

  const mod = moduleStore.findModuleById(card.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot modify this card' });
  }
  if (blocksUnmoderatedEnable(card.id, req.body?.status)) {
    return res.status(409).json({ error: 'AI-generated content requires explicit educator moderation before enablement' });
  }

  const updated = studyStore.updateFlashcard(card.id, req.body || {});
  return res.json({ card: updated });
});

// Delete Flashcard
studyRouter.delete('/cards/:cardId', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const card = studyStore.findFlashcardById(req.params.cardId);
  if (!card) return res.status(404).json({ error: 'Flashcard not found' });

  const mod = moduleStore.findModuleById(card.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot delete this card' });
  }

  studyStore.deleteFlashcard(card.id);
  return res.json({ success: true, message: 'Flashcard deleted successfully' });
});

// Bulk update card status
studyRouter.post('/decks/:deckId/cards/bulk-status', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const deck = studyStore.findDeckById(req.params.deckId);
  if (!deck) return res.status(404).json({ error: 'Deck not found' });

  const mod = moduleStore.findModuleById(deck.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot bulk edit this deck' });
  }

  const { cardIds, status } = req.body || {};
  if (!Array.isArray(cardIds) || !status) {
    return res.status(400).json({ error: 'cardIds array and status are required' });
  }
  if (status === 'enabled' && cardIds.some((id: string) => blocksUnmoderatedEnable(id, status))) {
    return res.status(409).json({ error: 'AI-generated content requires explicit educator moderation before enablement' });
  }

  const updated: Flashcard[] = [];
  for (const id of cardIds) {
    const u = studyStore.updateFlashcard(id, { status });
    if (u) updated.push(u);
  }

  return res.json({ updatedCount: updated.length });
});

// Bulk Import Deck (JSON)
studyRouter.post('/modules/:moduleId/decks/import', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot import decks into this module' });
  }

  const { title, description, cards, difficulty } = req.body || {};
  if (!title || !Array.isArray(cards) || cards.length === 0) {
    return res.status(400).json({ error: 'Deck title and a non-empty array of cards are required' });
  }

  const deck: FlashcardDeck = {
    id: `deck_imp_${Date.now()}`,
    moduleId: mod.id,
    title: String(title).trim(),
    description: description ? String(description).trim() : undefined,
    topicId: mod.topicId || 'cell_biology',
    subtopic: mod.subtopic,
    difficulty: difficulty || 'Mixed',
    status: 'draft',
    cardCount: cards.length,
    createdUserId: caller.id,
    ownerType: mod.ownerType,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  studyStore.createDeck(deck);

  const createdCards: Flashcard[] = [];
  cards.forEach((c: any, index: number) => {
    if (c.front && c.back) {
      const card: Flashcard = {
        id: `card_imp_${Date.now()}_${index}`,
        moduleId: mod.id,
        deckId: deck.id,
        front: String(c.front).trim(),
        back: String(c.back).trim(),
        hint: c.hint ? String(c.hint).trim() : undefined,
        explanation: c.explanation ? String(c.explanation).trim() : undefined,
        topicId: deck.topicId,
        subtopic: deck.subtopic,
        difficulty: c.difficulty || 'Mixed',
        tags: Array.isArray(c.tags) ? c.tags : [],
        sourceReferences: Array.isArray(c.sourceReferences) ? c.sourceReferences : [],
        status: 'draft',
        orderIndex: index,
        createdUserId: caller.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      studyStore.createFlashcard(card);
      createdCards.push(card);
    }
  });

  return res.status(201).json({ deck, importedCardsCount: createdCards.length });
});

// ============================================================================
// FLASHCARDS: STUDY SESSIONS & SPACED REPETITION
// ============================================================================

// Start a Study Session
studyRouter.post('/flashcards/sessions/start', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const { deckId, learnerProfileId, shuffle } = req.body || {};

  if (!deckId || !learnerProfileId) {
    return res.status(400).json({ error: 'deckId and learnerProfileId are required' });
  }

  const deck = studyStore.findDeckById(deckId);
  if (!deck) return res.status(404).json({ error: 'Deck not found' });

  const mod = moduleStore.findModuleById(deck.moduleId);
  const isManager = caller && mod ? (canManageStudyContent(caller, mod) || caller.primaryRole === 'administrator') : false;

  // Enforce deck, module & administrative restrictions for non-managers
  if (deck.status !== 'enabled' && !isManager) {
    return res.status(403).json({ error: 'Deck is not enabled' });
  }

  if (mod && mod.lifecycleStatus !== 'enabled' && !isManager) {
    return res.status(403).json({ error: 'Module is not enabled' });
  }

  if (mod && mod.administrativeRestriction && caller?.primaryRole !== 'administrator') {
    return res.status(403).json({ error: 'Module is administratively restricted' });
  }

  // ABAC IDOR check
  if (!canAccessStudySession(caller, learnerProfileId)) {
    return res.status(403).json({ error: 'Forbidden: Cannot access this learner profile study session' });
  }

  const cards = studyStore.findFlashcardsForDeck(deck.id, isManager);
  let cardIds = cards.map((c) => c.id);

  if (shuffle) {
    cardIds = [...cardIds].sort(() => Math.random() - 0.5);
  }

  const session: FlashcardStudySession = {
    id: `fss_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    deckId: deck.id,
    moduleId: deck.moduleId,
    learnerProfileId,
    totalCards: cardIds.length,
    cardIds,
    currentIndex: 0,
    reviews: {},
    completed: cardIds.length === 0,
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  studyStore.createStudySession(session);
  return res.status(201).json({ session, cards });
});

// Record a Rating for a Card in a Session
studyRouter.post('/flashcards/sessions/:sessionId/review', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const session = studyStore.findStudySessionById(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Study session not found' });

  if (!canAccessStudySession(caller, session.learnerProfileId)) {
    return res.status(403).json({ error: 'Forbidden: IDOR protection on study session' });
  }

  const { cardId, rating, timeSpentSeconds } = req.body || {};
  if (!cardId || !['again', 'hard', 'good', 'easy'].includes(rating)) {
    return res.status(400).json({ error: 'Valid cardId and rating (again, hard, good, easy) are required' });
  }

  // [P1 CRITICAL SNAPSHOT INTEGRITY]: Card MUST belong to session snapshot
  if (!session.cardIds.includes(cardId)) {
    return res.status(400).json({ error: 'Card does not belong to this study session snapshot' });
  }

  // [P1 IDEMPOTENT RETRY & DUPLICATE REVIEW DEFENSE]
  if (session.reviews && session.reviews[cardId]) {
    const existingReview = session.reviews[cardId];
    if (existingReview && existingReview.rating === rating) {
      // Idempotent retry: The review was already recorded successfully in this session snapshot
      const progress = studyStore.getCardProgress(session.learnerProfileId, cardId);
      return res.status(200).json({
        session,
        progress,
        idempotent: true,
        message: 'Review was already recorded in this session',
      });
    }
    return res.status(400).json({
      error: 'Card has already been reviewed in this study session with a different rating',
    });
  }

  const card = studyStore.findFlashcardById(cardId);
  if (!card) return res.status(404).json({ error: 'Flashcard not found' });

  if (card.deckId !== session.deckId || card.moduleId !== session.moduleId) {
    return res.status(400).json({ error: 'Card does not match session deck or module' });
  }

  // Record SM-2 review progress
  const progress = studyStore.recordCardReview(
    session.learnerProfileId,
    card,
    rating as FlashcardRating,
    Number(timeSpentSeconds) || 5
  );

  // Update session
  session.reviews[card.id] = {
    cardId: card.id,
    rating: rating as FlashcardRating,
    reviewedAt: new Date().toISOString(),
    timeSpentSeconds: Number(timeSpentSeconds) || 5,
  };

  const reviewedCount = Object.keys(session.reviews).length;
  session.currentIndex = Math.min(session.totalCards, session.currentIndex + 1);
  if (reviewedCount >= session.totalCards) {
    session.completed = true;
    session.completedAt = new Date().toISOString();
  }
  session.updatedAt = new Date().toISOString();
  studyStore.updateStudySession(session.id, session);

  return res.json({ session, progress });
});

// Restart Difficult Cards (Cards rated 'again' or 'hard')
studyRouter.post('/flashcards/sessions/:sessionId/restart-difficult', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const session = studyStore.findStudySessionById(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Study session not found' });

  const deck = studyStore.findDeckById(session.deckId);
  if (!deck) return res.status(404).json({ error: 'Deck not found' });

  const mod = moduleStore.findModuleById(session.moduleId);
  const isManager = caller && mod ? (canManageStudyContent(caller, mod) || caller.primaryRole === 'administrator') : false;

  // Enforce deck, module & administrative restrictions for non-managers
  if (deck.status !== 'enabled' && !isManager) {
    return res.status(403).json({ error: 'Deck is not enabled' });
  }

  if (mod && mod.lifecycleStatus !== 'enabled' && !isManager) {
    return res.status(403).json({ error: 'Module is not enabled' });
  }

  if (mod && mod.administrativeRestriction && caller?.primaryRole !== 'administrator') {
    return res.status(403).json({ error: 'Module is administratively restricted' });
  }

  if (!canAccessStudySession(caller, session.learnerProfileId)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  // [P2 UNCOMPLETED SESSION RESTRICTION]: Require session.completed
  if (!session.completed) {
    return res.status(409).json({
      error: 'Conflict: Cannot restart difficult cards for an uncompleted study session',
    });
  }

  // [P2 IDEMPOTENT RESTART ROUNDS]: Return already created restart round on retries
  if (session.restartSessionId) {
    const existingRestartSession = studyStore.findStudySessionById(session.restartSessionId);
    if (existingRestartSession) {
      const cards = existingRestartSession.cardIds
        .map((id) => studyStore.findFlashcardById(id))
        .filter(Boolean);
      return res.status(200).json({
        session: existingRestartSession,
        cards,
        idempotent: true,
        message: 'Restart difficult session already established',
      });
    }
  }

  const difficultCardIds = Object.values(session.reviews)
    .filter((r) => r.rating === 'again' || r.rating === 'hard')
    .map((r) => r.cardId);

  const newSessionId = `fss_${session.id}_restart`;
  const newSession: FlashcardStudySession = {
    id: newSessionId,
    deckId: session.deckId,
    moduleId: session.moduleId,
    learnerProfileId: session.learnerProfileId,
    sourceSessionId: session.id,
    totalCards: difficultCardIds.length,
    cardIds: difficultCardIds,
    currentIndex: 0,
    reviews: {},
    completed: difficultCardIds.length === 0,
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  studyStore.createStudySession(newSession);
  session.restartSessionId = newSessionId;
  session.updatedAt = new Date().toISOString();
  studyStore.updateStudySession(session.id, session);

  const cards = difficultCardIds.map((id) => studyStore.findFlashcardById(id)).filter(Boolean);
  return res.status(201).json({ session: newSession, cards });
});

// ============================================================================
// QUIZZES & 8-QUESTION-TYPE ASSESSMENTS
// ============================================================================

// List Quizzes for a Module
studyRouter.get('/modules/:moduleId/quizzes', optionalAuth, (req: Request, res: Response) => {
  const caller: User | undefined = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.moduleId);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  const includeDrafts = caller ? canManageStudyContent(caller, mod) : false;
  const quizzes = studyStore.findQuizzesForModule(mod.id, includeDrafts);
  return res.json({ quizzes });
});

// Create Quiz (Educator / Admin)
studyRouter.post('/modules/:moduleId/quizzes', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot create quizzes for this module' });
  }

  const { title, description, config, status } = req.body || {};
  if (!title || typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: 'Quiz title is required' });
  }

  const quiz: Quiz = {
    id: `quiz_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    moduleId: mod.id,
    title: title.trim(),
    description: description ? String(description).trim() : undefined,
    config: {
      title: title.trim(),
      instructions: config?.instructions || 'Answer all questions carefully.',
      questionCount: 0,
      difficulty: config?.difficulty || 'Mixed',
      mode: config?.mode || 'practice',
      randomizeQuestionOrder: Boolean(config?.randomizeQuestionOrder),
      randomizeOptionOrder: Boolean(config?.randomizeOptionOrder),
      timeLimitMinutes: config?.timeLimitMinutes,
      allowHints: config?.allowHints !== false,
      feedbackMode: config?.feedbackMode || 'immediate',
      passingScorePercentage: config?.passingScorePercentage || 70,
      allowResume: config?.allowResume !== false,
    },
    status: status || 'draft',
    questionCount: 0,
    totalMarks: 0,
    createdUserId: caller.id,
    ownerType: mod.ownerType,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  studyStore.createQuiz(quiz);
  return res.status(201).json({ quiz });
});

// Get Quiz details and questions (Sanitizes exam mode questions for pupils!)
studyRouter.get('/quizzes/:quizId', optionalAuth, (req: Request, res: Response) => {
  const caller: User | undefined = (req as any).user;
  const quiz = studyStore.findQuizById(req.params.quizId);
  if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

  const mod = moduleStore.findModuleById(quiz.moduleId);
  const isManager = caller && mod ? (canManageStudyContent(caller, mod) || caller.primaryRole === 'administrator') : false;

  // Non-managers can only access enabled quizzes (draft, disabled, archived are blocked)
  if (quiz.status !== 'enabled' && !isManager) {
    return res.status(403).json({ error: 'Quiz is not enabled' });
  }

  const questions = studyStore.findQuestionsForQuiz(quiz.id, isManager);

  // Secrecy for all non-managers: Strip correct answer, explanation, hint, examinerTip, sourceReferences & mark scheme from pupil/unauthenticated responses
  const sanitizedQuestions = questions.map((q) => {
    if (isManager) {
      return q;
    }
    // Pre-attempt pupil payload: completely sanitize correct answers, options, explanations, hints, tips, and sources
    const {
      correctAnswer,
      expectedKeywords,
      calculationSpec,
      orderingSequence,
      matchingPairs,
      hint,
      examinerTip,
      sourceReferences,
      ...safe
    } = q;
    return {
      ...safe,
      hint: undefined,
      examinerTip: undefined,
      sourceReferences: undefined,
      options: q.options?.map((o) => ({ id: o.id, text: o.text })), // remove isCorrect
      explanation: undefined, // remove explanation
      calculationSpec: calculationSpec
        ? { formulaName: calculationSpec.formulaName, requiredUnits: calculationSpec.requiredUnits }
        : undefined,
      orderingSequence: orderingSequence ? [...orderingSequence].sort(() => Math.random() - 0.5) : undefined,
      matchingPairs: matchingPairs
        ? matchingPairs.map((p) => ({ id: p.id, left: p.left, right: '' }))
        : undefined,
      matchingOptionsRight: matchingPairs ? matchingPairs.map((p) => p.right).sort(() => Math.random() - 0.5) : undefined,
    };
  });

  return res.json({ quiz, questions: sanitizedQuestions });
});

// Create Question in a Quiz
studyRouter.post('/quizzes/:quizId/questions', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const quiz = studyStore.findQuizById(req.params.quizId);
  if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

  const mod = moduleStore.findModuleById(quiz.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot modify this quiz' });
  }

  const { type, prompt, options, correctAnswer, calculationSpec, orderingSequence, matchingPairs, explanation, hint, marks, difficulty, expectedKeywords, examinerTip, sourceReferences, status } = req.body || {};

  if (!type || !prompt) {
    return res.status(400).json({ error: 'type and prompt are required' });
  }

  const existing = studyStore.findQuestionsForQuiz(quiz.id, true);
  const question: QuizQuestion = {
    id: `q_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    quizId: quiz.id,
    moduleId: quiz.moduleId,
    type,
    prompt: String(prompt).trim(),
    options: Array.isArray(options) ? options : undefined,
    correctAnswer,
    calculationSpec,
    orderingSequence: Array.isArray(orderingSequence) ? orderingSequence : undefined,
    matchingPairs: Array.isArray(matchingPairs) ? matchingPairs : undefined,
    explanation: explanation ? String(explanation).trim() : undefined,
    hint: hint ? String(hint).trim() : undefined,
    marks: Number(marks) || 1,
    difficulty: difficulty || 'Mixed',
    topicId: quiz.moduleId,
    expectedKeywords: Array.isArray(expectedKeywords) ? expectedKeywords : undefined,
    examinerTip: examinerTip ? String(examinerTip).trim() : undefined,
    sourceReferences: Array.isArray(sourceReferences) ? sourceReferences : [],
    status: status || 'draft',
    orderIndex: existing.length,
    createdUserId: caller.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  studyStore.createQuestion(question);
  return res.status(201).json({ question });
});

// Update Question
studyRouter.patch('/questions/:questionId', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const question = studyStore.findQuestionById(req.params.questionId);
  if (!question) return res.status(404).json({ error: 'Question not found' });

  const mod = moduleStore.findModuleById(question.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot modify this question' });
  }
  if (blocksUnmoderatedEnable(question.id, req.body?.status)) {
    return res.status(409).json({ error: 'AI-generated content requires explicit educator moderation before enablement' });
  }

  const updated = studyStore.updateQuestion(question.id, req.body || {});
  return res.json({ question: updated });
});

// Delete Question
studyRouter.delete('/questions/:questionId', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const question = studyStore.findQuestionById(req.params.questionId);
  if (!question) return res.status(404).json({ error: 'Question not found' });

  const mod = moduleStore.findModuleById(question.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot delete this question' });
  }

  studyStore.deleteQuestion(question.id);
  return res.json({ success: true, message: 'Question deleted successfully' });
});

// ============================================================================
// QUIZ ATTEMPTS & GRADING LIFECYCLE
// ============================================================================

// Start / Resume Quiz Attempt
studyRouter.post('/quizzes/:quizId/attempts/start', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const { learnerProfileId, mode } = req.body || {};

  if (!learnerProfileId) {
    return res.status(400).json({ error: 'learnerProfileId is required' });
  }

  const quiz = studyStore.findQuizById(req.params.quizId);
  if (!quiz || quiz.status !== 'enabled') {
    return res.status(404).json({ error: 'Active quiz not found' });
  }

  if (!canAccessQuizAttempt(caller, learnerProfileId)) {
    return res.status(403).json({ error: 'Forbidden: IDOR protection on quiz attempt' });
  }

  const isManager = caller.primaryRole === 'administrator' || caller.primaryRole === 'educator';
  // Pupils cannot change or downgrade the published quiz mode; only educators/admins can pass a preview mode override
  const effectiveMode: QuizMode = (isManager && (mode === 'practice' || mode === 'exam'))
    ? mode
    : (quiz.config.mode || 'practice');

  // Calculate authoritative server expiry timestamp for timed exam attempts (+15s grace for network latency)
  let expiresAt: string | undefined = undefined;
  if (quiz.config.timeLimitMinutes && effectiveMode === 'exam') {
    expiresAt = new Date(Date.now() + quiz.config.timeLimitMinutes * 60 * 1000 + 15000).toISOString();
  }

  const attempt: QuizAttempt = {
    id: `qa_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    quizId: quiz.id,
    moduleId: quiz.moduleId,
    learnerProfileId,
    mode: effectiveMode,
    answers: {},
    startedAt: new Date().toISOString(),
    expiresAt,
    updatedAt: new Date().toISOString(),
    timeSpentSeconds: 0,
    status: 'in_progress',
  };

  studyStore.createQuizAttempt(attempt);
  return res.status(201).json({ attempt: sanitizeAttemptForPupil(attempt, isManager) });
});

// Record Question Answer in an Attempt
studyRouter.post('/quizzes/attempts/:attemptId/answer', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const attempt = studyStore.findAttemptById(req.params.attemptId);
  if (!attempt) return res.status(404).json({ error: 'Quiz attempt not found' });

  if (!canAccessQuizAttempt(caller, attempt.learnerProfileId)) {
    return res.status(403).json({ error: 'Forbidden: Cannot access this attempt' });
  }

  if (attempt.status === 'completed') {
    return res.status(400).json({ error: 'Cannot update answers on an already completed attempt' });
  }

  // Authoritative server-side timer enforcement
  if (attempt.expiresAt && new Date() > new Date(attempt.expiresAt)) {
    studyStore.submitQuizAttempt(attempt.id);
    return res.status(403).json({
      error: 'Assessment time limit expired. Late answers cannot be recorded.',
      expired: true,
    });
  }

  const { questionId, answer, timeSpentSeconds } = req.body || {};
  if (!questionId) {
    return res.status(400).json({ error: 'questionId is required' });
  }

  // Question must belong to the immutable questions snapshot for this attempt
  const snapshotQuestion = attempt.questionsSnapshot?.find((q) => q.id === questionId);
  if (!snapshotQuestion) {
    return res.status(400).json({ error: 'Question is not part of this quiz attempt' });
  }

  attempt.answers[questionId] = {
    questionId,
    answer,
    timeSpentSeconds: Number(timeSpentSeconds) || 0,
  };
  attempt.updatedAt = new Date().toISOString();

  // If in practice mode, return instant grading feedback exclusively from the snapshot question
  let instantFeedback: any = undefined;
  if (attempt.mode === 'practice') {
    instantFeedback = studyStore.gradeQuizAnswer(snapshotQuestion, answer);
  }

  const isManager = caller.primaryRole === 'administrator' || caller.primaryRole === 'educator';
  return res.json({ attempt: sanitizeAttemptForPupil(attempt, isManager), instantFeedback });
});

// Submit Quiz Attempt (Idempotent final grading breakdown)
studyRouter.post('/quizzes/attempts/:attemptId/submit', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const attempt = studyStore.findAttemptById(req.params.attemptId);
  if (!attempt) return res.status(404).json({ error: 'Quiz attempt not found' });

  if (!canAccessQuizAttempt(caller, attempt.learnerProfileId)) {
    return res.status(403).json({ error: 'Forbidden: IDOR protection' });
  }

  const completed = studyStore.submitQuizAttempt(attempt.id);
  return res.json({ attempt: completed });
});

// Get Attempt Result (Requires authorized profile owner or educator)
studyRouter.get('/quizzes/attempts/:attemptId', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const attempt = studyStore.findAttemptById(req.params.attemptId);
  if (!attempt) return res.status(404).json({ error: 'Quiz attempt not found' });

  if (!canAccessQuizAttempt(caller, attempt.learnerProfileId)) {
    return res.status(403).json({ error: 'Forbidden: IDOR protection' });
  }

  const isManager = caller.primaryRole === 'administrator' || caller.primaryRole === 'educator';
  return res.json({ attempt: sanitizeAttemptForPupil(attempt, isManager) });
});

// ============================================================================
// AUTOMATED AI GENERATION ENDPOINT
// ============================================================================

studyRouter.post('/study-materials/generate', requireAuth(['educator', 'administrator']), async (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const { moduleId, generateType, itemCount, difficulty, questionTypes, includeCalculations, includeMisconceptions } = req.body || {};

  const mod = moduleStore.findModuleById(moduleId);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  if (!canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot generate materials for this module' });
  }

  try {
    const job = await generateStudyMaterials(
      {
        moduleId: mod.id,
        generateType: generateType || 'both',
        itemCount: Number(itemCount) || 5,
        difficulty: difficulty || 'Mixed',
        questionTypes,
        includeCalculations: Boolean(includeCalculations),
        includeMisconceptions: Boolean(includeMisconceptions),
      },
      caller.id
    );

    return res.status(201).json({ job });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Generation failed' });
  }
});

studyRouter.get('/study-materials/generation-jobs/:jobId', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const job = studyStore.generationJobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Generation job not found' });
  const mod = moduleStore.findModuleById(job.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) return res.status(403).json({ error: 'Forbidden' });
  return res.json({ job });
});

studyRouter.post('/study-materials/generation-jobs/:jobId/moderate', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const job = studyStore.generationJobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Generation job not found' });
  const mod = moduleStore.findModuleById(job.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) return res.status(403).json({ error: 'Forbidden' });
  const decision = req.body?.decision;
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 2000) : undefined;
  if (!['approved', 'changes_requested', 'rejected'].includes(decision)) {
    return res.status(400).json({ error: 'decision must be approved, changes_requested, or rejected' });
  }
  const allItems = [...job.generatedFlashcards, ...job.generatedQuestions];
  const groundingValid = job.grounding?.validated && allItems.length > 0 && allItems.every((item) =>
    item.sourceReferences?.some((reference) => reference.type === 'trusted_knowledge' && reference.citationId));
  if (decision === 'approved' && !groundingValid) {
    return res.status(409).json({ error: 'Grounding validation failed; this generation job cannot be approved' });
  }

  job.moderationStatus = decision;
  job.moderationNotes = notes;
  job.moderatedByUserId = caller.id;
  job.moderatedAt = new Date().toISOString();
  if (decision === 'approved') {
    if (job.generatedDeck) job.generatedDeck = studyStore.updateDeck(job.generatedDeck.id, { status: 'enabled' }) || job.generatedDeck;
    job.generatedFlashcards = job.generatedFlashcards.map((item) => studyStore.updateFlashcard(item.id, { status: 'enabled' }) || item);
    if (job.generatedQuiz) job.generatedQuiz = studyStore.updateQuiz(job.generatedQuiz.id, { status: 'enabled' }) || job.generatedQuiz;
    job.generatedQuestions = job.generatedQuestions.map((item) => studyStore.updateQuestion(item.id, { status: 'enabled' }) || item);
  } else if (decision === 'rejected') {
    if (job.generatedDeck) job.generatedDeck = studyStore.updateDeck(job.generatedDeck.id, { status: 'archived' }) || job.generatedDeck;
    job.generatedFlashcards = job.generatedFlashcards.map((item) => studyStore.updateFlashcard(item.id, { status: 'archived' }) || item);
    if (job.generatedQuiz) job.generatedQuiz = studyStore.updateQuiz(job.generatedQuiz.id, { status: 'archived' }) || job.generatedQuiz;
    job.generatedQuestions = job.generatedQuestions.map((item) => studyStore.updateQuestion(item.id, { status: 'archived' }) || item);
  }
  studyStore.generationJobs.set(job.id, job);
  studyStore.triggerPersist();
  return res.json({ job });
});

// ============================================================================
// CONTENT REPORTING & MODERATION QUEUE
// ============================================================================

// Pupil Submits Report (Strict server-side item resolution, relationship derivation and access control)
studyRouter.post('/study-materials/reports', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const { itemType, itemId, moduleId, deckId, quizId, reason, details } = req.body || {};

  if (!itemType || !itemId || !reason) {
    return res.status(400).json({ error: 'itemType, itemId, and reason are required' });
  }

  const validReasons: ContentReportReason[] = [
    'incorrect_answer',
    'unclear_wording',
    'outside_curriculum',
    'broken_formatting',
    'inappropriate_content',
    'other',
  ];
  if (!validReasons.includes(reason)) {
    return res.status(400).json({ error: 'Invalid report reason' });
  }

  let resolvedModuleId = '';
  let resolvedDeckId: string | undefined = undefined;
  let resolvedQuizId: string | undefined = undefined;

  if (itemType === 'flashcard') {
    const card = studyStore.findFlashcardById(itemId);
    if (!card) {
      return res.status(404).json({ error: 'Referenced flashcard does not exist' });
    }
    resolvedModuleId = card.moduleId;
    resolvedDeckId = card.deckId;

    // Check relationship consistency if client supplied IDs
    if (moduleId && moduleId !== resolvedModuleId) {
      return res.status(400).json({ error: 'Inconsistent moduleId provided for flashcard' });
    }
    if (deckId && deckId !== resolvedDeckId) {
      return res.status(400).json({ error: 'Inconsistent deckId provided for flashcard' });
    }

    const mod = moduleStore.findModuleById(resolvedModuleId);
    const deck = studyStore.findDeckById(resolvedDeckId);
    if (!mod || !deck) {
      return res.status(404).json({ error: 'Associated module or deck not found' });
    }

    const isManager = canManageStudyContent(caller, mod) || caller.primaryRole === 'administrator';
    // Non-managers can only report enabled content
    if (!isManager && (mod.lifecycleStatus !== 'enabled' || deck.status !== 'enabled' || card.status !== 'enabled')) {
      return res.status(403).json({ error: 'Cannot report unenabled or inaccessible content' });
    }
  } else if (itemType === 'quiz_question') {
    const question = studyStore.findQuestionById(itemId);
    if (!question) {
      return res.status(404).json({ error: 'Referenced quiz question does not exist' });
    }
    resolvedModuleId = question.moduleId;
    resolvedQuizId = question.quizId;

    // Check relationship consistency if client supplied IDs
    if (moduleId && moduleId !== resolvedModuleId) {
      return res.status(400).json({ error: 'Inconsistent moduleId provided for quiz question' });
    }
    if (quizId && quizId !== resolvedQuizId) {
      return res.status(400).json({ error: 'Inconsistent quizId provided for quiz question' });
    }

    const mod = moduleStore.findModuleById(resolvedModuleId);
    const quiz = studyStore.findQuizById(resolvedQuizId);
    if (!mod || !quiz) {
      return res.status(404).json({ error: 'Associated module or quiz not found' });
    }

    const isManager = canManageStudyContent(caller, mod) || caller.primaryRole === 'administrator';
    // Non-managers can only report enabled content
    if (!isManager && (mod.lifecycleStatus !== 'enabled' || quiz.status !== 'enabled' || question.status !== 'enabled')) {
      return res.status(403).json({ error: 'Cannot report unenabled or inaccessible content' });
    }
  } else {
    return res.status(400).json({ error: 'Invalid itemType. Must be flashcard or quiz_question' });
  }

  const report: ContentReport = {
    id: `rep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    itemType,
    itemId,
    moduleId: resolvedModuleId,
    deckId: resolvedDeckId,
    quizId: resolvedQuizId,
    reportedByProfileId: caller.id,
    reportedByRole: caller.primaryRole || 'pupil',
    reason,
    details: details ? String(details).trim().slice(0, 1000) : '',
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  studyStore.createReport(report);
  return res.status(201).json({ success: true, reportId: report.id });
});

// Educator / Admin Lists Scoped Moderation Queue
studyRouter.get('/study-materials/reports', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const status = req.query.status ? String(req.query.status) : undefined;
  const allReports = studyStore.listReports(status);

  // Administrators receive all platform reports; educators receive only reports on their modules or assigned learners
  const scopedReports = caller.primaryRole === 'administrator'
    ? allReports
    : allReports.filter((r) => canViewContentReport(caller, r));

  return res.json({ reports: scopedReports });
});

// Resolve / Dismiss Report (Scoped to module owner educator or administrator)
studyRouter.patch('/study-materials/reports/:reportId', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const existing = studyStore.reports.get(req.params.reportId);
  if (!existing) return res.status(404).json({ error: 'Report not found' });

  if (!canModerateContentReport(caller, existing)) {
    return res.status(403).json({ error: 'Forbidden: You cannot moderate this report outside your scope' });
  }

  const { status, resolutionNotes } = req.body || {};
  if (!status || !['pending', 'reviewed', 'resolved', 'dismissed'].includes(status)) {
    return res.status(400).json({ error: 'Valid status is required' });
  }

  const updated = studyStore.updateReport(existing.id, {
    status,
    resolutionNotes: resolutionNotes ? String(resolutionNotes).trim() : undefined,
    reviewedByUserId: caller.id,
    updatedAt: new Date().toISOString(),
  });

  return res.json({ report: updated });
});

// ============================================================================
// SCOPED ANALYTICS & DASHBOARD METRICS
// ============================================================================

// Pupil Summary
studyRouter.get('/study-materials/analytics/pupil/:learnerProfileId', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const pid = req.params.learnerProfileId;

  if (!canAccessStudySession(caller, pid)) {
    return res.status(403).json({ error: 'Forbidden: IDOR protection on pupil analytics' });
  }

  const summary = studyStore.calculatePupilSummary(pid);
  return res.json({ summary });
});

// Educator Module Metrics
studyRouter.get('/study-materials/analytics/educator/:moduleId', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.moduleId);
  if (!mod || !canManageStudyContent(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot view analytics for this module' });
  }

  const metrics = studyStore.calculateEducatorMetrics(mod.id);
  return res.json({ metrics });
});

// Admin Platform Metrics
studyRouter.get('/study-materials/analytics/admin', requireAuth(['administrator']), (req: Request, res: Response) => {
  const metrics = studyStore.calculateAdminMetrics();
  return res.json({ metrics });
});
