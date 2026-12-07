import crypto from 'node:crypto';
import { knowledgeStore, KnowledgeStore } from './knowledgeStore';
import {
  KnowledgePassage,
  KnowledgeSearchFilters,
  KnowledgeSearchResult,
  KnowledgeSource,
} from '../../types/knowledgeManagement';

const STOP_WORDS = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'is', 'are', 'for', 'with', 'what', 'how', 'why']);

const TOPIC_KEYWORDS: Array<{ id: string; keywords: string[] }> = [
  { id: 'cell_biology', keywords: ['cell', 'microscopy', 'mitosis', 'stem cell', 'osmosis', 'diffusion', 'active transport'] },
  { id: 'organisation', keywords: ['digestive', 'heart', 'blood vessel', 'enzyme', 'plant tissue', 'transpiration'] },
  { id: 'infection_and_response', keywords: ['pathogen', 'infection', 'vaccination', 'antibiotic', 'monoclonal'] },
  { id: 'bioenergetics', keywords: ['photosynthesis', 'respiration', 'metabolism'] },
  { id: 'homeostasis_and_response', keywords: ['homeostasis', 'nervous', 'hormone', 'insulin', 'kidney', 'thermoregulation'] },
  { id: 'inheritance_variation_evolution', keywords: ['genetic', 'inheritance', 'allele', 'evolution', 'variation', 'selective breeding'] },
  { id: 'ecology', keywords: ['ecosystem', 'biodiversity', 'food chain', 'population', 'carbon cycle', 'sampling'] },
];

function tokens(value: string): string[] {
  return value.toLowerCase().match(/[a-z0-9]+/g)?.filter((token) => token.length > 1 && !STOP_WORDS.has(token)) || [];
}

function matchesFilter(source: KnowledgeSource, passage: KnowledgePassage, filters: KnowledgeSearchFilters): boolean {
  if (filters.examBoard && source.examBoard.toLowerCase() !== filters.examBoard.toLowerCase()) return false;
  if (filters.qualificationCode && source.qualificationCode.toLowerCase() !== filters.qualificationCode.toLowerCase()) return false;
  if (filters.courseId && !source.courseIds.includes(filters.courseId)) return false;
  if (filters.tier && !source.tiers.some((tier) => tier === 'All' || tier.toLowerCase() === filters.tier!.toLowerCase())) return false;
  if (filters.topicId && !passage.topicIds.includes(filters.topicId)) return false;
  if (filters.specificationPoint && !passage.specificationPoints.includes(filters.specificationPoint)) return false;
  if (filters.contentTypes?.length && !filters.contentTypes.includes(passage.contentType)) return false;
  return true;
}

function authorityWeight(authority: KnowledgeSource['authority']): number {
  if (authority === 'official_exam_board') return 1.3;
  if (authority === 'official_government') return 1.2;
  if (authority === 'educator_reviewed') return 1.1;
  return 1;
}

export function classifyKnowledgeText(text: string): {
  classification: NonNullable<KnowledgePassage['classification']>;
  retrievable: boolean;
  topicIds: string[];
  specificationPoints: string[];
  mappingConfidence: number;
} {
  const normalized = text.toLowerCase().replace(/\s+/g, ' ').trim();
  const specificationPoints = Array.from(new Set(text.match(/\b4\.\d+(?:\.\d+){1,3}\b/g) || []));
  const topicScores = TOPIC_KEYWORDS.map((topic) => ({
    id: topic.id,
    score: topic.keywords.filter((keyword) => normalized.includes(keyword)).length,
  })).filter((topic) => topic.score > 0).sort((a, b) => b.score - a.score);
  const topicIds = topicScores.filter((topic) => topic.score === topicScores[0]?.score).map((topic) => topic.id);
  const wordCount = normalized.match(/[a-z0-9]+/g)?.length || 0;
  const dottedLines = (text.match(/\.{4,}\s*\d+/g) || []).length;
  const isContents = /\bcontents\b/.test(normalized.slice(0, 250)) && (dottedLines >= 2 || /introduction.*microscopy.*osmosis/s.test(normalized));
  const isCopyright = /©|all rights reserved|registered office|registered charity|copyright/.test(normalized) && wordCount < 180;
  const isAdministrative = /teacher and technician notes|suggested cover|getting practical|acknowledgements|how to use this (book|handbook)/.test(normalized) && topicScores.length === 0;
  const classification: NonNullable<KnowledgePassage['classification']> = isContents
    ? 'contents_page'
    : isCopyright
      ? 'copyright'
      : isAdministrative
        ? 'administrative'
        : wordCount < 12
          ? 'low_information'
          : 'curriculum_content';
  const retrievable = classification === 'curriculum_content';
  const mappingConfidence = specificationPoints.length > 0
    ? 1
    : topicScores[0]?.score
      ? Math.min(0.95, 0.45 + topicScores[0].score * 0.12)
      : 0;
  return { classification, retrievable, topicIds, specificationPoints, mappingConfidence };
}

function queryIntent(query: string): 'practical' | 'conceptual' | 'assessment' {
  const normalized = query.toLowerCase();
  if (/required practical|method|apparatus|variable|risk assessment|investigation|experiment|procedure/.test(normalized)) return 'practical';
  if (/mark scheme|marks?|examiner|model answer|how many marks/.test(normalized)) return 'assessment';
  return 'conceptual';
}

function contentTypeWeight(contentType: KnowledgePassage['contentType'], intent: ReturnType<typeof queryIntent>): number {
  if (intent === 'practical') return contentType === 'practical' ? 1.45 : contentType === 'specification' ? 1.05 : 0.95;
  if (intent === 'assessment') return contentType === 'mark_scheme' || contentType === 'examiner_report' ? 1.4 : contentType === 'specification' ? 1.1 : 0.95;
  return contentType === 'specification' ? 1.35 : contentType === 'practical' ? 0.9 : 1;
}

export function searchApprovedKnowledge(
  query: string,
  filters: KnowledgeSearchFilters = {},
  store: KnowledgeStore = knowledgeStore,
): KnowledgeSearchResult[] {
  const queryTokens = tokens(query);
  if (queryTokens.length === 0) return [];
  const uniqueQueryTokens = new Set(queryTokens);
  const intent = queryIntent(query);

  return store.getApprovedPassages()
    .map(({ source, passage }) => {
      const classification = classifyKnowledgeText(passage.text);
      const effectivePassage = {
        ...passage,
        topicIds: classification.topicIds.length ? classification.topicIds : passage.topicIds,
        specificationPoints: classification.specificationPoints.length ? classification.specificationPoints : passage.specificationPoints,
      };
      return { source, passage: effectivePassage, classification };
    })
    .filter(({ passage, classification }) => passage.retrievable !== false && classification.retrievable)
    .filter(({ source, passage }) => matchesFilter(source, passage, filters))
    .map(({ source, passage, classification }) => {
      const passageTokens = tokens(`${passage.text} ${passage.specificationPoints.join(' ')}`);
      const frequencies = new Map<string, number>();
      passageTokens.forEach((token) => frequencies.set(token, (frequencies.get(token) || 0) + 1));
      let overlap = 0;
      uniqueQueryTokens.forEach((token) => {
        const frequency = frequencies.get(token) || 0;
        if (frequency) overlap += 1 + Math.log(frequency);
      });
      const coverage = overlap / Math.max(1, uniqueQueryTokens.size);
      const specificity = overlap / Math.sqrt(Math.max(25, passageTokens.length));
      const lexicalScore = coverage * 0.75 + specificity * 0.25;
      const sourceAuthorityWeight = authorityWeight(source.authority);
      const sourceContentTypeWeight = contentTypeWeight(passage.contentType, intent);
      const mappingWeight = classification.topicIds.length > 0 || classification.specificationPoints.length > 0 ? 1.08 : 1;
      const score = lexicalScore * sourceAuthorityWeight * sourceContentTypeWeight * mappingWeight;
      return { source, passage, score, lexicalScore, sourceAuthorityWeight, sourceContentTypeWeight, mappingWeight };
    })
    .filter(({ score }) => score >= 0.12)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, Math.min(filters.limit || 6, 10)))
    .map(({ source, passage, score, lexicalScore, sourceAuthorityWeight, sourceContentTypeWeight, mappingWeight }) => ({
      citationId: passage.id,
      passageId: passage.id,
      sourceId: source.id,
      title: source.title,
      publisher: source.publisher,
      authority: source.authority,
      pageNumber: passage.pageNumber,
      specificationPoints: passage.specificationPoints,
      sourceUrl: source.sourceUrl,
      documentVersion: source.documentVersion,
      passage: passage.text,
      score: Number(score.toFixed(4)),
      rankingSignals: {
        lexicalScore: Number(lexicalScore.toFixed(4)),
        authorityWeight: sourceAuthorityWeight,
        contentTypeWeight: sourceContentTypeWeight,
        mappingWeight,
      },
    }));
}

export function buildPassages(input: {
  source: KnowledgeSource;
  pages: Array<{ pageNumber?: number; text: string; specificationPoints?: string[]; topicIds?: string[]; contentType?: KnowledgePassage['contentType'] }>;
}): KnowledgePassage[] {
  const result: KnowledgePassage[] = [];
  const targetLength = 1400;
  const overlap = 180;
  input.pages.forEach((page) => {
    const cleaned = page.text.replace(/\0/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    let start = 0;
    while (start < cleaned.length) {
      let end = Math.min(cleaned.length, start + targetLength);
      if (end < cleaned.length) {
        const sentenceEnd = cleaned.lastIndexOf('. ', end);
        if (sentenceEnd > start + targetLength / 2) end = sentenceEnd + 1;
      }
      const text = cleaned.slice(start, end).trim();
      if (text.length >= 40) {
        const classification = classifyKnowledgeText(text);
        const digest = crypto.createHash('sha256')
          .update(`${input.source.id}:${page.pageNumber || 0}:${text}`)
          .digest('hex');
        result.push({
          id: `KS-${digest.slice(0, 12)}`,
          sourceId: input.source.id,
          pageNumber: page.pageNumber,
          text,
          courseIds: input.source.courseIds,
          tiers: input.source.tiers,
          topicIds: page.topicIds?.length ? page.topicIds : classification.topicIds.length ? classification.topicIds : input.source.topicIds,
          specificationPoints: page.specificationPoints?.length ? page.specificationPoints : classification.specificationPoints.length ? classification.specificationPoints : input.source.specificationPoints,
          contentType: page.contentType || 'other',
          classification: classification.classification,
          retrievable: classification.retrievable,
          mappingConfidence: classification.mappingConfidence,
          checksumSha256: digest,
          createdAt: new Date().toISOString(),
        });
      }
      if (end >= cleaned.length) break;
      start = Math.max(start + 1, end - overlap);
    }
  });
  return result;
}

export function formatKnowledgeEvidence(results: KnowledgeSearchResult[]): string {
  return results.map((result) =>
    `[${result.citationId}] ${result.title} (${result.publisher}), version ${result.documentVersion}${result.pageNumber ? `, page ${result.pageNumber}` : ''}\n${result.passage}`
  ).join('\n\n');
}

export function validateKnowledgeCitations(text: string, results: KnowledgeSearchResult[]): {
  valid: boolean;
  citedIds: string[];
  invalidIds: string[];
} {
  const citedIds = Array.from(new Set(text.match(/\[KS-[a-f0-9]{12}\]/gi)?.map((value) => value.slice(1, -1)) || []));
  const allowed = new Set(results.map((result) => result.citationId.toLowerCase()));
  const invalidIds = citedIds.filter((id) => !allowed.has(id.toLowerCase()));
  return { valid: invalidIds.length === 0, citedIds, invalidIds };
}
