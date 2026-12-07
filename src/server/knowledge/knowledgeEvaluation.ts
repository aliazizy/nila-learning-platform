import crypto from 'node:crypto';
import { KnowledgeRetrievalAudit, KnowledgeSearchFilters, KnowledgeSearchResult } from '../../types/knowledgeManagement';
import { knowledgeStore, KnowledgeStore } from './knowledgeStore';
import { classifyKnowledgeText, searchApprovedKnowledge, validateKnowledgeCitations } from './knowledgeRetrieval';

export const RETRIEVAL_EVALUATION_PROBES = [
  { id: 'cell-osmosis-concept', query: 'Explain osmosis through a partially permeable membrane', topicId: 'cell_biology', expectedContentType: 'specification' },
  { id: 'cell-active-transport-concept', query: 'Why does active transport require energy from respiration?', topicId: 'cell_biology', expectedContentType: 'specification' },
  { id: 'microscopy-practical', query: 'What is the required practical method for using a light microscope?', topicId: 'cell_biology', expectedContentType: 'practical' },
  { id: 'photosynthesis-practical', query: 'Describe the required practical method for investigating light intensity and photosynthesis', topicId: 'bioenergetics', expectedContentType: 'practical' },
  { id: 'homeostasis-concept', query: 'Explain how insulin controls blood glucose concentration', topicId: 'homeostasis_and_response', expectedContentType: 'specification' },
] as const;

export function recordKnowledgeRetrievalAudit(input: {
  actorUserId: string;
  context: KnowledgeRetrievalAudit['context'];
  query: string;
  filters: KnowledgeSearchFilters;
  results: KnowledgeSearchResult[];
}, store: KnowledgeStore = knowledgeStore): KnowledgeRetrievalAudit {
  const audit: KnowledgeRetrievalAudit = {
    id: `kra_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    requestedAt: new Date().toISOString(),
    actorUserId: input.actorUserId,
    context: input.context,
    query: input.query.slice(0, 1000),
    filters: input.filters,
    resultIds: input.results.map((result) => result.passageId),
    sourceIds: Array.from(new Set(input.results.map((result) => result.sourceId))),
    grounded: input.results.length > 0,
    topScore: input.results[0]?.score,
  };
  store.recordRetrievalAudit(audit);
  return audit;
}

export function runRetrievalEvaluation(store: KnowledgeStore = knowledgeStore) {
  const probes = RETRIEVAL_EVALUATION_PROBES.map((probe) => {
    const filters = { examBoard: 'AQA', topicId: probe.topicId, limit: 5 };
    const results = searchApprovedKnowledge(probe.query, filters, store);
    const top = results[0];
    const topPassage = top ? store.passages.get(top.passageId) : undefined;
    const topClassification = topPassage ? classifyKnowledgeText(topPassage.text) : undefined;
    const contentTypeMatched = topPassage?.contentType === probe.expectedContentType;
    const topicMatched = Boolean(topClassification?.topicIds.includes(probe.topicId)) || Boolean(top?.specificationPoints.length);
    return {
      ...probe,
      grounded: results.length > 0,
      topCitationId: top?.citationId,
      topSourceTitle: top?.title,
      topScore: top?.score,
      contentTypeMatched,
      topicMatched,
      passed: Boolean(top && contentTypeMatched && topicMatched),
      results,
    };
  });
  const passed = probes.filter((probe) => probe.passed).length;
  return {
    generatedAt: new Date().toISOString(),
    summary: {
      probes: probes.length,
      passed,
      passRate: probes.length ? Number((passed / probes.length).toFixed(3)) : 0,
      groundedRate: probes.length ? Number((probes.filter((probe) => probe.grounded).length / probes.length).toFixed(3)) : 0,
    },
    probes,
  };
}

export function runCitationAccuracyEvaluation(store: KnowledgeStore = knowledgeStore) {
  const results = searchApprovedKnowledge('Explain osmosis through a partially permeable membrane', { examBoard: 'AQA', topicId: 'cell_biology', limit: 5 }, store);
  if (results.length === 0) return { generatedAt: new Date().toISOString(), tests: 2, passed: 0, passRate: 0, details: [{ name: 'approved citation accepted', passed: false }, { name: 'invented citation rejected', passed: false }] };
  const valid = validateKnowledgeCitations(`Supported statement [${results[0].citationId}].`, results).valid;
  const inventedRejected = !validateKnowledgeCitations('Unsupported statement [KS-INVENTED-CITATION].', results).valid;
  const passed = Number(valid) + Number(inventedRejected);
  return { generatedAt: new Date().toISOString(), tests: 2, passed, passRate: passed / 2, details: [{ name: 'approved citation accepted', passed: valid }, { name: 'invented citation rejected', passed: inventedRejected }] };
}
