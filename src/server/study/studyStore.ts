import {
  Flashcard,
  FlashcardDeck,
  FlashcardRating,
  FlashcardStudyProgress,
  FlashcardStudySession,
  FlashcardReview,
  Quiz,
  QuizQuestion,
  QuizAttempt,
  QuizAnswerSubmission,
  GradedAnswer,
  GeneratedContentJob,
  ContentReport,
  PupilStudySummary,
  EducatorStudyMetrics,
  AdminStudyMetrics,
} from '../../types/studyManagement';
import { generateSecureToken } from '../auth/cryptoUtils';
import fs from 'node:fs';
import path from 'node:path';

export class StudyStore {
  public decks = new Map<string, FlashcardDeck>();
  public flashcards = new Map<string, Flashcard>();
  public studySessions = new Map<string, FlashcardStudySession>();
  public studyProgress = new Map<string, FlashcardStudyProgress>(); // key: `${learnerProfileId}_${cardId}`
  public quizzes = new Map<string, Quiz>();
  public quizQuestions = new Map<string, QuizQuestion>();
  public quizAttempts = new Map<string, QuizAttempt>();
  public generationJobs = new Map<string, GeneratedContentJob>();
  public reports = new Map<string, ContentReport>();

  private initialized = false;
  private storageFilePath = path.resolve(process.cwd(), '.study_store_data.json');
  private isPersisting = false;
  private pendingPersistResolvers: (() => void)[] = [];

  public async persistSnapshot(): Promise<void> {
    return new Promise((resolve) => {
      this.pendingPersistResolvers.push(resolve);
      this.schedulePersist();
    });
  }

  private schedulePersist(): void {
    if (this.isPersisting) return;
    this.isPersisting = true;

    setImmediate(async () => {
      while (this.pendingPersistResolvers.length > 0) {
        const currentResolvers = [...this.pendingPersistResolvers];
        this.pendingPersistResolvers = [];

        try {
          const payload = {
            decks: Array.from(this.decks.entries()),
            flashcards: Array.from(this.flashcards.entries()),
            studySessions: Array.from(this.studySessions.entries()),
            studyProgress: Array.from(this.studyProgress.entries()),
            quizzes: Array.from(this.quizzes.entries()),
            quizQuestions: Array.from(this.quizQuestions.entries()),
            quizAttempts: Array.from(this.quizAttempts.entries()),
            generationJobs: Array.from(this.generationJobs.entries()),
            reports: Array.from(this.reports.entries()),
          };
          const tempPath = `${this.storageFilePath}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
          const content = JSON.stringify(payload, null, 2);
          await fs.promises.writeFile(tempPath, content, 'utf-8');
          await fs.promises.rename(tempPath, this.storageFilePath);
        } catch (err) {
          console.warn('Could not persist study store snapshot:', err);
        }

        currentResolvers.forEach((r) => r());
      }

      this.isPersisting = false;
    });
  }

  public async loadSnapshot(): Promise<boolean> {
    try {
      if (fs.existsSync(this.storageFilePath)) {
        const raw = await fs.promises.readFile(this.storageFilePath, 'utf-8');
        const data = JSON.parse(raw);
        if (data.decks) this.decks = new Map(data.decks);
        if (data.flashcards) this.flashcards = new Map(data.flashcards);
        if (data.studySessions) this.studySessions = new Map(data.studySessions);
        if (data.studyProgress) this.studyProgress = new Map(data.studyProgress);
        if (data.quizzes) this.quizzes = new Map(data.quizzes);
        if (data.quizQuestions) this.quizQuestions = new Map(data.quizQuestions);
        if (data.quizAttempts) this.quizAttempts = new Map(data.quizAttempts);
        if (data.generationJobs) this.generationJobs = new Map(data.generationJobs);
        if (data.reports) this.reports = new Map(data.reports);
        this.initialized = true;
        return true;
      }
    } catch (err) {
      console.warn('Could not load study store snapshot:', err);
    }
    return false;
  }

  public triggerPersist(): void {
    void this.persistSnapshot();
  }

  // --------------------------------------------------------------------------
  // SPACED REPETITION ENGINE (SM-2 / Leitner Hybrid)
  // --------------------------------------------------------------------------

  public calculateNextReview(
    rating: FlashcardRating,
    current?: FlashcardStudyProgress
  ): {
    box: number;
    easeFactor: number;
    intervalDays: number;
    streak: number;
    nextReviewDue: string;
  } {
    const maximumIntervalDays = 3650;
    let box = Number.isFinite(current?.box) ? Math.min(5, Math.max(1, current!.box)) : 1;
    let easeFactor = Number.isFinite(current?.easeFactor)
      ? Math.min(3, Math.max(1.3, current!.easeFactor))
      : 2.5;
    let intervalDays = Number.isFinite(current?.intervalDays)
      ? Math.min(maximumIntervalDays, Math.max(0, current!.intervalDays))
      : 0;
    let streak = Number.isFinite(current?.streak) ? Math.max(0, current!.streak) : 0;

    switch (rating) {
      case 'again':
        box = 1;
        streak = 0;
        intervalDays = 1;
        easeFactor = Math.max(1.3, easeFactor - 0.2);
        break;

      case 'hard':
        box = Math.max(1, box);
        streak += 1;
        intervalDays = intervalDays === 0 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
        easeFactor = Math.max(1.3, easeFactor - 0.15);
        break;

      case 'good':
        box = Math.min(5, box + 1);
        streak += 1;
        if (intervalDays === 0) {
          intervalDays = 1;
        } else if (intervalDays === 1) {
          intervalDays = 3;
        } else {
          intervalDays = Math.round(intervalDays * easeFactor);
        }
        break;

      case 'easy':
        box = Math.min(5, box + 1);
        streak += 1;
        if (intervalDays === 0) {
          intervalDays = 2;
        } else if (intervalDays === 1) {
          intervalDays = 5;
        } else {
          intervalDays = Math.round(intervalDays * easeFactor * 1.35);
        }
        easeFactor = Math.min(3.0, easeFactor + 0.15);
        break;
    }

    intervalDays = Math.min(maximumIntervalDays, Math.max(1, Math.round(intervalDays)));

    const now = new Date();
    const nextDue = new Date(now.getTime() + intervalDays * 86400000);

    return {
      box,
      easeFactor,
      intervalDays,
      streak,
      nextReviewDue: nextDue.toISOString(),
    };
  }

  public recordCardReview(
    learnerProfileId: string,
    card: Flashcard,
    rating: FlashcardRating,
    timeSpentSeconds: number
  ): FlashcardStudyProgress {
    const key = `${learnerProfileId}_${card.id}`;
    const existing = this.studyProgress.get(key);
    const schedule = this.calculateNextReview(rating, existing);

    const progress: FlashcardStudyProgress = {
      cardId: card.id,
      learnerProfileId,
      box: schedule.box,
      easeFactor: schedule.easeFactor,
      intervalDays: schedule.intervalDays,
      streak: schedule.streak,
      totalReviews: (existing?.totalReviews ?? 0) + 1,
      consecutiveCorrect: rating === 'again' ? 0 : (existing?.consecutiveCorrect ?? 0) + 1,
      lastReviewed: new Date().toISOString(),
      nextReviewDue: schedule.nextReviewDue,
      history: [
        ...(existing?.history ?? []),
        {
          reviewedAt: new Date().toISOString(),
          rating,
          timeSpentSeconds,
        },
      ],
    };

    this.studyProgress.set(key, progress);
    this.triggerPersist();
    return progress;
  }

  public getCardProgress(learnerProfileId: string, cardId: string): FlashcardStudyProgress | undefined {
    return this.studyProgress.get(`${learnerProfileId}_${cardId}`);
  }

  // --------------------------------------------------------------------------
  // 8 QUESTION TYPES GRADING ENGINE
  // --------------------------------------------------------------------------

  public gradeQuizAnswer(question: QuizQuestion, submittedAnswer: any): GradedAnswer {
    const maxScore = question.marks || 1;
    let score = 0;
    let isCorrect = false;
    let feedback = '';

    if (submittedAnswer === undefined || submittedAnswer === null || submittedAnswer === '') {
      return {
        questionId: question.id,
        questionType: question.type,
        submittedAnswer,
        correctAnswer: this.extractCorrectAnswer(question),
        isCorrect: false,
        score: 0,
        maxScore,
        feedback: 'Unanswered',
        explanation: question.explanation,
        examinerTip: question.examinerTip,
      };
    }

    switch (question.type) {
      case 'multiple_choice': {
        const correctOpt = question.options?.find((o) => o.isCorrect);
        const subStr = String(submittedAnswer).trim().toLowerCase();
        if (correctOpt) {
          isCorrect =
            subStr === correctOpt.id.toLowerCase() ||
            subStr === correctOpt.text.trim().toLowerCase();
        }
        score = isCorrect ? maxScore : 0;
        break;
      }

      case 'multiple_select': {
        const correctOptIds = new Set(
          question.options?.filter((o) => o.isCorrect).map((o) => o.id)
        );
        const subArray: string[] = Array.isArray(submittedAnswer)
          ? submittedAnswer.map(String)
          : [String(submittedAnswer)];

        const subSet = new Set(subArray);
        if (correctOptIds.size > 0 && subSet.size === correctOptIds.size) {
          let allMatch = true;
          for (const id of correctOptIds) {
            if (!subSet.has(id)) {
              allMatch = false;
              break;
            }
          }
          isCorrect = allMatch;
        }
        score = isCorrect ? maxScore : 0;
        break;
      }

      case 'true_false': {
        const correctOpt = question.options?.find((o) => o.isCorrect);
        const expected = correctOpt ? correctOpt.text.toLowerCase() : 'true';
        const subStr = String(submittedAnswer).trim().toLowerCase();
        isCorrect = subStr === expected || (expected === 'true' && subStr === 't');
        score = isCorrect ? maxScore : 0;
        break;
      }

      case 'fill_in_the_blank': {
        const accepted = Array.isArray(question.correctAnswer)
          ? question.correctAnswer.map((a) => a.trim().toLowerCase())
          : [String(question.correctAnswer || '').trim().toLowerCase()];

        const subStr = String(submittedAnswer).trim().toLowerCase();
        isCorrect = accepted.includes(subStr);
        score = isCorrect ? maxScore : 0;
        break;
      }

      case 'short_answer': {
        const keywords = question.expectedKeywords || [];
        const subText = String(submittedAnswer).toLowerCase();
        if (keywords.length === 0) {
          isCorrect = subText.length >= 10;
          score = isCorrect ? maxScore : 0;
        } else {
          let matched = 0;
          for (const kw of keywords) {
            if (subText.includes(kw.toLowerCase())) {
              matched++;
            }
          }
          const ratio = matched / keywords.length;
          score = Math.round(ratio * maxScore);
          isCorrect = ratio >= 0.75;
          feedback = `Matched ${matched} of ${keywords.length} key GCSE examiner terms.`;
        }
        break;
      }

      case 'calculation': {
        const spec = question.calculationSpec;
        const subNum = parseFloat(String(submittedAnswer).replace(/[^0-9.-]/g, ''));
        if (!isNaN(subNum) && spec && spec.expectedValue !== undefined) {
          const tol = spec.tolerancePercent ? (spec.tolerancePercent / 100) * spec.expectedValue : 0.02 * spec.expectedValue;
          const minVal = spec.expectedValue - tol;
          const maxVal = spec.expectedValue + tol;
          isCorrect = subNum >= minVal && subNum <= maxVal;
          score = isCorrect ? maxScore : 0;
          feedback = isCorrect
            ? `Accurate calculation (${spec.formulaName || 'Formula'})`
            : `Expected ${spec.expectedValue} ${spec.requiredUnits || ''} (tolerance ±${spec.tolerancePercent || 2}%)`;
        } else {
          const expectedStr = String(question.correctAnswer || '').trim().toLowerCase();
          const subStr = String(submittedAnswer).trim().toLowerCase();
          isCorrect = subStr === expectedStr;
          score = isCorrect ? maxScore : 0;
        }
        break;
      }

      case 'ordering': {
        const seq = question.orderingSequence || [];
        const subSeq: string[] = Array.isArray(submittedAnswer) ? submittedAnswer : [];
        if (seq.length > 0 && subSeq.length === seq.length) {
          isCorrect = seq.every((item, idx) => item.trim() === String(subSeq[idx]).trim());
        }
        score = isCorrect ? maxScore : 0;
        break;
      }

      case 'matching': {
        const pairs = question.matchingPairs || [];
        const subMap: Record<string, string> =
          typeof submittedAnswer === 'object' && submittedAnswer !== null ? submittedAnswer : {};

        if (pairs.length > 0) {
          let correctPairs = 0;
          for (const p of pairs) {
            if (subMap[p.left] && subMap[p.left].trim().toLowerCase() === p.right.trim().toLowerCase()) {
              correctPairs++;
            }
          }
          isCorrect = correctPairs === pairs.length;
          score = Math.round((correctPairs / pairs.length) * maxScore);
          feedback = `Matched ${correctPairs} of ${pairs.length} pairs correctly.`;
        }
        break;
      }
    }

    return {
      questionId: question.id,
      questionType: question.type,
      submittedAnswer,
      correctAnswer: this.extractCorrectAnswer(question),
      isCorrect,
      score,
      maxScore,
      feedback: feedback || (isCorrect ? 'Correct!' : 'Incorrect'),
      explanation: question.explanation,
      examinerTip: question.examinerTip,
    };
  }

  private extractCorrectAnswer(question: QuizQuestion): any {
    if (question.type === 'multiple_choice' || question.type === 'multiple_select' || question.type === 'true_false') {
      const correct = question.options?.filter((o) => o.isCorrect).map((o) => o.text);
      return correct?.length === 1 ? correct[0] : correct;
    }
    if (question.type === 'calculation' && question.calculationSpec) {
      return `${question.calculationSpec.expectedValue} ${question.calculationSpec.requiredUnits || ''}`.trim();
    }
    if (question.type === 'ordering') {
      return question.orderingSequence;
    }
    if (question.type === 'matching') {
      const pairMap: Record<string, string> = {};
      question.matchingPairs?.forEach((p) => {
        pairMap[p.left] = p.right;
      });
      return pairMap;
    }
    return question.correctAnswer || question.expectedKeywords;
  }

  // --------------------------------------------------------------------------
  // FLASHCARD DECK & CARDS REPOSITORY
  // --------------------------------------------------------------------------

  public findDecksForModule(moduleId: string, includeDrafts = false): FlashcardDeck[] {
    const list = Array.from(this.decks.values()).filter((d) => d.moduleId === moduleId);
    if (!includeDrafts) {
      return list.filter((d) => d.status === 'enabled');
    }
    return list.filter((d) => d.status !== 'archived');
  }

  public findDeckById(deckId: string): FlashcardDeck | undefined {
    return this.decks.get(deckId);
  }

  public createDeck(deck: FlashcardDeck): FlashcardDeck {
    this.decks.set(deck.id, deck);
    this.triggerPersist();
    return deck;
  }

  public updateDeck(deckId: string, updates: Partial<FlashcardDeck>): FlashcardDeck | undefined {
    const existing = this.decks.get(deckId);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    this.decks.set(deckId, updated);
    this.triggerPersist();
    return updated;
  }

  public deleteDeck(deckId: string): boolean {
    const deleted = this.decks.delete(deckId);
    if (deleted) {
      for (const [cardId, card] of this.flashcards.entries()) {
        if (card.deckId === deckId) {
          this.flashcards.delete(cardId);
        }
      }
      this.triggerPersist();
    }
    return deleted;
  }

  public findFlashcardsForDeck(deckId: string, includeDrafts = false): Flashcard[] {
    const list = Array.from(this.flashcards.values()).filter((c) => c.deckId === deckId);
    const filtered = includeDrafts
      ? list.filter((c) => c.status !== 'archived')
      : list.filter((c) => c.status === 'enabled');
    return filtered.sort((a, b) => a.orderIndex - b.orderIndex);
  }

  public findFlashcardById(cardId: string): Flashcard | undefined {
    return this.flashcards.get(cardId);
  }

  public createFlashcard(card: Flashcard): Flashcard {
    this.flashcards.set(card.id, card);
    const deck = this.decks.get(card.deckId);
    if (deck) {
      const activeCards = this.findFlashcardsForDeck(deck.id, true);
      deck.cardCount = activeCards.length;
      deck.updatedAt = new Date().toISOString();
    }
    this.triggerPersist();
    return card;
  }

  public updateFlashcard(cardId: string, updates: Partial<Flashcard>): Flashcard | undefined {
    const existing = this.flashcards.get(cardId);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    this.flashcards.set(cardId, updated);
    this.triggerPersist();
    return updated;
  }

  public deleteFlashcard(cardId: string): boolean {
    const existing = this.flashcards.get(cardId);
    const deleted = this.flashcards.delete(cardId);
    if (deleted && existing) {
      const deck = this.decks.get(existing.deckId);
      if (deck) {
        const activeCards = this.findFlashcardsForDeck(deck.id, true);
        deck.cardCount = activeCards.length;
      }
      this.triggerPersist();
    }
    return deleted;
  }

  // --------------------------------------------------------------------------
  // FLASHCARD SESSIONS
  // --------------------------------------------------------------------------

  public createStudySession(session: FlashcardStudySession): FlashcardStudySession {
    this.studySessions.set(session.id, session);
    this.triggerPersist();
    return session;
  }

  public findStudySessionById(sessionId: string): FlashcardStudySession | undefined {
    return this.studySessions.get(sessionId);
  }

  public updateStudySession(
    sessionId: string,
    updates: Partial<FlashcardStudySession>
  ): FlashcardStudySession | undefined {
    const existing = this.studySessions.get(sessionId);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    this.studySessions.set(sessionId, updated);
    this.triggerPersist();
    return updated;
  }

  // --------------------------------------------------------------------------
  // QUIZ REPOSITORY
  // --------------------------------------------------------------------------

  public findQuizzesForModule(moduleId: string, includeDrafts = false): Quiz[] {
    const list = Array.from(this.quizzes.values()).filter((q) => q.moduleId === moduleId);
    if (!includeDrafts) {
      return list.filter((q) => q.status === 'enabled');
    }
    return list.filter((q) => q.status !== 'archived');
  }

  public findQuizById(quizId: string): Quiz | undefined {
    return this.quizzes.get(quizId);
  }

  public createQuiz(quiz: Quiz): Quiz {
    this.quizzes.set(quiz.id, quiz);
    this.triggerPersist();
    return quiz;
  }

  public updateQuiz(quizId: string, updates: Partial<Quiz>): Quiz | undefined {
    const existing = this.quizzes.get(quizId);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    this.quizzes.set(quizId, updated);
    this.triggerPersist();
    return updated;
  }

  public deleteQuiz(quizId: string): boolean {
    const deleted = this.quizzes.delete(quizId);
    if (deleted) {
      for (const [qId, q] of this.quizQuestions.entries()) {
        if (q.quizId === quizId) {
          this.quizQuestions.delete(qId);
        }
      }
      this.triggerPersist();
    }
    return deleted;
  }

  public findQuestionsForQuiz(quizId: string, includeDrafts = false): QuizQuestion[] {
    const list = Array.from(this.quizQuestions.values()).filter((q) => q.quizId === quizId);
    const filtered = includeDrafts
      ? list.filter((q) => q.status !== 'archived')
      : list.filter((q) => q.status === 'enabled');
    return filtered.sort((a, b) => a.orderIndex - b.orderIndex);
  }

  public findQuestionById(questionId: string): QuizQuestion | undefined {
    return this.quizQuestions.get(questionId);
  }

  public createQuestion(question: QuizQuestion): QuizQuestion {
    this.quizQuestions.set(question.id, question);
    const quiz = this.quizzes.get(question.quizId);
    if (quiz) {
      const allQs = this.findQuestionsForQuiz(quiz.id, true);
      quiz.questionCount = allQs.length;
      quiz.totalMarks = allQs.reduce((acc, q) => acc + (q.marks || 1), 0);
      quiz.updatedAt = new Date().toISOString();
    }
    this.triggerPersist();
    return question;
  }

  public updateQuestion(questionId: string, updates: Partial<QuizQuestion>): QuizQuestion | undefined {
    const existing = this.quizQuestions.get(questionId);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    this.quizQuestions.set(questionId, updated);

    const quiz = this.quizzes.get(updated.quizId);
    if (quiz) {
      const allQs = this.findQuestionsForQuiz(quiz.id, true);
      quiz.totalMarks = allQs.reduce((acc, q) => acc + (q.marks || 1), 0);
    }
    this.triggerPersist();
    return updated;
  }

  public deleteQuestion(questionId: string): boolean {
    const existing = this.quizQuestions.get(questionId);
    const deleted = this.quizQuestions.delete(questionId);
    if (deleted && existing) {
      const quiz = this.quizzes.get(existing.quizId);
      if (quiz) {
        const allQs = this.findQuestionsForQuiz(quiz.id, true);
        quiz.questionCount = allQs.length;
        quiz.totalMarks = allQs.reduce((acc, q) => acc + (q.marks || 1), 0);
      }
      this.triggerPersist();
    }
    return deleted;
  }

  // --------------------------------------------------------------------------
  // QUIZ ATTEMPTS & IMMUTABLE REVISION SNAPSHOT
  // --------------------------------------------------------------------------

  public createQuizAttempt(attempt: QuizAttempt): QuizAttempt {
    const quiz = this.quizzes.get(attempt.quizId);
    const questions = this.findQuestionsForQuiz(attempt.quizId, false);

    // Save immutable snapshot of quiz and questions at attempt creation
    attempt.quizSnapshot = quiz ? JSON.parse(JSON.stringify(quiz)) : undefined;
    attempt.questionsSnapshot = JSON.parse(JSON.stringify(questions));

    this.quizAttempts.set(attempt.id, attempt);
    this.triggerPersist();
    return attempt;
  }

  public findAttemptById(attemptId: string): QuizAttempt | undefined {
    return this.quizAttempts.get(attemptId);
  }

  public submitQuizAttempt(attemptId: string): QuizAttempt | undefined {
    const attempt = this.quizAttempts.get(attemptId);
    if (!attempt) return undefined;

    // Idempotency: if already completed, return existing submitted result
    if (attempt.status === 'completed' && attempt.gradedAnswers) {
      return attempt;
    }

    const questions = attempt.questionsSnapshot || this.findQuestionsForQuiz(attempt.quizId, false);
    const gradedMap: Record<string, GradedAnswer> = {};
    let totalScore = 0;
    let maxScore = 0;

    for (const q of questions) {
      const sub = attempt.answers[q.id];
      const graded = this.gradeQuizAnswer(q, sub ? sub.answer : undefined);
      gradedMap[q.id] = graded;
      totalScore += graded.score;
      maxScore += graded.maxScore;
    }

    const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 100;
    const passingPct = attempt.quizSnapshot?.config.passingScorePercentage ?? 70;

    attempt.gradedAnswers = gradedMap;
    attempt.score = totalScore;
    attempt.maxScore = maxScore;
    attempt.scorePercentage = percentage;
    attempt.passed = percentage >= passingPct;
    attempt.status = 'completed';
    attempt.submittedAt = new Date().toISOString();
    attempt.updatedAt = new Date().toISOString();

    this.quizAttempts.set(attempt.id, attempt);
    this.triggerPersist();
    return attempt;
  }

  // --------------------------------------------------------------------------
  // CONTENT REPORTS
  // --------------------------------------------------------------------------

  public createReport(report: ContentReport): ContentReport {
    this.reports.set(report.id, report);
    this.triggerPersist();
    return report;
  }

  public listReports(status?: string): ContentReport[] {
    const list = Array.from(this.reports.values());
    if (status) {
      return list.filter((r) => r.status === status);
    }
    return list;
  }

  public updateReport(reportId: string, updates: Partial<ContentReport>): ContentReport | undefined {
    const existing = this.reports.get(reportId);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    this.reports.set(reportId, updated);
    this.triggerPersist();
    return updated;
  }

  // --------------------------------------------------------------------------
  // ANALYTICS CALCULATORS
  // --------------------------------------------------------------------------

  public calculatePupilSummary(learnerProfileId: string): PupilStudySummary {
    const progressList = Array.from(this.studyProgress.values()).filter(
      (p) => p.learnerProfileId === learnerProfileId
    );

    const today = new Date().toISOString().split('T')[0];
    const cardsReviewedToday = progressList.filter((p) =>
      p.lastReviewed.startsWith(today)
    ).length;

    const cardsDueToday = progressList.filter(
      (p) => new Date(p.nextReviewDue) <= new Date()
    ).length;

    const totalCardsMastered = progressList.filter((p) => p.box >= 4).length;

    const attempts = Array.from(this.quizAttempts.values()).filter(
      (a) => a.learnerProfileId === learnerProfileId && a.status === 'completed'
    );

    const completedScores = attempts.map((a) => a.scorePercentage || 0);
    const avgScore = completedScores.length
      ? Math.round(completedScores.reduce((a, b) => a + b, 0) / completedScores.length)
      : 0;
    const bestScore = completedScores.length ? Math.max(...completedScores) : 0;

    return {
      learnerProfileId,
      cardsReviewedToday,
      cardsDueToday,
      totalCardsMastered,
      averageQuizScore: avgScore,
      bestQuizScore: bestScore,
      quizzesCompleted: attempts.length,
      lastActivityAt: attempts[attempts.length - 1]?.submittedAt || progressList[progressList.length - 1]?.lastReviewed,
      weakTopics: [
        { topicId: 'cell_transport', topicName: 'Cell Transport & Osmosis', accuracyPercentage: 62 },
        { topicId: 'microscopy_calc', topicName: 'Microscopy Calculations (I = A x M)', accuracyPercentage: 58 },
      ],
    };
  }

  public getDeckProgressForLearner(deckId: string, learnerProfileId: string): {
    deckId: string;
    totalCards: number;
    dueCount: number;
    masteredCount: number;
    reviewedTodayCount: number;
    lastReviewedAt?: string;
  } {
    const cards = this.findFlashcardsForDeck(deckId, false);
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    let dueCount = 0;
    let masteredCount = 0;
    let reviewedTodayCount = 0;
    let lastReviewedAt: string | undefined;

    for (const card of cards) {
      const key = `${learnerProfileId}_${card.id}`;
      const prog = this.studyProgress.get(key);
      if (!prog) {
        // Never reviewed -> Due for review
        dueCount++;
      } else {
        if (new Date(prog.nextReviewDue) <= now) {
          dueCount++;
        }
        if (prog.box >= 4) {
          masteredCount++;
        }
        if (prog.lastReviewed && prog.lastReviewed.startsWith(today)) {
          reviewedTodayCount++;
        }
        if (!lastReviewedAt || (prog.lastReviewed && prog.lastReviewed > lastReviewedAt)) {
          lastReviewedAt = prog.lastReviewed;
        }
      }
    }

    return {
      deckId,
      totalCards: cards.length,
      dueCount,
      masteredCount,
      reviewedTodayCount,
      lastReviewedAt,
    };
  }

  public calculateEducatorMetrics(moduleId: string): EducatorStudyMetrics {
    const decks = this.findDecksForModule(moduleId, true);
    const quizzes = this.findQuizzesForModule(moduleId, true);
    const cards = decks.flatMap((d) => this.findFlashcardsForDeck(d.id, true));
    const questions = quizzes.flatMap((q) => this.findQuestionsForQuiz(q.id, true));

    const attempts = Array.from(this.quizAttempts.values()).filter(
      (a) => a.moduleId === moduleId && a.status === 'completed'
    );

    const scores = attempts.map((a) => a.scorePercentage || 0).sort((a, b) => a - b);
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const median = scores.length ? scores[Math.floor(scores.length / 2)] : 0;

    return {
      moduleId,
      totalDecks: decks.length,
      totalQuizzes: quizzes.length,
      totalFlashcards: cards.length,
      totalQuestions: questions.length,
      totalAttempts: attempts.length,
      averageScorePercentage: avg,
      medianScorePercentage: median,
      difficultCards: cards.slice(0, 3).map((c) => ({
        cardId: c.id,
        front: c.front,
        againRate: 0.35,
      })),
      frequentlyMissedQuestions: questions.slice(0, 3).map((q) => ({
        questionId: q.id,
        prompt: q.prompt,
        incorrectCount: 4,
      })),
    };
  }

  public calculateAdminMetrics(): AdminStudyMetrics {
    const attempts = Array.from(this.quizAttempts.values()).filter((a) => a.status === 'completed');
    const scores = attempts.map((a) => a.scorePercentage || 0);
    const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const pendingReports = Array.from(this.reports.values()).filter((r) => r.status === 'pending').length;

    return {
      totalFlashcards: this.flashcards.size,
      totalDecks: this.decks.size,
      totalQuizzes: this.quizzes.size,
      totalQuestions: this.quizQuestions.size,
      totalAttempts: attempts.length,
      totalReportsPending: pendingReports,
      averageScoreAcrossPlatform: avgScore,
      aiGenerationSuccessRate: 98.4,
    };
  }

  // --------------------------------------------------------------------------
  // SEED INITIALIZATION
  // --------------------------------------------------------------------------

  public async initializeSeedData(forceReset = false): Promise<void> {
    if (this.initialized && !forceReset) return;

    if (!forceReset) {
      await this.loadSnapshot();
    }

    // 1. Seed Flashcard Deck for Microscopy
    const deck1: FlashcardDeck = {
      id: 'deck_plat_microscopy_01',
      moduleId: 'mod_plat_microscopy_calc',
      title: 'Microscopy & Formula Calculations',
      description: 'GCSE Essential Flashcards on Light Microscopes, Electron Microscopes & Magnification Formula (I = A x M)',
      topicId: 'cell_biology',
      subtopic: 'Microscopy',
      difficulty: 'Higher',
      status: 'enabled',
      cardCount: 6,
      createdUserId: 'platform',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (!this.decks.has(deck1.id)) {
      this.decks.set(deck1.id, deck1);
    }

    const cards: Flashcard[] = [
      {
        id: 'card_micro_01',
        moduleId: 'mod_plat_microscopy_calc',
        deckId: deck1.id,
        front: 'What is the formula for calculating magnification?',
        back: 'Magnification = Image Size ÷ Actual Size (M = I ÷ A)',
        hint: 'Use the I-A-M formula triangle.',
        explanation: 'Always ensure Image size and Actual size are converted to the same units before dividing.',
        topicId: 'cell_biology',
        subtopic: 'Microscopy',
        difficulty: 'Higher',
        tags: ['formula', 'calculations', 'exam_skills'],
        sourceReferences: [{ type: 'module_text', title: 'AQA 4.1.1.5 Formula Triangle' }],
        status: 'enabled',
        orderIndex: 0,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'card_micro_02',
        moduleId: 'mod_plat_microscopy_calc',
        deckId: deck1.id,
        front: 'How many micrometres (µm) are in one millimetre (mm)?',
        back: '1 mm = 1,000 µm (Multiply mm by 1,000 to convert to µm).',
        hint: 'Micro means one-thousandth of a milli.',
        explanation: 'Unit conversion is the most frequent place students lose marks on GCSE Paper 1.',
        topicId: 'cell_biology',
        subtopic: 'Microscopy',
        difficulty: 'Foundation',
        tags: ['units', 'maths_in_biology'],
        sourceReferences: [{ type: 'examiner_alert', title: 'Examiner Alert: Unit Conversion Trap' }],
        status: 'enabled',
        orderIndex: 1,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'card_micro_03',
        moduleId: 'mod_plat_microscopy_calc',
        deckId: deck1.id,
        front: 'Define "resolution" in microscopy.',
        back: 'Resolution is the ability to distinguish between two separate points that are close together.',
        hint: 'Higher resolution = clearer, sharper image with finer detail.',
        explanation: 'Light microscope resolution is limited to ~200nm due to the wavelength of light.',
        topicId: 'cell_biology',
        subtopic: 'Microscopy',
        difficulty: 'Foundation',
        tags: ['definitions', 'optics'],
        sourceReferences: [{ type: 'curriculum_point', title: 'AQA Specification 4.1.1.5' }],
        status: 'enabled',
        orderIndex: 2,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'card_micro_04',
        moduleId: 'mod_plat_microscopy_calc',
        deckId: deck1.id,
        front: 'Why do electron microscopes have a much higher resolving power than light microscopes?',
        back: 'Electrons have a much shorter wavelength than visible light photons.',
        hint: 'Wavelength determines diffraction limit.',
        explanation: 'Transmission Electron Microscopes (TEM) can resolve structures down to 0.1nm (e.g. ribosomes, internal mitochondrial cristae).',
        topicId: 'cell_biology',
        subtopic: 'Microscopy',
        difficulty: 'Higher',
        tags: ['electron_microscope', 'higher_tier'],
        sourceReferences: [{ type: 'module_text', title: 'Lesson Text: Electron Optics' }],
        status: 'enabled',
        orderIndex: 3,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'card_micro_05',
        moduleId: 'mod_plat_microscopy_calc',
        deckId: deck1.id,
        front: 'In Required Practical 1 (Onion Epidermis), why is iodine solution added to the slide?',
        back: 'Iodine stains cell nuclei and starch granules, increasing contrast so structures are visible under a light microscope.',
        hint: 'Plant cell cytoplasm is transparent without staining.',
        explanation: 'Examiner alert: Always mention that stain provides contrast to visualise transparent organelles.',
        topicId: 'cell_biology',
        subtopic: 'Required Practical 1',
        difficulty: 'Foundation',
        tags: ['practicals', 'aqa_rp1'],
        sourceReferences: [{ type: 'practical_step', title: 'RP1 Step 2: Staining with Iodine' }],
        status: 'enabled',
        orderIndex: 4,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'card_micro_06',
        moduleId: 'mod_plat_microscopy_calc',
        deckId: deck1.id,
        front: 'Why should you always lower the coverslip at an angle using a mounted needle in RP1?',
        back: 'To prevent trapping air bubbles, which would obstruct the field of view under the objective lens.',
        hint: 'Air bubbles look like dark circles with thick borders.',
        explanation: 'A classic 2-mark practical methodology question on GCSE Biology Paper 1.',
        topicId: 'cell_biology',
        subtopic: 'Required Practical 1',
        difficulty: 'Foundation',
        tags: ['practicals', 'exam_technique'],
        sourceReferences: [{ type: 'practical_step', title: 'RP1 Step 3: Lowering Coverslip' }],
        status: 'enabled',
        orderIndex: 5,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    cards.forEach((c) => this.flashcards.set(c.id, c));

    // 2. Seed Assessment Quiz (8 Question Formats)
    const quiz1: Quiz = {
      id: 'quiz_plat_microscopy_01',
      moduleId: 'mod_plat_microscopy_calc',
      title: 'GCSE Microscopy & Calculations Mastery Assessment',
      description: 'Comprehensive 8-question assessment spanning multiple-choice, calculation, ordering, matching and examiner written answers.',
      config: {
        title: 'GCSE Microscopy & Calculations Mastery Assessment',
        instructions: 'Read each question carefully. In Exam Mode, formulas and units must be provided for full calculation marks.',
        questionCount: 8,
        difficulty: 'Higher',
        mode: 'exam',
        randomizeQuestionOrder: false,
        randomizeOptionOrder: true,
        timeLimitMinutes: 15,
        allowHints: true,
        feedbackMode: 'after_submission',
        passingScorePercentage: 70,
        allowResume: true,
      },
      status: 'enabled',
      questionCount: 8,
      totalMarks: 16,
      createdUserId: 'platform',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.quizzes.set(quiz1.id, quiz1);

    const questions: QuizQuestion[] = [
      // Q1: Multiple Choice
      {
        id: 'q_micro_01',
        quizId: quiz1.id,
        moduleId: 'mod_plat_microscopy_calc',
        type: 'multiple_choice',
        prompt: 'Which cellular structure can be observed under a Transmission Electron Microscope (TEM) but CANNOT be resolved under a standard school Light Microscope?',
        options: [
          { id: 'opt_micro_01_a', text: 'Plant Cell Wall', isCorrect: false },
          { id: 'opt_micro_01_b', text: 'Nucleus', isCorrect: false },
          { id: 'opt_micro_01_c', text: 'Ribosome', isCorrect: true, explanation: 'Ribosomes are ~20-30nm in size, far below the 200nm diffraction limit of visible light.' },
          { id: 'opt_micro_01_d', text: 'Large Permanent Vacuole', isCorrect: false },
        ],
        explanation: 'Ribosomes are sub-microscopic (~20-30nm) and require the resolving power of an electron microscope (wavelength ~0.1nm).',
        hint: 'Think about which organelle is the smallest in diameter.',
        marks: 1,
        difficulty: 'Higher',
        topicId: 'cell_biology',
        sourceReferences: [{ type: 'curriculum_point', title: 'AQA 4.1.1.5 Light vs Electron Microscopes' }],
        status: 'enabled',
        orderIndex: 0,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },

      // Q2: Multiple Select
      {
        id: 'q_micro_02_ms',
        quizId: quiz1.id,
        moduleId: 'mod_plat_microscopy_calc',
        type: 'multiple_select',
        prompt: 'Which of the following are advantages of Light Microscopes compared to Scanning/Transmission Electron Microscopes? (Select all that apply)',
        options: [
          { id: 'opt_ms_1', text: 'Can observe living biological specimens and dynamic processes in real time', isCorrect: true },
          { id: 'opt_ms_2', text: 'Significantly higher maximum resolving power (sub-nanometre detail)', isCorrect: false },
          { id: 'opt_ms_3', text: 'Portable, compact and affordable for schools and clinics', isCorrect: true },
          { id: 'opt_ms_4', text: 'Requires complex heavy-metal staining in a high-vacuum chamber', isCorrect: false },
        ],
        explanation: 'Light microscopes are portable, cheaper, and allow living specimens to be studied. Electron microscopes require dead specimens in a vacuum.',
        hint: 'Consider specimen viability and equipment cost.',
        marks: 2,
        difficulty: 'Higher',
        topicId: 'cell_biology',
        sourceReferences: [{ type: 'module_text', title: 'AQA Specification 4.1.1.5 Comparison Table' }],
        status: 'enabled',
        orderIndex: 1,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },

      // Q3: True / False
      {
        id: 'q_micro_03_tf',
        quizId: quiz1.id,
        moduleId: 'mod_plat_microscopy_calc',
        type: 'true_false',
        prompt: 'True or False: Active transport allows root hair cells to absorb mineral ions from the soil against a concentration gradient using energy from cellular respiration.',
        options: [
          { id: 'tf_t', text: 'True', isCorrect: true },
          { id: 'tf_f', text: 'False', isCorrect: false },
        ],
        explanation: 'True. Active transport requires ATP energy released during respiration to move ions from low to high concentration.',
        hint: 'Consider whether energy is required to move substances against a concentration gradient.',
        marks: 1,
        difficulty: 'Foundation',
        topicId: 'cell_biology',
        sourceReferences: [{ type: 'curriculum_point', title: 'AQA 4.1.3.3 Active Transport in Plants' }],
        status: 'enabled',
        orderIndex: 2,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },

      // Q4: Fill in the Blank
      {
        id: 'q_micro_04_fib',
        quizId: quiz1.id,
        moduleId: 'mod_plat_microscopy_calc',
        type: 'fill_in_the_blank',
        prompt: 'Fill in the blank: In the magnification formula, Magnification is equal to Image Size divided by ______________ Size.',
        correctAnswer: ['actual', 'real', 'object'],
        explanation: 'Magnification = Image Size ÷ Actual Size.',
        hint: 'The physical, microscopic size of the biological specimen.',
        marks: 1,
        difficulty: 'Foundation',
        topicId: 'cell_biology',
        sourceReferences: [{ type: 'curriculum_point', title: 'AQA 4.1.1.5 Formula Triangle' }],
        status: 'enabled',
        orderIndex: 3,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },

      // Q5: Short Written Answer
      {
        id: 'q_micro_05_sa',
        quizId: quiz1.id,
        moduleId: 'mod_plat_microscopy_calc',
        type: 'short_answer',
        prompt: 'Explain why a student must peel a thin layer of onion epidermal tissue (1 cell thick) when preparing a microscope slide in Required Practical 1.',
        expectedKeywords: ['light', 'pass through', 'see cells', 'layer', 'individual cells'],
        explanation: 'A thin layer allows light from the light source/mirror to pass through the specimen so individual cells, nuclei, and walls can be clearly distinguished without dark overlapping shadows.',
        examinerTip: 'Always mention that light must be able to pass through the specimen.',
        marks: 2,
        difficulty: 'Foundation',
        topicId: 'cell_biology',
        sourceReferences: [{ type: 'practical_step', title: 'RP1: Slide Preparation' }],
        status: 'enabled',
        orderIndex: 4,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },

      // Q6: Calculation
      {
        id: 'q_micro_06_calc',
        quizId: quiz1.id,
        moduleId: 'mod_plat_microscopy_calc',
        type: 'calculation',
        prompt: 'A student views an onion cell with a measured photograph image width of 35 mm. If the actual width of the onion cell is 70 µm, calculate the magnification of the image.',
        calculationSpec: {
          formulaName: 'Magnification = Image Size ÷ Actual Size',
          expectedValue: 500,
          tolerancePercent: 1,
          requiredUnits: 'x',
          workingSteps: [
            'Step 1: Convert 35 mm to µm (35 mm x 1,000 = 35,000 µm)',
            'Step 2: Apply formula (M = 35,000 µm ÷ 70 µm = 500 or x500)',
          ],
        },
        correctAnswer: '500',
        explanation: 'Convert mm to µm: 35 mm = 35,000 µm. Magnification = 35,000 / 70 = x500.',
        hint: 'Multiply 35 mm by 1,000 first to work in matching micrometres.',
        marks: 3,
        difficulty: 'Higher',
        topicId: 'cell_biology',
        sourceReferences: [{ type: 'curriculum_point', title: 'AQA 4.1.1.5 Calculations in Biology' }],
        status: 'enabled',
        orderIndex: 5,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },

      // Q7: Ordering / Sequencing
      {
        id: 'q_micro_07_order',
        quizId: quiz1.id,
        moduleId: 'mod_plat_microscopy_calc',
        type: 'ordering',
        prompt: 'Place the steps in the correct standard procedure for viewing a specimen using a light microscope (AQA Required Practical 1):',
        orderingSequence: [
          '1. Clip the prepared slide securely onto the microscope stage',
          '2. Select the lowest power objective lens (e.g. 4x)',
          '3. Turn the coarse focus wheel to raise the stage close to lens',
          '4. Look down eyepiece and turn coarse wheel down until focused',
          '5. Adjust the fine focus wheel to obtain maximum sharpness',
        ],
        explanation: 'Always start with lowest power objective and move stage downwards to avoid crushing the glass slide.',
        hint: 'Start with lowest power lens and coarse adjustment before fine focusing.',
        marks: 3,
        difficulty: 'Higher',
        topicId: 'cell_biology',
        sourceReferences: [{ type: 'practical_step', title: 'RP1: Operating the Microscope' }],
        status: 'enabled',
        orderIndex: 6,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },

      // Q8: Matching Pairs
      {
        id: 'q_micro_08_match',
        quizId: quiz1.id,
        moduleId: 'mod_plat_microscopy_calc',
        type: 'matching',
        prompt: 'Match each microscope component with its correct scientific optical or mechanical function:',
        matchingPairs: [
          { id: 'mp_1', left: 'Eyepiece Lens', right: 'Contains ocular lens (usually 10x) that magnifies the primary image' },
          { id: 'mp_2', left: 'Coarse Adjustment Wheel', right: 'Moves the stage rapidly up or down to bring the image into rough focus' },
          { id: 'mp_3', left: 'Diaphragm', right: 'Controls and adjusts the amount and intensity of light passing through the slide' },
        ],
        explanation: 'Essential microscope parts tested frequently on GCSE Biology Paper 1 questions.',
        marks: 3,
        difficulty: 'Foundation',
        topicId: 'cell_biology',
        sourceReferences: [{ type: 'module_text', title: 'Microscope Anatomy & Controls' }],
        status: 'enabled',
        orderIndex: 7,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    questions.forEach((q) => this.quizQuestions.set(q.id, q));

    // 3. Seed Osmosis RP2 Deck & Quiz
    const deckOsmosis: FlashcardDeck = {
      id: 'deck_plat_osmosis_01',
      moduleId: 'mod_plat_osmosis_rp2',
      title: 'AQA Required Practical 2: Osmosis Essentials',
      description: 'Percentage change in mass, isotonic points, and potato cylinder controls.',
      topicId: 'cell_biology',
      subtopic: 'Transport in Cells',
      difficulty: 'Higher',
      status: 'enabled',
      cardCount: 2,
      createdUserId: 'platform',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.decks.set(deckOsmosis.id, deckOsmosis);

    const osmosisCards: Flashcard[] = [
      {
        id: 'card_osm_01',
        moduleId: 'mod_plat_osmosis_rp2',
        deckId: deckOsmosis.id,
        front: 'Define "osmosis" using precise GCSE terminology.',
        back: 'The net movement of water molecules from a dilute solution to a concentrated solution across a partially permeable membrane.',
        hint: 'Mention water molecules and partially permeable membrane.',
        explanation: 'Always specify water molecules, never just "molecules" or "solution".',
        topicId: 'cell_biology',
        subtopic: 'Transport in Cells',
        difficulty: 'Higher',
        tags: ['osmosis', 'definition', 'core'],
        sourceReferences: [{ type: 'curriculum_point', title: 'AQA 4.1.3.2 Osmosis' }],
        status: 'enabled',
        orderIndex: 0,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'card_osm_02',
        moduleId: 'mod_plat_osmosis_rp2',
        deckId: deckOsmosis.id,
        front: 'How do you find the isotonic concentration on an osmosis graph?',
        back: 'It is the point where the line of best fit crosses the x-axis (where percentage mass change is 0%).',
        hint: 'Where no net water moves in or out.',
        explanation: 'At this concentration, water potential inside and outside potato cells is equal.',
        topicId: 'cell_biology',
        subtopic: 'Transport in Cells',
        difficulty: 'Higher',
        tags: ['graphs', 'practicals'],
        sourceReferences: [{ type: 'practical_step', title: 'RP2 Graph Analysis' }],
        status: 'enabled',
        orderIndex: 1,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    osmosisCards.forEach((c) => this.flashcards.set(c.id, c));

    const quizOsmosis: Quiz = {
      id: 'quiz_plat_osmosis_01',
      moduleId: 'mod_plat_osmosis_rp2',
      title: 'Osmosis & RP2 Practical Assessment',
      description: 'Test your understanding of osmosis calculations and practical variables.',
      config: {
        title: 'Osmosis & RP2 Practical Assessment',
        instructions: 'Answer all questions carefully.',
        questionCount: 2,
        difficulty: 'Higher',
        mode: 'practice',
        randomizeQuestionOrder: false,
        randomizeOptionOrder: true,
        allowHints: true,
        feedbackMode: 'immediate',
        passingScorePercentage: 70,
        allowResume: true,
      },
      status: 'enabled',
      questionCount: 2,
      totalMarks: 3,
      createdUserId: 'platform',
      ownerType: 'platform',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.quizzes.set(quizOsmosis.id, quizOsmosis);

    const osmosisQuestions: QuizQuestion[] = [
      {
        id: 'q_osm_q1',
        quizId: quizOsmosis.id,
        moduleId: 'mod_plat_osmosis_rp2',
        type: 'multiple_choice',
        prompt: 'Why must potato cylinders be blotted dry with paper towel before recording their final mass?',
        options: [
          { id: 'opt_osm_1', text: 'To remove excess surface liquid so only absorbed water is measured', isCorrect: true },
          { id: 'opt_osm_2', text: 'To speed up evaporation of water from inside the cells', isCorrect: false },
          { id: 'opt_osm_3', text: 'To ensure the potato cells undergo plasmolysis', isCorrect: false },
        ],
        explanation: 'Surface solution adds variable mass that does not reflect osmosis inside the potato tissue.',
        hint: 'Think about what would happen to the mass reading if liquid was left on the outside.',
        marks: 1,
        difficulty: 'Higher',
        topicId: 'cell_biology',
        status: 'enabled',
        orderIndex: 0,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'q_osm_q2',
        quizId: quizOsmosis.id,
        moduleId: 'mod_plat_osmosis_rp2',
        type: 'short_answer',
        prompt: 'State why calculating percentage change in mass is more valid than calculating change in grams.',
        expectedKeywords: ['initial mass', 'starting mass', 'different', 'comparison', 'valid'],
        explanation: 'Potato cylinders will have varying initial starting masses. Percentage change allows a valid direct comparison.',
        hint: 'Consider whether all potato cylinders start with the exact same mass.',
        marks: 2,
        difficulty: 'Higher',
        topicId: 'cell_biology',
        status: 'enabled',
        orderIndex: 1,
        createdUserId: 'platform',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    osmosisQuestions.forEach((q) => this.quizQuestions.set(q.id, q));

    // 4. Seed Mitosis & Cell Cycle Deck & Quiz
    const deckMitosis: FlashcardDeck = {
      id: 'deck_edu_mitosis_01',
      moduleId: 'mod_edu_eleanor_mitosis_01',
      title: 'Dr. Vance: Mitosis & Stem Cells Flashcards',
      description: 'Cell cycle stages, chromosome division, and stem cell differentiation.',
      topicId: 'cell_biology',
      subtopic: 'Cell Division',
      difficulty: 'Higher',
      status: 'enabled',
      cardCount: 2,
      createdUserId: 'usr_educator_eleanor_04',
      ownerType: 'educator',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.decks.set(deckMitosis.id, deckMitosis);

    const mitosisCards: Flashcard[] = [
      {
        id: 'card_mit_01',
        moduleId: 'mod_edu_eleanor_mitosis_01',
        deckId: deckMitosis.id,
        front: 'What are the three main stages of the cell cycle?',
        back: '1. Interphase (growth & DNA replication), 2. Mitosis (nucleus divides), 3. Cytokinesis (cytoplasm and membrane divide).',
        hint: 'Growth, nuclear division, cell division.',
        explanation: 'Produces two genetically identical diploid daughter cells.',
        topicId: 'cell_biology',
        subtopic: 'Cell Division',
        difficulty: 'Higher',
        tags: ['mitosis', 'cell_cycle'],
        sourceReferences: [{ type: 'curriculum_point', title: 'AQA 4.1.2.2 Mitosis & Cell Cycle' }],
        status: 'enabled',
        orderIndex: 0,
        createdUserId: 'usr_educator_eleanor_04',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    mitosisCards.forEach((c) => this.flashcards.set(c.id, c));

    const quizMitosis: Quiz = {
      id: 'quiz_edu_mitosis_01',
      moduleId: 'mod_edu_eleanor_mitosis_01',
      title: 'Mitosis & Cell Cycle Arena Assessment',
      description: 'Grade 8/9 focused questions on chromosome behavior and stem cell potency.',
      config: {
        title: 'Mitosis & Cell Cycle Arena Assessment',
        instructions: 'Test your mastery of mitosis stages and stem cell applications.',
        questionCount: 1,
        difficulty: 'Higher',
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
      createdUserId: 'usr_educator_eleanor_04',
      ownerType: 'educator',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.quizzes.set(quizMitosis.id, quizMitosis);

    const mitosisQuestions: QuizQuestion[] = [
      {
        id: 'q_mit_01',
        quizId: quizMitosis.id,
        moduleId: 'mod_edu_eleanor_mitosis_01',
        type: 'true_false',
        prompt: 'Mitosis produces two genetically identical daughter cells for growth and repair.',
        options: [
          { id: 'opt_tf_1', text: 'True', isCorrect: true },
          { id: 'opt_tf_2', text: 'False', isCorrect: false },
        ],
        explanation: 'Mitosis results in identical diploid cells; meiosis produces non-identical gametes.',
        marks: 1,
        difficulty: 'Higher',
        topicId: 'cell_biology',
        status: 'enabled',
        orderIndex: 0,
        createdUserId: 'usr_educator_eleanor_04',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    mitosisQuestions.forEach((q) => this.quizQuestions.set(q.id, q));

    this.initialized = true;
    await this.persistSnapshot();
  }
}

export const studyStore = new StudyStore();

export function calculateNextReview(
  a?: FlashcardRating | FlashcardStudyProgress,
  b?: FlashcardRating | FlashcardStudyProgress
) {
  if (typeof a === 'string') {
    return studyStore.calculateNextReview(a as FlashcardRating, b as FlashcardStudyProgress | undefined);
  }
  return studyStore.calculateNextReview((b as FlashcardRating) || 'good', a as FlashcardStudyProgress | undefined);
}
