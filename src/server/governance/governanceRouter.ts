import { Router } from 'express';
import { requireAuth } from '../auth/authRouter';
import { knowledgeStore } from '../knowledge/knowledgeStore';
import { classifyKnowledgeText } from '../knowledge/knowledgeRetrieval';
import { runCitationAccuracyEvaluation, runRetrievalEvaluation } from '../knowledge/knowledgeEvaluation';
import { governanceStore } from './governanceStore';

export const governanceRouter = Router();
const curriculumTopics = ['cell_biology', 'organisation', 'infection_response', 'bioenergetics', 'homeostasis_response', 'inheritance_evolution', 'ecology'];

function governanceSummary() {
  const now = Date.now();
  const approved = knowledgeStore.listSources().filter((source) => source.status === 'approved');
  const expiryAlerts = approved.filter((source) => source.reviewDueAt && new Date(source.reviewDueAt).getTime() <= now + 30 * 86400000).map((source) => ({ id: source.id, title: source.title, reviewDueAt: source.reviewDueAt, expired: new Date(source.reviewDueAt!).getTime() <= now }));
  const approvedPassages = knowledgeStore.getApprovedPassages();
  const coverage = curriculumTopics.map((topicId) => {
    const passages = approvedPassages.filter(({ source, passage }) => source.topicIds.includes(topicId) || passage.topicIds.includes(topicId) || classifyKnowledgeText(passage.text).topicIds.includes(topicId));
    return { topicId, covered: passages.length > 0, passageCount: passages.length, sourceCount: new Set(passages.map((item) => item.source.id)).size, specificationPointCount: new Set(passages.flatMap((item) => item.passage.specificationPoints)).size };
  });
  const todaySpend = governanceStore.todaySpend();
  return {
    generatedAt: new Date().toISOString(),
    retrieval: runRetrievalEvaluation(),
    citations: runCitationAccuracyEvaluation(),
    coverage: { topics: coverage, coveredTopics: coverage.filter((item) => item.covered).length, totalTopics: coverage.length, percentage: Math.round(coverage.filter((item) => item.covered).length / coverage.length * 100) },
    expiryAlerts,
    aiCosts: { todaySpendUsd: Number(todaySpend.toFixed(6)), remainingTodayUsd: Number(Math.max(0, governanceStore.budget.dailyBudgetUsd - todaySpend).toFixed(6)), requestCountToday: governanceStore.aiUsage.filter((item) => item.occurredAt.startsWith(new Date().toISOString().slice(0, 10))).length, budget: governanceStore.budget },
    safeguarding: { open: governanceStore.safeguardingEvents.filter((item) => item.status === 'open').length, urgent: governanceStore.safeguardingEvents.filter((item) => item.status === 'open' && item.severity === 'urgent').length, events: governanceStore.safeguardingEvents.slice(-100).reverse() },
  };
}

governanceRouter.get('/governance/dashboard', requireAuth(['administrator']), (_req, res) => res.json(governanceSummary()));

governanceRouter.patch('/governance/ai-budget', requireAuth(['administrator']), (req, res) => {
  const dailyBudgetUsd = Number(req.body?.dailyBudgetUsd);
  const maxRequestUsd = Number(req.body?.maxRequestUsd);
  if (!Number.isFinite(dailyBudgetUsd) || dailyBudgetUsd < 0.1 || dailyBudgetUsd > 10000 || !Number.isFinite(maxRequestUsd) || maxRequestUsd <= 0 || maxRequestUsd > dailyBudgetUsd) return res.status(400).json({ error: 'Invalid AI budget limits' });
  governanceStore.budget = { dailyBudgetUsd, maxRequestUsd, enabled: req.body?.enabled !== false };
  void governanceStore.persist(); res.json({ budget: governanceStore.budget });
});

governanceRouter.patch('/governance/safeguarding/:eventId', requireAuth(['administrator']), (req, res) => {
  const event = governanceStore.safeguardingEvents.find((item) => item.id === req.params.eventId);
  if (!event) return res.status(404).json({ error: 'Safeguarding event not found' });
  event.status = req.body?.status === 'reviewed' ? 'reviewed' : 'open';
  void governanceStore.persist(); res.json({ event });
});

