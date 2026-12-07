import {
  Flashcard,
  FlashcardDeck,
  Quiz,
  QuizQuestion,
  GeneratedContentJob,
  GenerateStudyMaterialsRequest,
  QuizQuestionType,
} from '../../types/studyManagement';
import { moduleStore } from '../modules/moduleStore';
import { studyStore } from './studyStore';
import { GoogleGenAI } from '@google/genai';
import { sanitizePiiForAi } from '../auth/cryptoUtils';
import { formatKnowledgeEvidence, searchApprovedKnowledge } from '../knowledge/knowledgeRetrieval';
import { KnowledgeSearchResult } from '../../types/knowledgeManagement';
import { governanceStore } from '../governance/governanceStore';

export interface FlashcardAiDraft {
  front: string;
  back: string;
  hint?: string;
  explanation?: string;
  citationIds?: string[];
}

export interface QuizQuestionAiDraft {
  type: QuizQuestionType;
  prompt: string;
  options?: { id: string; text: string; isCorrect: boolean }[];
  correctAnswer?: string | string[];
  calculationSpec?: {
    formulaName: string;
    expectedValue: number;
    tolerancePercent: number;
    requiredUnits: string;
    workingSteps?: string[];
  };
  orderingSequence?: string[];
  matchingPairs?: { id: string; left: string; right: string }[];
  expectedKeywords?: string[];
  explanation?: string;
  hint?: string;
  marks: number;
  citationIds?: string[];
}

export function validateAiFlashcards(raw: any): FlashcardAiDraft[] | null {
  if (!raw || !Array.isArray(raw) || raw.length === 0) return null;
  const validated: FlashcardAiDraft[] = [];

  for (const item of raw) {
    if (typeof item !== 'object' || item === null) return null;
    const front = typeof item.front === 'string' ? item.front.trim() : '';
    const back = typeof item.back === 'string' ? item.back.trim() : '';
    // Must have non-empty front and back within safe length boundaries
    if (!front || !back || front.length < 3 || front.length > 500 || back.length < 3 || back.length > 1000) {
      return null;
    }

    validated.push({
      front,
      back,
      hint: typeof item.hint === 'string' && item.hint.trim() ? item.hint.trim().slice(0, 300) : undefined,
      explanation: typeof item.explanation === 'string' && item.explanation.trim() ? item.explanation.trim().slice(0, 600) : undefined,
      citationIds: Array.isArray(item.citationIds) ? item.citationIds.map(String).filter(Boolean) : undefined,
    });
  }

  return validated.length > 0 ? validated : null;
}

export function validateAiQuestions(raw: any): QuizQuestionAiDraft[] | null {
  if (!raw || !Array.isArray(raw) || raw.length === 0) return null;
  const validTypes: QuizQuestionType[] = [
    'multiple_choice',
    'multiple_select',
    'true_false',
    'fill_in_the_blank',
    'short_answer',
    'calculation',
    'ordering',
    'matching',
  ];
  const validated: QuizQuestionAiDraft[] = [];

  for (const item of raw) {
    if (typeof item !== 'object' || item === null) return null;
    const type = item.type as QuizQuestionType;
    if (!validTypes.includes(type)) return null;

    const prompt = typeof item.prompt === 'string' ? item.prompt.trim() : '';
    if (!prompt || prompt.length < 5 || prompt.length > 600) return null;

    const customMarks = typeof item.marks === 'number' && Number.isInteger(item.marks) && item.marks >= 1 && item.marks <= 6
      ? item.marks
      : undefined;

    const draft: QuizQuestionAiDraft = {
      type,
      prompt,
      marks: customMarks || (type === 'calculation' || type === 'ordering' || type === 'matching' ? 3 : type === 'short_answer' || type === 'multiple_select' ? 2 : 1),
      explanation: typeof item.explanation === 'string' && item.explanation.trim() ? item.explanation.trim().slice(0, 600) : undefined,
      hint: typeof item.hint === 'string' && item.hint.trim() ? item.hint.trim().slice(0, 300) : undefined,
      citationIds: Array.isArray(item.citationIds) ? item.citationIds.map(String).filter(Boolean) : undefined,
    };

    if (type === 'multiple_choice') {
      if (!Array.isArray(item.options) || item.options.length < 2 || item.options.length > 6) return null;
      const validOptions: { id: string; text: string; isCorrect: boolean }[] = [];
      let correctCount = 0;
      for (let idx = 0; idx < item.options.length; idx++) {
        const opt = item.options[idx];
        if (!opt || typeof opt !== 'object' || typeof opt.text !== 'string' || !opt.text.trim()) return null;
        const isCorrect = Boolean(opt.isCorrect);
        if (isCorrect) correctCount++;
        validOptions.push({
          id: typeof opt.id === 'string' && opt.id.trim() ? opt.id.trim() : `opt_${idx + 1}`,
          text: opt.text.trim().slice(0, 250),
          isCorrect,
        });
      }
      // Strictly require exactly ONE correct option; do not repair or invent
      if (correctCount !== 1) return null;
      draft.options = validOptions;
    }

    if (type === 'multiple_select') {
      if (!Array.isArray(item.options) || item.options.length < 3 || item.options.length > 8) return null;
      const validOptions: { id: string; text: string; isCorrect: boolean }[] = [];
      let correctCount = 0;
      for (let idx = 0; idx < item.options.length; idx++) {
        const opt = item.options[idx];
        if (!opt || typeof opt !== 'object' || typeof opt.text !== 'string' || !opt.text.trim()) return null;
        const isCorrect = Boolean(opt.isCorrect);
        if (isCorrect) correctCount++;
        validOptions.push({
          id: typeof opt.id === 'string' && opt.id.trim() ? opt.id.trim() : `opt_ms_${idx + 1}`,
          text: opt.text.trim().slice(0, 250),
          isCorrect,
        });
      }
      // Strictly require at least 2 correct and fewer than all options correct; do not repair
      if (correctCount < 2 || correctCount >= validOptions.length) return null;
      draft.options = validOptions;
    }

    if (type === 'true_false') {
      if (!Array.isArray(item.options) || item.options.length !== 2) return null;
      const validOptions: { id: string; text: string; isCorrect: boolean }[] = [];
      let correctCount = 0;
      for (let idx = 0; idx < 2; idx++) {
        const opt = item.options[idx];
        if (!opt || typeof opt !== 'object' || typeof opt.text !== 'string' || !opt.text.trim()) return null;
        const text = opt.text.trim();
        const lower = text.toLowerCase();
        if (lower !== 'true' && lower !== 'false') return null;
        const isCorrect = Boolean(opt.isCorrect);
        if (isCorrect) correctCount++;
        validOptions.push({
          id: typeof opt.id === 'string' && opt.id.trim() ? opt.id.trim() : `opt_tf_${idx + 1}`,
          text,
          isCorrect,
        });
      }
      // Strictly require exactly one correct option
      if (correctCount !== 1) return null;
      draft.options = validOptions;
    }

    if (type === 'fill_in_the_blank') {
      if (Array.isArray(item.correctAnswer)) {
        const cleaned = item.correctAnswer.map((a: any) => (typeof a === 'string' ? a.trim() : '')).filter(Boolean);
        if (cleaned.length === 0) return null;
        draft.correctAnswer = cleaned;
      } else if (typeof item.correctAnswer === 'string' && item.correctAnswer.trim()) {
        draft.correctAnswer = item.correctAnswer.trim();
      } else {
        return null;
      }
    }

    if (type === 'short_answer') {
      if (!Array.isArray(item.expectedKeywords) || item.expectedKeywords.length === 0) return null;
      const cleaned = item.expectedKeywords.map((k: any) => (typeof k === 'string' ? k.trim() : '')).filter(Boolean);
      if (cleaned.length === 0) return null;
      draft.expectedKeywords = cleaned;
    }

    if (type === 'calculation') {
      const spec = item.calculationSpec;
      if (!spec || typeof spec !== 'object') return null;
      if (typeof spec.expectedValue !== 'number' || !Number.isFinite(spec.expectedValue)) return null;
      const formulaName = typeof spec.formulaName === 'string' && spec.formulaName.trim() ? spec.formulaName.trim() : null;
      const requiredUnits = typeof spec.requiredUnits === 'string' && spec.requiredUnits.trim() ? spec.requiredUnits.trim() : null;
      if (!formulaName || !requiredUnits) return null;

      draft.calculationSpec = {
        formulaName,
        expectedValue: spec.expectedValue,
        tolerancePercent: typeof spec.tolerancePercent === 'number' && spec.tolerancePercent >= 0 ? spec.tolerancePercent : 2,
        requiredUnits,
        workingSteps: Array.isArray(spec.workingSteps) ? spec.workingSteps.map(String).filter(Boolean) : undefined,
      };
    }

    if (type === 'ordering') {
      if (!Array.isArray(item.orderingSequence) || item.orderingSequence.length < 3) return null;
      const cleaned = item.orderingSequence.map((s: any) => (typeof s === 'string' ? s.trim() : '')).filter(Boolean);
      if (cleaned.length < 3) return null;
      draft.orderingSequence = cleaned;
    }

    if (type === 'matching') {
      if (!Array.isArray(item.matchingPairs) || item.matchingPairs.length < 2) return null;
      const pairs: { id: string; left: string; right: string }[] = [];
      for (let idx = 0; idx < item.matchingPairs.length; idx++) {
        const p = item.matchingPairs[idx];
        if (!p || typeof p !== 'object' || typeof p.left !== 'string' || !p.left.trim() || typeof p.right !== 'string' || !p.right.trim()) {
          return null;
        }
        pairs.push({
          id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `pair_${idx + 1}`,
          left: p.left.trim(),
          right: p.right.trim(),
        });
      }
      draft.matchingPairs = pairs;
    }

    validated.push(draft);
  }

  return validated.length > 0 ? validated : null;
}

function validatedCitationIds(ids: string[] | undefined, allowedIds: Set<string>): string[] | null {
  if (!ids?.length) return null;
  const unique = Array.from(new Set(ids));
  return unique.every((id) => allowedIds.has(id)) ? unique : null;
}

function evidenceReferences(evidence: KnowledgeSearchResult[], citationIds: string[]) {
  return citationIds.map((citationId) => evidence.find((item) => item.citationId === citationId)).filter(Boolean).map((item) => ({
    type: 'trusted_knowledge' as const,
    title: item!.title,
    excerpt: item!.passage.slice(0, 500),
    url: item!.sourceUrl,
    citationId: item!.citationId,
    sourceId: item!.sourceId,
    pageNumber: item!.pageNumber,
    documentVersion: item!.documentVersion,
  }));
}

function extractKeywords(text: string): string[] {
  const stop = new Set(['about', 'after', 'again', 'also', 'because', 'before', 'being', 'between', 'from', 'have', 'into', 'more', 'must', 'that', 'their', 'there', 'these', 'they', 'this', 'through', 'using', 'which', 'with']);
  return Array.from(new Set(text.toLowerCase().match(/[a-z][a-z-]{4,}/g) || []))
    .filter((word) => !stop.has(word))
    .slice(0, 8);
}

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

export async function generateStudyMaterials(
  request: GenerateStudyMaterialsRequest,
  userId: string
): Promise<GeneratedContentJob> {
  const mod = moduleStore.findModuleById(request.moduleId);
  if (!mod) {
    throw new Error('Module not found for generation');
  }

  const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const count = Math.min(20, Math.max(1, request.itemCount || 5));

  const groundingQuery = [mod.title, mod.subtopic, ...(mod.objectives || [])].filter(Boolean).join(' ');
  const evidence = searchApprovedKnowledge(groundingQuery, {
    examBoard: 'AQA',
    tier: request.difficulty === 'Mixed' ? undefined : request.difficulty,
    topicId: mod.topicId,
    limit: 10,
  });
  if (evidence.length === 0) {
    throw new Error('No sufficiently relevant approved knowledge passages were found. Approve and map trusted sources before generating study materials.');
  }
  const allowedCitationIds = new Set(evidence.map((item) => item.citationId));

  const job: GeneratedContentJob = {
    id: jobId,
    moduleId: request.moduleId,
    requestedByUserId: userId,
    status: 'processing',
    generateType: request.generateType,
    generatedFlashcards: [],
    generatedQuestions: [],
    grounding: {
      query: groundingQuery,
      evidenceCitationIds: evidence.map((item) => item.citationId),
      sourceIds: Array.from(new Set(evidence.map((item) => item.sourceId))),
      evidenceCount: evidence.length,
      provider: 'extractive',
      validated: false,
    },
    moderationStatus: 'awaiting_review',
    createdAt: new Date().toISOString(),
  };

  const keyFacts = evidence.map((item) => item.passage);
  const objectives = mod.objectives?.length ? mod.objectives : [mod.title];
  const alerts = mod.content.examinerAlerts || [];

  // Try calling real AI Model (Gemini or Mistral) if available
  let validatedFlashcards: FlashcardAiDraft[] | null = null;
  let validatedQuestions: QuizQuestionAiDraft[] | null = null;

  try {
    const gemini = getGeminiClient();
    const mistralKey = process.env.MISTRAL_API_KEY;

    if (gemini || mistralKey) {
      const sanitizedTitle = sanitizePiiForAi(mod.title);
      const systemPrompt = `You are an expert GCSE Biology assessment creator. Generate draft study items using only the approved evidence supplied. Every item must include one or more exact citationIds from that evidence. Do not use outside knowledge or invent citations. Return JSON only.`;

      const prompt = `Generate ${count} GCSE study items for module "${sanitizedTitle}".
Difficulty: ${request.difficulty || 'Higher'}
Include calculations: ${request.includeCalculations}
Include misconceptions: ${request.includeMisconceptions}
Module Objectives: ${objectives.join('; ')}
Key Points: ${keyFacts.join('; ')}
Approved evidence:
${formatKnowledgeEvidence(evidence)}

Output Schema (JSON):
{
  "flashcards": [
    { "front": "Question/Prompt", "back": "Precise answer", "hint": "Clue", "explanation": "Detailed rationale", "citationIds": ["KS-exact-id"] }
  ],
  "questions": [
    {
      "type": "multiple_choice | true_false | fill_in_the_blank | short_answer | calculation",
      "prompt": "Question text",
      "options": [{"id": "opt_1", "text": "Choice", "isCorrect": true}],
      "correctAnswer": "answer text",
      "explanation": "Examiner explanation",
      "marks": 2,
      "expectedKeywords": ["keyword1", "keyword2"],
      "citationIds": ["KS-exact-id"]
    }
  ]
}`;

      const estimatedInputTokens = Math.ceil(`${systemPrompt}\n${prompt}`.length / 4);
      governanceStore.assertBudget((estimatedInputTokens * 0.000002) + (2000 * 0.000006));

      let rawOutput: any = null;
      let rawText = '';
      let providerUsed: 'gemini' | 'mistral' = gemini ? 'gemini' : 'mistral';
      if (gemini) {
        const response = await gemini.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents: `${systemPrompt}\n\n${prompt}`,
          config: { responseMimeType: 'application/json', temperature: 0.4 },
        });
        if (response.text) {
          rawText = response.text;
          rawOutput = JSON.parse(rawText);
        }
      } else if (mistralKey) {
        const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${mistralKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'mistral-medium-3.5',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: prompt },
            ],
            response_format: { type: 'json_object' },
            temperature: 0.4,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          rawText = data.choices?.[0]?.message?.content || '{}';
          rawOutput = JSON.parse(rawText);
        }
      }

      if (rawText) governanceStore.recordUsage({ actorUserId: userId, context: 'study_material_generation', provider: providerUsed, model: providerUsed === 'gemini' ? 'gemini-3.5-flash-lite' : 'mistral-medium-3.5', estimatedInputTokens, estimatedOutputTokens: Math.ceil(rawText.length / 4), estimatedCostUsd: Number(((estimatedInputTokens * 0.000002) + (Math.ceil(rawText.length / 4) * 0.000006)).toFixed(6)) });

      if (rawOutput) {
        validatedFlashcards = validateAiFlashcards(rawOutput.flashcards);
        validatedQuestions = validateAiQuestions(rawOutput.questions);
        if (validatedFlashcards?.some((item) => !validatedCitationIds(item.citationIds, allowedCitationIds))) validatedFlashcards = null;
        if (validatedQuestions?.some((item) => !validatedCitationIds(item.citationIds, allowedCitationIds))) validatedQuestions = null;
        if (validatedFlashcards || validatedQuestions) {
          job.grounding.provider = gemini ? 'gemini' : 'mistral';
        }
      }
    }
  } catch (aiErr) {
    console.warn('AI Generation model call failed, using curriculum grounding fallback:', aiErr);
  }

  // 1. Generate Flashcards if requested
  if (request.generateType === 'flashcards' || request.generateType === 'both') {
    const deck: FlashcardDeck = {
      id: `deck_gen_${jobId}`,
      moduleId: mod.id,
      title: `${mod.title} - AI Generated Flashcards (Draft)`,
      description: `Auto-generated draft deck from module approved content. Requires educator review before enabling.`,
      topicId: mod.topicId || 'cell_biology',
      subtopic: mod.subtopic,
      difficulty: request.difficulty || 'Mixed',
      status: 'draft',
      cardCount: 0,
      createdUserId: userId,
      ownerType: mod.ownerType,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    studyStore.createDeck(deck);
    job.generatedDeck = deck;

    const cards: Flashcard[] = [];
    for (let i = 0; i < count; i++) {
      const factIndex = i % keyFacts.length;
      const fact = keyFacts[factIndex];
      const aiCard = validatedFlashcards ? validatedFlashcards[i % validatedFlashcards.length] : null;
      const evidenceItem = evidence[factIndex % evidence.length];
      const citationIds = validatedCitationIds(aiCard?.citationIds, allowedCitationIds) || [evidenceItem.citationId];

      const card: Flashcard = {
        id: `card_gen_${jobId}_${i + 1}`,
        moduleId: mod.id,
        deckId: deck.id,
        front: aiCard?.front || `Using the approved source, explain this ${mod.subtopic || mod.title} concept: “${fact.slice(0, 180)}${fact.length > 180 ? '…' : ''}”`,
        back: aiCard?.back || fact,
        hint: aiCard?.hint,
        explanation: aiCard?.explanation || `Evidence: [${evidenceItem.citationId}]`,
        topicId: mod.topicId || 'cell_biology',
        subtopic: mod.subtopic,
        difficulty: request.difficulty || 'Mixed',
        tags: ['ai_generated', 'draft', mod.subtopic || 'cell_biology'],
        sourceReferences: evidenceReferences(evidence, citationIds),
        status: 'draft',
        orderIndex: i,
        createdUserId: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      studyStore.createFlashcard(card);
      cards.push(card);
    }
    job.generatedFlashcards = cards;
  }

  // 2. Generate Quizzes if requested
  if (request.generateType === 'quiz' || request.generateType === 'both') {
    const quiz: Quiz = {
      id: `quiz_gen_${jobId}`,
      moduleId: mod.id,
      title: `${mod.title} - AI Generated Assessment (Draft)`,
      description: `Draft assessment generated from module approved objectives. Requires educator review before enabling.`,
      config: {
        title: `${mod.title} Assessment`,
        instructions: `Answer all questions carefully. Review draft questions before enabling.`,
        questionCount: count,
        difficulty: request.difficulty || 'Mixed',
        mode: 'practice',
        randomizeQuestionOrder: false,
        randomizeOptionOrder: true,
        allowHints: true,
        feedbackMode: 'immediate',
        passingScorePercentage: 70,
        allowResume: true,
      },
      status: 'draft',
      questionCount: count,
      totalMarks: count * 2,
      createdUserId: userId,
      ownerType: mod.ownerType,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    studyStore.createQuiz(quiz);
    job.generatedQuiz = quiz;

    const questions: QuizQuestion[] = [];
    for (let i = 0; i < count; i++) {
      const qType: QuizQuestionType = request.questionTypes && request.questionTypes.length > 0
        ? request.questionTypes[i % request.questionTypes.length]
        : (['multiple_choice', 'true_false', 'fill_in_the_blank', 'short_answer', 'calculation'] as const)[i % 5];

      const fact = keyFacts[i % keyFacts.length];
      const aiQ = validatedQuestions ? validatedQuestions[i % validatedQuestions.length] : null;
      const evidenceItem = evidence[i % evidence.length];
      const citationIds = validatedCitationIds(aiQ?.citationIds, allowedCitationIds) || [evidenceItem.citationId];
      const effectiveType: QuizQuestionType = aiQ?.type || 'short_answer';

      const q: QuizQuestion = {
        id: `q_gen_${jobId}_${i + 1}`,
        quizId: quiz.id,
        moduleId: mod.id,
        type: effectiveType,
        prompt: aiQ?.prompt || `Using the approved evidence, explain the biological idea described in: “${fact.slice(0, 220)}${fact.length > 220 ? '…' : ''}”`,
        options:
          aiQ?.options
            ? aiQ.options
            : undefined,
        correctAnswer: aiQ?.correctAnswer,
        calculationSpec: aiQ?.calculationSpec,
        orderingSequence: aiQ?.orderingSequence,
        matchingPairs: aiQ?.matchingPairs,
        explanation: aiQ?.explanation || `Model evidence: ${fact}`,
        hint: aiQ?.hint,
        marks: aiQ?.marks || 2,
        difficulty: request.difficulty || 'Mixed',
        topicId: mod.topicId || 'cell_biology',
        subtopic: mod.subtopic,
        expectedKeywords: aiQ?.expectedKeywords || extractKeywords(fact),
        examinerTip: alerts.length ? alerts[i % alerts.length] : undefined,
        sourceReferences: evidenceReferences(evidence, citationIds),
        status: 'draft',
        orderIndex: i,
        createdUserId: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      studyStore.createQuestion(q);
      questions.push(q);
    }
    job.generatedQuestions = questions;
  }

  job.status = 'completed';
  job.grounding.validated = [...job.generatedFlashcards, ...job.generatedQuestions]
    .every((item) => item.sourceReferences?.some((reference) => reference.type === 'trusted_knowledge' && allowedCitationIds.has(reference.citationId || '')));
  job.completedAt = new Date().toISOString();
  studyStore.generationJobs.set(job.id, job);
  studyStore.triggerPersist();
  return job;
}
