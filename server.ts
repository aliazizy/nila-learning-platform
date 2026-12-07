import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { authRouter, authenticateSession, requireAuth } from './src/server/auth/authRouter';
import { userStore } from './src/server/auth/userStore';
import { sanitizePiiForAi, generateSecureToken } from './src/server/auth/cryptoUtils';
import { canAccessLearnerProfile } from './src/server/auth/authorization';
import { knowledgeStore } from './src/server/knowledge/knowledgeStore';
import { knowledgeRouter } from './src/server/knowledge/knowledgeRouter';
import {
  formatKnowledgeEvidence,
  searchApprovedKnowledge,
  validateKnowledgeCitations,
} from './src/server/knowledge/knowledgeRetrieval';
import { recordKnowledgeRetrievalAudit } from './src/server/knowledge/knowledgeEvaluation';
import { governanceStore } from './src/server/governance/governanceStore';

// Vite loads `.env.local` automatically, but this standalone Express process
// does not. Load it first for localhost while preserving real environment
// variables supplied by Azure in production.
dotenv.config({ path: '.env.local' });
dotenv.config();

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

const GEMINI_TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.7-flash'];
const MISTRAL_MODELS = ['mistral-medium-3.5', 'mistral-medium-2505', 'mistral-medium-latest', 'mistral-large-latest', 'mistral-small-latest'];
const OLLAMA_DEFAULT_MODEL = 'gemma3';
const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');

interface AiGenerationOptions {
  provider?: 'mistral' | 'gemini' | 'ollama' | string;
  model?: string;
  systemPrompt?: string;
  prompt: string;
  isJson?: boolean;
  jsonSchema?: any;
  temperature?: number;
  actorUserId?: string;
  context?: string;
}

async function generateWithMistral(options: {
  model?: string;
  systemPrompt?: string;
  prompt: string;
  isJson?: boolean;
  temperature?: number;
}): Promise<string> {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) {
    throw new Error('MISTRAL_API_KEY is not configured');
  }

  const requestedModel = options.model || 'mistral-medium-3.5';
  const modelsToTry = [
    requestedModel,
    ...MISTRAL_MODELS.filter((m) => m !== requestedModel),
  ];

  let lastError: any = null;

  for (const targetModel of modelsToTry) {
    try {
      const messages: any[] = [];
      if (options.systemPrompt) {
        messages.push({ role: 'system', content: options.systemPrompt });
      }
      messages.push({ role: 'user', content: options.prompt });

      const requestBody: any = {
        model: targetModel,
        messages,
        temperature: options.temperature ?? 0.7,
      };

      if (options.isJson) {
        requestBody.response_format = { type: 'json_object' };
      }

      const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Mistral API returned ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const text = data.choices?.[0]?.message?.content || '';
      if (!text) {
        throw new Error(`Empty content returned by Mistral model ${targetModel}`);
      }

      return text;
    } catch (err: any) {
      lastError = err;
      console.warn(`Mistral attempt with ${targetModel} failed:`, err?.message || err);
    }
  }

  throw lastError;
}

async function generateWithGemini(options: {
  model?: string;
  systemPrompt?: string;
  prompt: string;
  isJson?: boolean;
  jsonSchema?: any;
  temperature?: number;
}): Promise<string> {
  const client = getGeminiClient();
  if (!client) {
    throw new Error('Gemini API is not configured');
  }

  const requestedModel = options.model && options.model.startsWith('gemini') ? options.model : 'gemini-3.5-flash-lite';
  const modelsToTry = [
    requestedModel,
    ...GEMINI_TEXT_MODELS.filter((m) => m !== requestedModel),
  ];

  const fullPrompt = options.systemPrompt
    ? `${options.systemPrompt}\n\n${options.prompt}`
    : options.prompt;

  let lastError: any = null;

  for (const targetModel of modelsToTry) {
    try {
      const config: any = {
        temperature: options.temperature ?? 0.7,
      };

      if (options.isJson) {
        config.responseMimeType = 'application/json';
        if (options.jsonSchema) {
          config.responseSchema = options.jsonSchema;
        }
      }

      const response = await client.models.generateContent({
        model: targetModel,
        contents: fullPrompt,
        config,
      });

      const text = response.text || '';
      if (!text) {
        throw new Error(`Empty content returned by Gemini model ${targetModel}`);
      }

      return text;
    } catch (err: any) {
      lastError = err;
      console.warn(`Gemini attempt with ${targetModel} failed:`, err?.message || err);
    }
  }

  throw lastError;
}

async function generateWithOllama(options: {
  model?: string;
  systemPrompt?: string;
  prompt: string;
  isJson?: boolean;
  temperature?: number;
}): Promise<string> {
  const messages: Array<{ role: 'system' | 'user'; content: string }> = [];
  if (options.systemPrompt) messages.push({ role: 'system', content: options.systemPrompt });
  messages.push({ role: 'user', content: options.prompt });

  const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: options.model || OLLAMA_DEFAULT_MODEL,
      messages,
      stream: false,
      ...(options.isJson ? { format: 'json' } : {}),
      options: { temperature: options.temperature ?? 0.7 },
    }),
    signal: AbortSignal.timeout(120000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Ollama returned ${response.status}: ${errorText}`);
  }

  const data: any = await response.json();
  const text = data.message?.content?.trim() || '';
  if (!text) throw new Error(`Empty content returned by Ollama model ${options.model || OLLAMA_DEFAULT_MODEL}`);
  return text;
}

async function generateAiResponse(options: AiGenerationOptions): Promise<{ text: string; providerUsed: 'mistral' | 'gemini' | 'ollama'; modelUsed: string }> {
  const estimatedInputTokens = Math.max(1, Math.ceil(`${options.systemPrompt || ''}\n${options.prompt}`.length / 4));
  const estimatedRequestCost = (estimatedInputTokens * 0.000002) + (1500 * 0.000006);
  governanceStore.assertBudget(estimatedRequestCost);
  const finalize = (text: string, providerUsed: 'mistral' | 'gemini' | 'ollama', modelUsed: string) => {
    const estimatedOutputTokens = Math.max(1, Math.ceil(text.length / 4));
    const cost = providerUsed === 'ollama' ? 0 : Number(((estimatedInputTokens * 0.000002) + (estimatedOutputTokens * 0.000006)).toFixed(6));
    governanceStore.recordUsage({ actorUserId: options.actorUserId || 'system', context: options.context || 'unspecified', provider: providerUsed, model: modelUsed, estimatedInputTokens, estimatedOutputTokens, estimatedCostUsd: cost });
    return { text, providerUsed, modelUsed };
  };
  const preferredProvider = options.provider === 'ollama'
    ? 'ollama'
    : options.provider === 'gemini'
      ? 'gemini'
      : 'mistral';

  // 1. Try Preferred Provider
  if (preferredProvider === 'ollama') {
    try {
      const text = await generateWithOllama(options);
      return finalize(text, 'ollama', options.model || OLLAMA_DEFAULT_MODEL);
    } catch (ollamaErr) {
      console.warn('Ollama primary attempt failed, trying Gemini fallback:', ollamaErr);
    }
  } else if (preferredProvider === 'mistral' && process.env.MISTRAL_API_KEY) {
    try {
      const text = await generateWithMistral(options);
      return finalize(text, 'mistral', options.model || 'mistral-medium-3.5');
    } catch (mistralErr) {
      console.warn('Mistral primary attempt failed, trying Gemini fallback:', mistralErr);
    }
  } else if (preferredProvider === 'gemini' && getGeminiClient()) {
    try {
      const text = await generateWithGemini(options);
      return finalize(text, 'gemini', options.model || 'gemini-3.5-flash-lite');
    } catch (geminiErr) {
      console.warn('Gemini primary attempt failed, trying Mistral fallback:', geminiErr);
    }
  }

  // 2. Cross-Provider Fallback
  if (preferredProvider === 'ollama' && getGeminiClient()) {
    const text = await generateWithGemini({ ...options, model: 'gemini-3.5-flash-lite' });
    return finalize(text, 'gemini', 'gemini-3.5-flash-lite');
  } else if (preferredProvider === 'mistral' && getGeminiClient()) {
    const text = await generateWithGemini(options);
    return finalize(text, 'gemini', 'gemini-3.5-flash-lite');
  } else if (preferredProvider === 'gemini' && process.env.MISTRAL_API_KEY) {
    const text = await generateWithMistral(options);
    return finalize(text, 'mistral', 'mistral-medium-3.5');
  }

  throw new Error('No AI provider available. Start Ollama or configure a Gemini/Mistral API key.');
}

import { publicRouter } from './src/server/public/publicRouter';
import { moduleStore } from './src/server/modules/moduleStore';
import { moduleRouter } from './src/server/modules/moduleRouter';
import { educatorStore } from './src/server/educators/educatorStore';
import { educatorRouter } from './src/server/educators/educatorRouter';
import { studyStore } from './src/server/study/studyStore';
import { studyRouter } from './src/server/study/studyRouter';
import { classroomStore } from './src/server/classroom/classroomStore';
import { classroomRouter } from './src/server/classroom/classroomRouter';
import { governanceRouter } from './src/server/governance/governanceRouter';

async function startServer() {
  // Initialize in-memory seed accounts (Pupil, Parent, Educator, Admin)
  await userStore.initializeSeedData();
  await moduleStore.initializeSeedData();
  await educatorStore.initializeSeedData();
  await studyStore.initializeSeedData();
  await knowledgeStore.initialize();
  await classroomStore.initialize();
  await governanceStore.initialize();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());
  app.use(authenticateSession);

  // Mount Public, Auth, Module, Educator & Study Management Endpoints
  app.use('/api/public', publicRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1', authRouter);
  app.use('/api/v1', moduleRouter);
  app.use('/api/v1', educatorRouter);
  app.use('/api/v1', studyRouter);
  app.use('/api/v1', knowledgeRouter);
  app.use('/api/v1', classroomRouter);
  app.use('/api/v1', governanceRouter);

  // Rate limiting map for AI endpoints (IP + sliding minute window)
  const aiRateLimitMap = new Map<string, { count: number; resetTime: number }>();
  const aiRateLimiter = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const clientKey = String(req.ip || 'unknown');
    const now = Date.now();
    const limitRecord = aiRateLimitMap.get(clientKey);

    if (!limitRecord || now > limitRecord.resetTime) {
      aiRateLimitMap.set(clientKey, { count: 1, resetTime: now + 60000 });
      return next();
    }

    if (limitRecord.count >= 60) {
      return res.status(429).json({ error: 'Rate limit exceeded for AI tutor requests. Please wait a moment before sending further queries.' });
    }

    limitRecord.count += 1;
    next();
  };

  app.use('/api/tutor', aiRateLimiter);

  // Health check
  app.get('/api/health', (req, res) => {
    const hasGemini = Boolean(process.env.GEMINI_API_KEY);
    const hasMistral = Boolean(process.env.MISTRAL_API_KEY);
    res.json({
      status: 'ok',
      service: 'Nila AI Tutor API',
      hasGemini,
      hasMistral,
      availableProviders: [
        ...(hasMistral ? ['mistral'] : []),
        ...(hasGemini ? ['gemini'] : [])
      ],
      defaultProvider: hasMistral ? 'mistral' : (hasGemini ? 'gemini' : 'offline')
    });
  });

  let ttsQuotaExceededUntil = 0;

  // Gemini narrator endpoint. The API key remains server-side and the browser
  // receives a standard WAV file that can be played by HTMLAudioElement.
  app.post('/api/tutor/speech', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const allowedVoices = new Set(['Achird', 'Sulafat', 'Leda']);
    const voiceName = allowedVoices.has(req.body?.voiceName) ? req.body.voiceName : 'Achird';

    if (!text) {
      return res.status(400).json({ error: 'Missing speech text' });
    }
    if (text.length > 5000) {
      return res.status(400).json({ error: 'Speech text exceeds 5000 characters' });
    }

    if (Date.now() < ttsQuotaExceededUntil) {
      return res.status(429).json({ error: 'Gemini speech quota cooldown active, using browser voice' });
    }

    const client = getGeminiClient();
    if (!client) {
      return res.status(503).json({ error: 'Gemini speech is not configured' });
    }

    const ttsModels = ['gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview'];
    let lastError: any = null;

    for (const model of ttsModels) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: `Speak the lesson text below exactly as written. Use a warm, clear British GCSE science tutor voice for students aged 14 to 16. Be encouraging and intellectually engaging, never childish or theatrical. Use a moderate pace, briefly emphasise scientific terminology, and pause naturally before questions.\n\nLESSON TEXT:\n${text}`,
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              languageCode: 'en-GB',
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });

        const audioPart = response.candidates?.[0]?.content?.parts?.find((part: any) => part.inlineData?.data);
        if (!audioPart?.inlineData?.data) {
          throw new Error(`Model ${model} returned no audio data`);
        }

        const pcm = Buffer.from(audioPart.inlineData.data, 'base64');
        const mimeType = audioPart.inlineData.mimeType || '';
        const sampleRate = Number(mimeType.match(/rate=(\d+)/)?.[1]) || 24000;
        const wav = pcmToWav(pcm, sampleRate);

        res.setHeader('Cache-Control', 'no-store');
        return res.type('audio/wav').send(wav);
      } catch (err: any) {
        lastError = err;
        const errMsg = err?.message || String(err);
        if (errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')) {
          ttsQuotaExceededUntil = Date.now() + 60000; // 60s cooldown
        }
      }
    }

    res.status(429).json({ error: 'Gemini speech quota reached, using browser voice' });
  });

  // Socratic Chat Endpoint
  app.post('/api/tutor/chat', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), async (req, res) => {
    const user = (req as any).user;
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : req.body?.history;
    const messages = Array.isArray(rawMessages) ? rawMessages : [];
    const {
      topicTitle,
      topicId,
      subtopicId,
      learnerProfileId,
      examBoard = 'AQA',
      tier = 'Higher',
      studentContext = req.body?.studentProfile,
      aiProvider = req.body?.aiProvider || studentContext?.aiProvider || 'mistral',
      aiModel = req.body?.aiModel || studentContext?.aiModel || 'mistral-medium-3.5',
    } = req.body || {};
    const priorTutorTurns = messages.filter(
      (message: any) => message?.role !== 'user' && typeof message?.content === 'string'
    ).length;
    const isContinuingConversation = priorTutorTurns > 0;
    const explicitMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const latestUserMessage = explicitMessage || [...messages].reverse().find((message: any) => message?.role === 'user' && typeof message?.content === 'string')?.content || '';
    const sanitizedKnowledgeQuery = sanitizePiiForAi(latestUserMessage);
    governanceStore.scanSafeguarding({ actorUserId: user.id, learnerProfileId: req.body?.learnerProfileId, route: '/api/tutor/chat', text: latestUserMessage });
    const knowledgeFilters = {
      examBoard,
      tier,
      topicId,
      limit: 6,
    };
    const evidence = latestUserMessage ? searchApprovedKnowledge(sanitizedKnowledgeQuery, knowledgeFilters) : [];
    if (latestUserMessage) {
      recordKnowledgeRetrievalAudit({
        actorUserId: user.id,
        context: 'pupil_tutor',
        query: sanitizedKnowledgeQuery,
        filters: knowledgeFilters,
        results: evidence,
      });
    }
    const evidencePrompt = evidence.length > 0
      ? `\n\nTRUSTED KNOWLEDGE EVIDENCE:\n${formatKnowledgeEvidence(evidence)}\n\nGROUNDING RULES:\n- Use only the trusted evidence above for factual Biology claims.\n- Cite supporting claims inline with the exact passage ID, for example [${evidence[0].citationId}].\n- Never invent a citation.\n- If the evidence does not support the requested fact, say that the approved source library does not contain enough evidence.\n- You may still ask a non-factual Socratic diagnostic question without a citation.`
      : `\n\nTRUSTED KNOWLEDGE STATUS:\nNo sufficiently relevant approved source passage was retrieved. Ask a brief diagnostic question, but do not present new factual Biology claims as verified curriculum content.`;

    const systemPrompt = `You are Nila, an elite personal AI tutor specializing in UK GCSE Biology for ${examBoard} (${tier} tier).
Your core mission is to take a student from "I don't understand this" to genuinely exam-ready through the elite teaching loop:
DIAGNOSE -> TEACH -> QUESTION -> MARK -> IDENTIFY MISCONCEPTION -> REMEDIATE -> RE-TEST -> TRACK MASTERY.

PEDAGOGICAL DIRECTIVES:
1. NEVER simply give a textbook paragraph answer to "What is X?" or "Explain Y".
2. ALWAYS ask a quick Socratic diagnostic question first to reveal what the student already knows and pinpoint their misconception.
   (Example: If asked "I don't understand osmosis", reply: "Before I explain it, let's see what you already know: what do you think happens to the mass of a plant potato cell placed in a concentrated sugar solution, and why?")
3. Once the student answers, identify the exact GCSE misconception (e.g., confusing water movement with sugar movement, saying enzymes 'die' instead of 'denature', saying mitochondria 'create' energy instead of 'release energy from respiration').
4. Deliver the smallest high-impact teaching intervention using official ${examBoard} specification terminology.
5. Immediately follow up with a Socratic check or a real 2-4 mark GCSE exam question.
6. When students show mastery, praise specific correct GCSE terminology (e.g., "Excellent use of 'partially permeable membrane' and 'energy released from respiration'").
7. Tone: Warm, encouraging, intellectually rigorous, examiner-sharp.

CONVERSATION CONTINUITY — STRICT:
- The application has already introduced you to the student.
- ${isContinuingConversation ? 'This is an ongoing conversation. Continue directly from the student’s latest message.' : 'This is the first tutor turn; one brief greeting is allowed.'}
- On an ongoing conversation, NEVER say "Hello", "Hi", "Welcome", "I am Nila", describe yourself, restate the Grade 8/9 goal, or announce the exam board/topic again.
- Do not restart the lesson, repeat an earlier diagnostic, or ask what the student wants to study when they have already told you.
- Respond to the latest student message in context, give the next smallest useful teaching step, then ask exactly one focused follow-up question.
- Keep each turn concise: normally 2–4 short paragraphs.

Current Topic Focus: ${topicTitle || 'General GCSE Biology'}
Subtopic Focus: ${subtopicId || 'Not specified'}
Student Profile: Target Grade ${studentContext?.targetGrade || 8}, Current Estimate Grade ${studentContext?.currentGradeEstimate || 6}. Weaknesses: ${studentContext?.weaknesses?.join(', ') || 'Application questions, calculation units'}.${evidencePrompt}`;

    try {
      // Format conversation history with PII sanitisation (UK GDPR Compliance)
      const formattedHistory = messages
        .filter((m: any) => m && typeof m.content === 'string')
        .map((m: any) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${sanitizePiiForAi(m.content)}`)
        .join('\n\n');
      const prompt = `CONVERSATION HISTORY:\n${formattedHistory}\n\nThis is ${isContinuingConversation ? 'a continuation, not a new introduction' : 'the opening tutor turn'}. Respond only to the latest Student message and follow the conversation-continuity rules.`;

      const result = await generateAiResponse({
        provider: aiProvider,
        model: aiModel,
        systemPrompt,
        prompt,
        temperature: 0.7,
        actorUserId: user.id,
        context: 'tutor_chat',
      });

      const reply = isContinuingConversation
        ? stripRepeatedTutorIntroduction(result.text)
        : result.text;
      const citationValidation = validateKnowledgeCitations(reply, evidence);
      if (!citationValidation.valid) {
        return res.status(502).json({
          error: 'Tutor response failed trusted citation validation',
          invalidCitationIds: citationValidation.invalidIds,
        });
      }

      res.json({
        reply,
        stage: 'socratic',
        provider: result.providerUsed,
        model: result.modelUsed,
        grounding: {
          grounded: evidence.length > 0,
          citationsValid: citationValidation.valid,
          citedIds: citationValidation.citedIds,
          evidence: evidence.map(({ passage, score, ...citation }) => citation),
        },
      });
    } catch (err: any) {
      console.error('Error in /api/tutor/chat:', err);
      res.json({
        reply: evidence.length > 0
          ? 'I found approved evidence for this topic, but the tutor service is temporarily unavailable. Please try again so I can explain it with verified citations.'
          : `I cannot verify that from the approved ${examBoard} source library yet. Before we continue, what do you already understand about ${topicTitle || subtopicId || 'this Biology topic'}?`,
        stage: 'socratic',
        note: 'Trusted offline mode active',
        grounding: { grounded: evidence.length > 0, citationsValid: true, citedIds: [], evidence: [] },
      });
    }
  });

  // Grounded short-lesson planner for the interactive classroom blackboard.
  app.post('/api/tutor/lesson-plan', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), async (req, res) => {
    const user = (req as any).user;
    const {
      topicId,
      subtopicId,
      learnerProfileId,
      topicTitle = 'GCSE Biology',
      subtopicTitle = topicTitle,
      examBoard = 'AQA',
      tier = 'Higher',
      durationMinutes = 12,
      targetGrade = 8,
      currentGradeEstimate = 6,
      topicMastery,
      activeMisconceptions = [],
      aiProvider = 'mistral',
      aiModel = 'mistral-medium-3.5',
    } = req.body || {};
    const duration = Math.max(5, Math.min(Number(durationMinutes) || 12, 20));
    if (!learnerProfileId || !canAccessLearnerProfile(user, String(learnerProfileId))) {
      return res.status(403).json({ error: 'A permitted learner profile is required to create a classroom session.' });
    }
    const existingSession = classroomStore.forLearner(String(learnerProfileId)).find((item) => item.status === 'active' || item.status === 'paused');
    if (existingSession) {
      return res.status(409).json({ error: 'This learner already has an unfinished classroom session.', session: existingSession });
    }
    const query = sanitizePiiForAi(
      `Teach a short adaptive lesson about ${subtopicTitle}. Include key concepts, a misconception check, an application question and exam terminology.`,
    );
    const filters = { examBoard, tier, topicId, limit: 8 };
    const evidence = searchApprovedKnowledge(query, filters);
    recordKnowledgeRetrievalAudit({
      actorUserId: user.id,
      context: 'pupil_tutor',
      query,
      filters,
      results: evidence,
    });

    if (evidence.length === 0) {
      return res.status(409).json({
        error: 'No approved knowledge evidence is available for this lesson. Approve and map a relevant source before generating it.',
        grounding: { grounded: false, evidence: [] },
      });
    }

    const allowedCitationIds = new Set(evidence.map((item) => item.citationId));
    const validTypes = ['diagnostic', 'teach', 'guided_practice', 'exit_check'];
    const baseMinutes = Math.floor(duration / validTypes.length);
    const minuteAllocation = validTypes.map((_, index) => baseMinutes + (index < duration % validTypes.length ? 1 : 0));
    const schema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        objective: { type: Type.STRING },
        steps: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING },
              title: { type: Type.STRING },
              minutes: { type: Type.INTEGER },
              boardHeading: { type: Type.STRING },
              boardPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              tutorPrompt: { type: Type.STRING },
              checkQuestion: { type: Type.STRING },
              evidenceCitationIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['type', 'title', 'minutes', 'boardHeading', 'boardPoints', 'tutorPrompt', 'checkQuestion', 'evidenceCitationIds'],
          },
        },
      },
      required: ['title', 'objective', 'steps'],
    };

    const lessonContract = `Return exactly one JSON object and no markdown. It must follow this shape:
{"title":"string","objective":"string","steps":[
{"type":"diagnostic","title":"string","minutes":${minuteAllocation[0]},"boardHeading":"string","boardPoints":["1 to 4 strings"],"tutorPrompt":"string","checkQuestion":"string","evidenceCitationIds":["one or more allowed IDs"]},
{"type":"teach","title":"string","minutes":${minuteAllocation[1]},"boardHeading":"string","boardPoints":["1 to 4 strings"],"tutorPrompt":"string","checkQuestion":"string","evidenceCitationIds":["one or more allowed IDs"]},
{"type":"guided_practice","title":"string","minutes":${minuteAllocation[2]},"boardHeading":"string","boardPoints":["1 to 4 strings"],"tutorPrompt":"string","checkQuestion":"string","evidenceCitationIds":["one or more allowed IDs"]},
{"type":"exit_check","title":"string","minutes":${minuteAllocation[3]},"boardHeading":"string","boardPoints":["1 to 4 strings"],"tutorPrompt":"string","checkQuestion":"string","evidenceCitationIds":["one or more allowed IDs"]}
]}
The only allowed evidenceCitationIds are: ${Array.from(allowedCitationIds).join(', ')}. Store IDs without square brackets. Do not add fields or omit fields.`;

    const validateLessonCandidate = (parsed: any): string[] => {
      const errors: string[] = [];
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) errors.push('root must be an object');
      if (typeof parsed?.title !== 'string' || !parsed.title.trim()) errors.push('title must be a non-empty string');
      if (typeof parsed?.objective !== 'string' || !parsed.objective.trim()) errors.push('objective must be a non-empty string');
      const steps = Array.isArray(parsed?.steps) ? parsed.steps : [];
      if (steps.length !== 4) errors.push('steps must contain exactly four items');
      steps.forEach((step: any, index: number) => {
        if (step?.type !== validTypes[index]) errors.push(`step ${index + 1} type must be ${validTypes[index]}`);
        if (typeof step?.title !== 'string' || !step.title.trim()) errors.push(`step ${index + 1} title is invalid`);
        if (Number(step?.minutes) !== minuteAllocation[index]) errors.push(`step ${index + 1} minutes must be ${minuteAllocation[index]}`);
        if (typeof step?.boardHeading !== 'string' || !step.boardHeading.trim()) errors.push(`step ${index + 1} boardHeading is invalid`);
        if (!Array.isArray(step?.boardPoints) || step.boardPoints.length < 1 || step.boardPoints.length > 4 || step.boardPoints.some((point: any) => typeof point !== 'string' || !point.trim())) errors.push(`step ${index + 1} boardPoints must contain 1 to 4 non-empty strings`);
        if (typeof step?.tutorPrompt !== 'string' || !step.tutorPrompt.trim()) errors.push(`step ${index + 1} tutorPrompt is invalid`);
        if (typeof step?.checkQuestion !== 'string' || !step.checkQuestion.trim()) errors.push(`step ${index + 1} checkQuestion is invalid`);
        if (!Array.isArray(step?.evidenceCitationIds) || step.evidenceCitationIds.length === 0 || step.evidenceCitationIds.some((id: any) => typeof id !== 'string' || !allowedCitationIds.has(id))) errors.push(`step ${index + 1} contains missing or unapproved citation IDs`);
      });
      return errors;
    };

    try {
      const basePrompt = `Create a ${duration}-minute lesson for "${subtopicTitle}" at target grade ${targetGrade}.
Learner estimate: grade ${currentGradeEstimate}. Topic mastery: ${Number.isFinite(Number(topicMastery)) ? `${Number(topicMastery)}%` : 'not yet measured'}. Active misconception IDs: ${Array.isArray(activeMisconceptions) && activeMisconceptions.length ? activeMisconceptions.slice(0, 5).join(', ') : 'none recorded'}.
Adapt the diagnostic and guided practice to this gap without exposing private profile information.
Each step must contain a compact blackboard heading, no more than 4 board points, a spoken tutor prompt, one check question, and at least one exact evidence citation ID.
Do not include answers in check questions.

${lessonContract}

APPROVED EVIDENCE:
${formatKnowledgeEvidence(evidence)}`;
      let result: Awaited<ReturnType<typeof generateAiResponse>> | null = null;
      let parsed: any = null;
      let validationErrors: string[] = [];
      for (let attempt = 0; attempt < 2; attempt += 1) {
        result = await generateAiResponse({
        provider: aiProvider,
        model: aiModel,
        isJson: true,
        jsonSchema: schema,
        temperature: 0.25,
        actorUserId: user.id,
        context: 'lesson_plan',
        systemPrompt: `You design concise, adaptive UK GCSE Biology lessons for ${examBoard} ${tier}. Use only supplied evidence for factual claims.`,
        prompt: attempt === 0 ? basePrompt : `${basePrompt}\n\nYour previous response was rejected for these reasons: ${validationErrors.join('; ')}. Return a new complete JSON object that fixes every issue.`,
        });
        try {
          parsed = JSON.parse(result.text);
          validationErrors = validateLessonCandidate(parsed);
        } catch {
          validationErrors = ['response was not valid JSON'];
        }
        if (validationErrors.length === 0) break;
      }
      if (!result || validationErrors.length > 0) {
        throw new Error(`AI lesson plan failed runtime validation: ${validationErrors.join('; ')}`);
      }
      const steps = Array.isArray(parsed?.steps) ? parsed.steps : [];

      const now = new Date().toISOString();
      const session = classroomStore.create({
        id: `cls_${Date.now()}_${generateSecureToken(4)}`,
        learnerProfileId: String(learnerProfileId),
        createdByUserId: user.id,
        topicId: String(topicId || ''),
        subtopicId: String(subtopicId || ''),
        title: parsed.title,
        objective: parsed.objective,
        durationMinutes: duration,
        steps,
        currentStepIndex: 0,
        status: 'active',
        answers: [],
        masteryBefore: Number.isFinite(Number(topicMastery)) ? Number(topicMastery) : 0,
        masteryAfter: Number.isFinite(Number(topicMastery)) ? Number(topicMastery) : 0,
        createdAt: now,
        updatedAt: now,
      });
      return res.json({
        plan: session,
        provider: result.providerUsed,
        model: result.modelUsed,
        grounding: {
          grounded: true,
          evidence: evidence.map(({ passage, score, ...citation }) => citation),
        },
      });
    } catch (error: any) {
      console.error('Error in /api/tutor/lesson-plan:', error);
      return res.status(502).json({ error: 'The generated lesson did not pass grounding and structure validation.' });
    }
  });

  // Exam Marking Engine Endpoint
  app.post('/api/tutor/mark', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), async (req, res) => {
    const user = (req as any).user;
    const { question, studentAnswer, examBoard = 'AQA', tier = 'Higher', aiProvider = 'mistral', aiModel = 'mistral-medium-3.5' } = req.body || {};

    if (!question || typeof studentAnswer !== 'string') {
      return res.status(400).json({ error: 'Missing question or studentAnswer' });
    }

    const expectedMaxMarks = Math.max(
      1,
      Number(question.marks) || (Array.isArray(question.markScheme) ? question.markScheme.length : 4)
    );
    const questionText = String(question.questionText || question.prompt || '');
    const markEvidenceQuery = `official mark scheme examiner guidance ${questionText}`;
    const markEvidenceFilters = {
      examBoard,
      tier,
      topicId: question.topicId,
      contentTypes: ['mark_scheme', 'examiner_report'] as const,
      limit: 8,
    };
    const markEvidence = searchApprovedKnowledge(markEvidenceQuery, markEvidenceFilters as any);
    recordKnowledgeRetrievalAudit({
      actorUserId: user.id,
      context: 'pupil_tutor',
      query: markEvidenceQuery,
      filters: markEvidenceFilters as any,
      results: markEvidence,
    });
    if (markEvidence.length === 0) {
      return res.status(409).json({
        error: 'No approved mark scheme or examiner-report evidence is available for this question. The answer was not marked.',
        grounding: { grounded: false, evidence: [] },
      });
    }
    const allowedMarkCitationIds = new Set(markEvidence.map((item) => item.citationId));

    try {
      const sanitizedAnswer = sanitizePiiForAi(studentAnswer);
      const markPrompt = `You are a strict Senior Chief Examiner marking a UK GCSE Biology exam for ${examBoard} (${tier} tier).
Question (${expectedMaxMarks} Marks, Command Word: "${question.commandWord || 'Explain'}"):
"${questionText}"

Context/Scenario (if any):
${question.contextData?.content || 'None'}

Approved Mark-Scheme Evidence:
${formatKnowledgeEvidence(markEvidence)}

Student's Answer:
"${sanitizedAnswer}"

INSTRUCTIONS:
1. Mark strictly according to the mark scheme points. Max marks: ${expectedMaxMarks}.
2. Command word check: If command is "Explain", ensure they gave causes/mechanisms, not just "Describe".
3. List awarded points with specific quotes/evidence from their answer.
4. List missing points and essential keywords they failed to include.
5. Provide actionable Examiner Feedback and an instant 1-sentence remediation check question to test the missing knowledge.
6. Use only the approved mark-scheme evidence and return the exact evidenceCitationIds supporting the decision.

You MUST return a valid JSON object with this exact structure:
{
  "score": number (0 to ${expectedMaxMarks}),
  "maxMarks": ${expectedMaxMarks},
  "awardedPoints": ["string of point awarded with checkmark context"],
  "missingPoints": ["string of specific missed mark scheme point with required keywords"],
  "examinerFeedback": "string with examiner commentary on command words and technique",
  "commandWordGuidance": "string explaining how to address the command word '${question.commandWord || 'Explain'}'",
  "evidenceCitationIds": ["KS-exact-approved-id"],
  "remediationQuestion": {
    "question": "string of 1 short focused question testing the biggest missing mark",
    "expectedTerm": "string of the exact key term needed"
  }
}`;

      const jsonSchema = {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          maxMarks: { type: Type.INTEGER },
          awardedPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          examinerFeedback: { type: Type.STRING },
          commandWordGuidance: { type: Type.STRING },
          evidenceCitationIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          remediationQuestion: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              expectedTerm: { type: Type.STRING }
            },
            required: ['question', 'expectedTerm']
          }
        },
        required: ['score', 'maxMarks', 'awardedPoints', 'missingPoints', 'examinerFeedback', 'commandWordGuidance', 'evidenceCitationIds']
      };

      const aiRes = await generateAiResponse({
        provider: aiProvider,
        model: aiModel,
        prompt: markPrompt,
        isJson: true,
        jsonSchema,
        temperature: 0.2,
      });

      const cleanedJsonText = aiRes.text.replace(/```json\n?|\n?```/g, '').trim();
      const jsonResult = JSON.parse(cleanedJsonText || '{}');
      const evidenceCitationIds = Array.isArray(jsonResult.evidenceCitationIds)
        ? Array.from(new Set(jsonResult.evidenceCitationIds.map(String))) as string[]
        : [];
      if (evidenceCitationIds.length === 0 || evidenceCitationIds.some((id) => !allowedMarkCitationIds.has(id))) {
        return res.status(502).json({ error: 'AI marking response failed approved-evidence citation validation' });
      }

      // Validate and clamp score and maxMarks to question's configured marks
      const rawScore = Number(jsonResult.score);
      const validatedScore = isNaN(rawScore) ? 0 : Math.min(Math.max(0, Math.round(rawScore)), expectedMaxMarks);

      const validatedAwardedPoints = Array.isArray(jsonResult.awardedPoints) && jsonResult.awardedPoints.length > 0
        ? jsonResult.awardedPoints.filter((p: any) => typeof p === 'string')
        : (validatedScore > 0 ? ['✓ Credit awarded for biological reasoning'] : ['✓ Attempted response']);

      const validatedMissingPoints = Array.isArray(jsonResult.missingPoints)
        ? jsonResult.missingPoints.filter((p: any) => typeof p === 'string')
        : [];

      const validatedFeedback = typeof jsonResult.examinerFeedback === 'string' && jsonResult.examinerFeedback.trim()
        ? jsonResult.examinerFeedback
        : `You scored ${validatedScore}/${expectedMaxMarks} marks.`;

      const validatedGuidance = typeof jsonResult.commandWordGuidance === 'string' && jsonResult.commandWordGuidance.trim()
        ? jsonResult.commandWordGuidance
        : `Pay close attention to the command word "${question.commandWord || 'Explain'}".`;

      let validatedRemediation = undefined;
      if (
        jsonResult.remediationQuestion &&
        typeof jsonResult.remediationQuestion.question === 'string' &&
        typeof jsonResult.remediationQuestion.expectedTerm === 'string'
      ) {
        validatedRemediation = {
          question: jsonResult.remediationQuestion.question,
          expectedTerm: jsonResult.remediationQuestion.expectedTerm
        };
      }

      return res.json({
        score: validatedScore,
        maxMarks: expectedMaxMarks,
        awardedPoints: validatedAwardedPoints,
        missingPoints: validatedMissingPoints,
        examinerFeedback: validatedFeedback,
        commandWordGuidance: validatedGuidance,
        remediationQuestion: validatedRemediation,
        provider: aiRes.providerUsed,
        model: aiRes.modelUsed,
        grounding: {
          grounded: true,
          citedIds: evidenceCitationIds,
          evidence: markEvidence.map(({ passage, rankingSignals, ...reference }) => ({ ...reference, excerpt: passage.slice(0, 500), rankingSignals })),
        },
      });
    } catch (err) {
      console.error('Grounded AI marking error:', err);
      return res.status(503).json({ error: 'Grounded marking is temporarily unavailable. No heuristic score was produced.' });
    }
  });

  // Diagnostic Question Generator Endpoint
  app.post('/api/tutor/diagnose', async (req, res) => {
    const { topicTitle, subtopicTitle, examBoard = 'AQA', aiProvider = 'mistral', aiModel = 'mistral-medium-3.5' } = req.body;

    try {
      const prompt = `Generate a GCSE Biology diagnostic question for ${examBoard} on the subtopic "${subtopicTitle || topicTitle}".
The question must NOT be a simple recall test; it must be designed to expose common GCSE misconceptions (e.g. active transport vs diffusion, osmosis water flow, respiration vs breathing, enzyme denaturation).
Return valid JSON with this format:
{
  "diagnosticQuestion": "string",
  "commonMisconception": "string",
  "expectedFaultyAnswer": "string",
  "correctScientificConcept": "string",
  "keyTerminology": ["term1", "term2"]
}`;

      const aiRes = await generateAiResponse({
        provider: aiProvider,
        model: aiModel,
        prompt,
        isJson: true,
        temperature: 0.7
      });

      const cleanedJsonText = aiRes.text.replace(/```json\n?|\n?```/g, '').trim();
      const data = JSON.parse(cleanedJsonText || '{}');
      return res.json(data);
    } catch (err) {
      console.error('Error generating diagnostic question:', err);
    }

    res.json({
      diagnosticQuestion: `Before we explore ${subtopicTitle || topicTitle}, explain in your own words what happens at a cellular level and what biological mechanism drives it.`,
      commonMisconception: 'Confusing passive physical processes with active metabolic requirements.',
      expectedFaultyAnswer: 'Giving a surface-level description without naming the organelle or transport mechanism.',
      correctScientificConcept: 'Requires specific cellular structures and energy/gradient conditions.',
      keyTerminology: ['concentration gradient', 'mitochondria', 'respiration']
    });
  });

  // Rescue Mode Revision Plan Endpoint
  app.post('/api/tutor/rescue-plan', async (req, res) => {
    const { examBoard = 'AQA', paper = 1, tier = 'Higher', hoursRemaining = 24, studentWeaknesses = [], aiProvider = 'mistral', aiModel = 'mistral-medium-3.5' } = req.body;

    try {
      const prompt = `Create a high-yield GCSE Biology emergency 24-hour Rescue Strategy for a student taking ${examBoard} Paper ${paper} (${tier} tier) with ${hoursRemaining} hours remaining.
Weaknesses: ${studentWeaknesses.join(', ') || 'Required practicals, 6-mark questions, calculations'}.

Identify the top 4 highest-probability topics, guaranteed easy-mark calculations, and 6-mark structures.
Return valid JSON with this format:
{
  "overallStrategy": "string",
  "estimatedMarkGain": "+12 to +18 Marks (Up to 2 Grade Boundaries)",
  "highYieldTopics": [
    {
      "title": "string",
      "marksPotential": "6-10 marks",
      "mustKnowKeywords": ["term1", "term2", "term3"],
      "examinerTrap": "string",
      "quickDrillPrompt": "string"
    }
  ],
  "requiredPracticalPriority": {
    "title": "string",
    "variables": "IV, DV, CV summary",
    "typicalExamQuestion": "string"
  },
  "essentialCalculation": {
    "formula": "string",
    "units": "string",
    "tip": "string"
  }
}`;

      const aiRes = await generateAiResponse({
        provider: aiProvider,
        model: aiModel,
        prompt,
        isJson: true,
        temperature: 0.7
      });

      const cleanedJsonText = aiRes.text.replace(/```json\n?|\n?```/g, '').trim();
      const data = JSON.parse(cleanedJsonText || '{}');
      return res.json(data);
    } catch (err) {
      console.error('Error generating rescue plan:', err);
    }

    // Default High-Yield Rescue Plan
    res.json({
      overallStrategy: `Focus 80% of your remaining time on the high-yield core: 1) Cell transport & Osmosis RP, 2) Photosynthesis & Light intensity (Inverse Square Law), 3) Enzymes lock-and-key & denaturation, and 4) Cardiovascular / CHD evaluations.`,
      estimatedMarkGain: '+14 to +20 Marks (approx 2 Grades)',
      highYieldTopics: [
        {
          title: paper === 1 ? 'Cell Transport & Osmosis' : 'Homeostasis & Blood Glucose',
          marksPotential: '8-12 marks',
          mustKnowKeywords: paper === 1 ? ['osmosis', 'partially permeable membrane', 'active transport', 'energy from respiration'] : ['insulin', 'glucagon', 'glycogen', 'pancreas', 'negative feedback'],
          examinerTrap: paper === 1 ? 'Saying sugar moves instead of water, or not mentioning "against concentration gradient".' : 'Confusing glucagon (hormone) with glycogen (storage molecule).',
          quickDrillPrompt: paper === 1 ? 'Explain why potato cylinders lose mass in 0.8 mol/dm³ sucrose solution.' : 'Describe what insulin causes liver and muscle cells to do.'
        },
        {
          title: paper === 1 ? 'Enzymes & Denaturation' : 'Genetic Crosses & Punnett Squares',
          marksPotential: '6-8 marks',
          mustKnowKeywords: paper === 1 ? ['active site', 'complementary', 'denatured', 'bonds break', 'substrate'] : ['allele', 'genotype', 'phenotype', 'heterozygous', 'homozygous recessive'],
          examinerTrap: paper === 1 ? 'Saying enzymes "die" or "melt" at high temperatures.' : 'Not stating the phenotype ratio clearly (e.g. 3 normal : 1 carrier).',
          quickDrillPrompt: paper === 1 ? 'Explain why amylase stops functioning at pH 3.' : 'Draw a genetic cross for two heterozygous cystic fibrosis carriers.'
        },
        {
          title: paper === 1 ? 'Photosynthesis Limiting Factors' : 'Natural Selection & Evolution',
          marksPotential: '6-9 marks',
          mustKnowKeywords: paper === 1 ? ['chlorophyll', 'endothermic', 'limiting factor', '1/d²', 'plateau'] : ['random mutation', 'variation', 'selection pressure', 'survive and reproduce', 'pass on allele'],
          examinerTrap: paper === 1 ? 'Not applying the Inverse Square Law (1/d²) when lamp distance doubles.' : 'Saying organisms "adapt because they need to".',
          quickDrillPrompt: paper === 1 ? 'Calculate how light intensity changes when lamp is moved from 10cm to 30cm.' : 'Explain the 4-step Darwinian model for antibiotic resistance.'
        }
      ],
      requiredPracticalPriority: {
        title: paper === 1 ? 'RP2: Osmosis in Potato Tissue' : 'RP7: Field Sampling with Quadrats & Transects',
        variables: paper === 1 ? 'IV: Sucrose concentration; DV: % Mass change; CV: Cylinder length, volume of liquid, time.' : 'IV: Distance along transect / random coordinates; DV: Plant count; CV: Quadrat area (0.25 m²).',
        typicalExamQuestion: paper === 1 ? 'Explain why percentage change in mass is used instead of raw change in mass.' : 'Describe how you ensure quadrat sampling is truly random without bias.'
      },
      essentialCalculation: {
        formula: paper === 1 ? 'Magnification = Image Size / Real Size (convert mm to µm by x1000)' : 'Population = (Total Area / Sampled Area) x Total Count',
        units: paper === 1 ? 'µm (micrometres) and mm' : 'Organisms / m²',
        tip: 'Always write down the formula, show every substitution step, and check your units.'
      }
    });
  });

  // API requests must never fall through to Vite's HTML application shell.
  app.use('/api', (req, res) => {
    res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, process.env.HOST || '127.0.0.1', () => {
    console.log(`Nila UK GCSE Biology AI Tutor running on http://${process.env.HOST || '127.0.0.1'}:${PORT}`);
  });
}

function stripRepeatedTutorIntroduction(text: string): string {
  const fallback = `Let's continue from your latest answer. Which part should we examine first?`;
  let cleaned = (text || '').trim();
  if (!cleaned) return fallback;

  const isIntroSentence = (sentence: string) => {
    const normalized = sentence
      .replace(/^(?:\s|\\|&(?:#x20|nbsp);|[#>*_~-])+/gi, '')
      .trim();

    if (/^(?:hello|hi|hey|welcome)\b/i.test(normalized)) return true;
    if (/^(?:i am|i'm)\s+nila\b/i.test(normalized)) return true;

    const repeatsGoal = /\bgrade\s*8\s*\/\s*9\b/i.test(normalized)
      || /\belite\s+gcse\s+biology\s+tutor\b/i.test(normalized)
      || /\baiming\s+(?:straight\s+)?for\b/i.test(normalized);
    const soundsLikePreamble = /\b(?:dive\s+(?:straight\s+)?in|lock\s+down|baseline|examiners?\s+(?:love|look\s+for)|simple\s+memorisation)\b/i.test(normalized);
    return repeatsGoal || soundsLikePreamble;
  };

  const sentences = cleaned.split(/(?<=[.!?])\s+/);
  while (sentences.length > 0 && isIntroSentence(sentences[0])) {
    sentences.shift();
  }
  cleaned = sentences.join(' ').replace(/^(?:\s|\\|&(?:#x20|nbsp);)+/gi, '').trim();

  const paragraphs = cleaned.split(/\n\s*\n/);
  while (paragraphs.length > 0 && isIntroSentence(paragraphs[0])) {
    paragraphs.shift();
  }

  return paragraphs.join('\n\n').trim() || fallback;
}

function generateFallbackChatReply(
  userInput: string,
  topicTitle?: string,
  examBoard = 'AQA',
  conversationContext = ''
): string {
  const lower = userInput.toLowerCase();
  const contextLower = conversationContext.toLowerCase();
  const isUnsure = /\b(i don'?t know|dont know|not sure|no idea|i have no clue|unsure)\b/.test(lower);

  if (lower.includes('cell structure') || contextLower.includes('cell structure')) {
    if (isUnsure) {
      return `No problem—let's build it from one simple distinction.

Both animal and plant cells contain a **nucleus**, **cytoplasm**, **cell membrane**, **mitochondria**, and **ribosomes**. Plant cells additionally have a **cell wall**, **chloroplasts**, and a **permanent vacuole**.

Quick check: which three structures are found in plant cells but not animal cells?`;
    }

    const mentionsPlantOnlyStructure = ['cell wall', 'chloroplast', 'vacuole'].some((term) => lower.includes(term));
    if (mentionsPlantOnlyStructure) {
      return `Good—you have identified a plant-cell structure. For all three marks, name **cell wall, chloroplasts, and permanent vacuole**.

Now go one step further: what is the function of chloroplasts, and which substance inside them absorbs light?`;
    }

    return `Let's make **cell structure** manageable with a diagnostic first.

Imagine an examiner shows you a plant cell and an animal cell. Which **three structures** could you label on the plant cell that would not appear on the animal cell?

Give any you know—even one is a useful start.`;
  }

  if (contextLower.includes('active transport') && isUnsure) {
    return `That is completely fine—this is where we teach.

**Active transport** moves substances from a **lower concentration to a higher concentration**, against the concentration gradient, using **energy released from respiration**.

Complete this sentence: active transport moves mineral ions from ___ concentration to ___ concentration using energy from ___.`;
  }

  if (lower.includes('osmosis') || lower.includes('potato') || lower.includes('water potential')) {
    return `Let's tackle **Osmosis** using the Socratic method for ${examBoard} GCSE! 

Before I give you the full mark-scheme breakdown, answer this diagnostic check:
👉 **"If a potato cylinder is placed in a concentrated 20% sucrose solution, what happens to its mass, and which specific molecules move across the membrane?"**

Give me your intuition first!`;
  }

  if (lower.includes('enzyme') || lower.includes('denature') || lower.includes('amylase') || lower.includes('lock and key')) {
    return `Great topic! **Enzymes** are one of the highest-yield areas on ${examBoard} Paper 1.

Before I explain:
👉 **"A student wrote: 'At 65°C, the enzyme dies because it gets too hot.' Why would an examiner award 0 marks for this sentence, and what biological term should they use instead?"**`;
  }

  if (lower.includes('photosynthesis') || lower.includes('plant') || lower.includes('light intensity') || lower.includes('limiting')) {
    return `Let's investigate **Photosynthesis & Bioenergetics**!

Here is your diagnostic probe:
👉 **"Where does the carbon in a plant's glucose actually come from? (From the soil, from water, or from the air?)"**

Tell me what you think, and let's build from there!`;
  }

  if (lower.includes('active transport') || lower.includes('diffusion')) {
    return `Active transport is tested in almost every GCSE Biology exam.

Let's check your foundation:
👉 **"If mineral ions are in lower concentration in the soil water than inside the root hair cell, how does the plant cell absorb them, and what does this process require from cellular respiration?"**`;
  }

  if (conversationContext.trim()) {
    return `Let's continue from what you just said and make the next step manageable.

Focus on one precise biological idea at a time and use the key scientific term in your answer.

**Which specific process, structure, or step is causing the difficulty?**`;
  }

  return `Welcome to your Socratic GCSE Biology coaching session for **${topicTitle || 'GCSE Biology'}** (${examBoard}).

To make sure you score Grade 8/9 in your exam, I don't just lecture—we diagnose and build mastery step by step.

👉 **Tell me: what do you currently understand about this topic, or what specific part feels tricky?**`;
}

function heuristicMarkAnswer(question: any, studentAnswer: string) {
  const text = (studentAnswer || '').toLowerCase();
  const markScheme = Array.isArray(question?.markScheme) ? question.markScheme : [];
  const maxMarks = Math.max(1, Number(question?.marks) || markScheme.length || 4);

  const awarded: string[] = [];
  const missing: string[] = [];

  for (const item of markScheme) {
    const pointText = typeof item === 'string' ? item : (item?.point || '');
    if (!pointText) continue;
    // Extract key words from point
    const words = pointText.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter((w: string) => w.length > 4);
    const matchCount = words.filter((w: string) => text.includes(w)).length;
    
    if (matchCount >= 2 || (words.length <= 2 && matchCount >= 1)) {
      awarded.push(`✓ Awarded: ${pointText}`);
    } else {
      missing.push(`✗ Missing: ${pointText}`);
    }
  }

  // Calculate score bounded by maxMarks
  let score = awarded.length;
  if (score > maxMarks) score = maxMarks;
  if (score === 0 && (studentAnswer || '').trim().length > 30) {
    score = 1; // Benefit of doubt for attempted answer
  }
  score = Math.min(Math.max(0, Math.round(score)), maxMarks);

  return {
    score,
    maxMarks,
    awardedPoints: awarded.length > 0 ? awarded : ['✓ Attempted answer with biological context'],
    missingPoints: missing.length > 0 ? missing : ['Include more precise GCSE scientific terminology.'],
    examinerFeedback: score === maxMarks 
      ? `Outstanding response! You included all essential ${question?.commandWord || 'GCSE'} mark scheme points with pristine biological terminology.`
      : `Good attempt. You achieved ${score}/${maxMarks} marks. For command word "${question?.commandWord || 'Explain'}", ensure you provide full causal explanations and accurate keywords.`,
    commandWordGuidance: `Command Word: "${question?.commandWord || 'Explain'}". Make sure you address the exact requirement (${question?.commandWord === 'Explain' ? 'Give reasons why and scientific mechanisms' : question?.commandWord === 'Describe' ? 'State the trend or what happens' : 'Provide balanced arguments and conclusion'}).`,
    remediationQuestion: {
      question: `In one sentence: what is the key biological mechanism or term needed to gain the remaining marks?`,
      expectedTerm: question?.markScheme?.[0]?.isBold ? 'Essential GCSE keyword' : 'Specific scientific term'
    }
  };
}

startServer();

function pcmToWav(pcm: Buffer, sampleRate: number): Buffer {
  const channels = 1;
  const bitsPerSample = 16;
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);

  return Buffer.concat([header, pcm]);
}
