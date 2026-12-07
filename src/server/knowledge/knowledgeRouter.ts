import { Router, Request, raw } from 'express';
import crypto from 'node:crypto';
import { requireAuth } from '../auth/authRouter';
import { User } from '../../types/userManagement';
import { KnowledgeSource } from '../../types/knowledgeManagement';
import { knowledgeStore, KnowledgeStore } from './knowledgeStore';
import { buildPassages, searchApprovedKnowledge } from './knowledgeRetrieval';
import { extractPdfText } from './pdfIngestion';
import { recordKnowledgeRetrievalAudit, runRetrievalEvaluation } from './knowledgeEvaluation';

export const knowledgeRouter = Router();

function canEdit(user: User, source: KnowledgeSource): boolean {
  return source.status === 'draft' && (user.primaryRole === 'administrator' || (user.primaryRole === 'educator' && source.ownerUserId === user.id));
}

knowledgeRouter.get('/knowledge/sources', requireAuth(['educator', 'administrator']), (req, res) => {
  const user: User = (req as any).user;
  const sources = knowledgeStore.listSources().filter((source) => user.primaryRole === 'administrator' || source.ownerUserId === user.id);
  res.json({ sources });
});

knowledgeRouter.get('/knowledge/sources/:sourceId/passages', requireAuth(['educator', 'administrator']), (req, res) => {
  const user: User = (req as any).user;
  const source = knowledgeStore.findSource(req.params.sourceId);
  if (!source) return res.status(404).json({ error: 'Knowledge source not found' });
  if (user.primaryRole !== 'administrator' && source.ownerUserId !== user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const requestedLimit = Number(req.query.limit) || 20;
  const requestedOffset = Number(req.query.offset) || 0;
  const limit = Math.max(1, Math.min(requestedLimit, 100));
  const offset = Math.max(0, Math.floor(requestedOffset));
  const allPassages = knowledgeStore.findPassagesForSource(source.id);
  const passages = allPassages.slice(offset, offset + limit);
  res.json({
    source,
    passages,
    total: allPassages.length,
    offset,
    limit,
    hasMore: offset + passages.length < allPassages.length,
  });
});

knowledgeRouter.post('/knowledge/sources', requireAuth(['educator', 'administrator']), (req: Request, res) => {
  const user: User = (req as any).user;
  const body = req.body || {};
  const requiredStrings = ['title', 'publisher', 'examBoard', 'qualificationCode', 'documentVersion'];
  if (requiredStrings.some((field) => typeof body[field] !== 'string' || !body[field].trim())) {
    return res.status(400).json({ error: `Required fields: ${requiredStrings.join(', ')}` });
  }
  const authorities = new Set(['official_exam_board', 'official_government', 'educator_reviewed', 'supplemental']);
  const licences = new Set(['owned', 'licensed', 'public_link_only', 'restricted', 'unknown']);
  if (!authorities.has(body.authority) || !licences.has(body.licenceStatus)) {
    return res.status(400).json({ error: 'Invalid authority or licenceStatus' });
  }
  const now = new Date().toISOString();
  const source: KnowledgeSource = {
    id: `ksrc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    title: body.title.trim(),
    publisher: body.publisher.trim(),
    authority: body.authority,
    examBoard: body.examBoard.trim(),
    qualificationCode: body.qualificationCode.trim(),
    courseIds: Array.isArray(body.courseIds) ? body.courseIds.map(String) : [],
    tiers: Array.isArray(body.tiers) ? body.tiers.map(String) : ['All'],
    topicIds: Array.isArray(body.topicIds) ? body.topicIds.map(String) : [],
    specificationPoints: Array.isArray(body.specificationPoints) ? body.specificationPoints.map(String) : [],
    documentVersion: body.documentVersion.trim(),
    publicationDate: body.publicationDate,
    sourceUrl: body.sourceUrl,
    licenceStatus: body.licenceStatus,
    usageNotes: body.usageNotes,
    checksumSha256: KnowledgeStore.sha256(String(body.checksumMaterial || `${body.title}:${body.documentVersion}`)),
    status: 'draft',
    ownerUserId: user.id,
    reviewDueAt: body.reviewDueAt,
    createdAt: now,
    updatedAt: now,
  };
  knowledgeStore.createSource(source);
  res.status(201).json({ source });
});

knowledgeRouter.put('/knowledge/sources/:sourceId/passages', requireAuth(['educator', 'administrator']), (req, res) => {
  const user: User = (req as any).user;
  const source = knowledgeStore.findSource(req.params.sourceId);
  if (!source) return res.status(404).json({ error: 'Knowledge source not found' });
  if (!canEdit(user, source)) return res.status(403).json({ error: 'Only the draft owner or an administrator may replace passages' });
  if (!Array.isArray(req.body?.pages) || req.body.pages.length === 0 || req.body.pages.length > 1000) {
    return res.status(400).json({ error: 'pages must contain between 1 and 1000 extracted text pages' });
  }
  const pages = req.body.pages.filter((page: any) => page && typeof page.text === 'string' && page.text.trim().length >= 40);
  if (pages.length !== req.body.pages.length) return res.status(400).json({ error: 'Every page must contain at least 40 characters of extracted text' });
  const passages = buildPassages({ source, pages });
  knowledgeStore.replacePassages(source.id, passages);
  knowledgeStore.updateSource(source.id, {
    checksumSha256: KnowledgeStore.sha256(pages.map((page: any) => page.text.trim()).join('\n\f\n')),
  });
  res.json({ sourceId: source.id, passageCount: passages.length, passages: passages.map(({ text, ...metadata }) => metadata) });
});

knowledgeRouter.put(
  '/knowledge/sources/:sourceId/pdf',
  requireAuth(['educator', 'administrator']),
  raw({ type: 'application/pdf', limit: '25mb' }),
  async (req, res) => {
    const user: User = (req as any).user;
    const source = knowledgeStore.findSource(req.params.sourceId);
    if (!source) return res.status(404).json({ error: 'Knowledge source not found' });
    if (!canEdit(user, source)) return res.status(403).json({ error: 'Only the draft owner or an administrator may ingest a PDF' });
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) return res.status(400).json({ error: 'A PDF request body is required' });
    try {
      const extracted = await extractPdfText(req.body);
      const allowedContentTypes = new Set(['specification', 'practical', 'mark_scheme', 'examiner_report', 'lesson_note', 'other']);
      const requestedContentType = String(req.query.contentType || 'other');
      const contentType = allowedContentTypes.has(requestedContentType) ? requestedContentType as any : 'other';
      const passages = buildPassages({
        source,
        pages: extracted.pages.map((page) => ({ ...page, contentType })),
      });
      knowledgeStore.replacePassages(source.id, passages);
      const fileName = String(req.headers['x-file-name'] || 'uploaded-source.pdf').slice(0, 200);
      const updatedSource = knowledgeStore.updateSource(source.id, {
        checksumSha256: KnowledgeStore.sha256(req.body),
        ingestion: {
          fileName,
          fileSizeBytes: req.body.length,
          pageCount: extracted.totalPages,
          passageCount: passages.length,
          ingestedAt: new Date().toISOString(),
          warnings: extracted.warnings,
        },
      });
      return res.json({
        source: updatedSource,
        extraction: {
          pageCount: extracted.totalPages,
          extractedPageCount: extracted.pages.length,
          passageCount: passages.length,
          warnings: extracted.warnings,
        },
      });
    } catch (error: any) {
      return res.status(422).json({ error: error.message || 'PDF extraction failed' });
    }
  },
);

knowledgeRouter.patch('/knowledge/sources/:sourceId/licensing', requireAuth(['administrator']), (req, res) => {
  const user: User = (req as any).user;
  const source = knowledgeStore.findSource(req.params.sourceId);
  if (!source) return res.status(404).json({ error: 'Knowledge source not found' });
  if (source.status !== 'draft') {
    return res.status(409).json({ error: 'Return the source to draft before changing its licensing review' });
  }
  const licenceStatus = req.body?.licenceStatus;
  const usageNotes = typeof req.body?.usageNotes === 'string' ? req.body.usageNotes.trim() : '';
  const reviewDueAt = typeof req.body?.reviewDueAt === 'string' ? req.body.reviewDueAt : '';
  if (!['owned', 'licensed', 'public_link_only', 'restricted', 'unknown'].includes(licenceStatus)) {
    return res.status(400).json({ error: 'Invalid licenceStatus' });
  }
  if (['owned', 'licensed'].includes(licenceStatus)) {
    if (req.body?.rightsConfirmed !== true) {
      return res.status(400).json({ error: 'Explicit rights confirmation is required for pupil-facing use' });
    }
    if (usageNotes.length < 10) {
      return res.status(400).json({ error: 'Record the licence, permission, or usage basis before approval' });
    }
    const reviewDueTime = new Date(reviewDueAt).getTime();
    if (!Number.isFinite(reviewDueTime) || reviewDueTime <= Date.now()) {
      return res.status(400).json({ error: 'Select a future licensing review due date' });
    }
  }
  const licensingReview = ['owned', 'licensed'].includes(licenceStatus)
    ? { reviewedByUserId: user.id, reviewedAt: new Date().toISOString(), rightsConfirmed: true as const }
    : undefined;
  res.json({ source: knowledgeStore.updateSource(source.id, {
    licenceStatus,
    usageNotes: usageNotes || undefined,
    reviewDueAt: reviewDueAt || undefined,
    licensingReview,
  }) });
});

knowledgeRouter.patch('/knowledge/sources/:sourceId/status', requireAuth(['administrator']), (req, res) => {
  const user: User = (req as any).user;
  const source = knowledgeStore.findSource(req.params.sourceId);
  if (!source) return res.status(404).json({ error: 'Knowledge source not found' });
  const status = req.body?.status;
  if (!['draft', 'approved', 'retired'].includes(status)) return res.status(400).json({ error: 'Invalid source status' });
  if (status === 'approved') {
    if (!['owned', 'licensed'].includes(source.licenceStatus)) {
      return res.status(409).json({ error: 'Source licensing must permit approved pupil-facing use' });
    }
    if (!source.licensingReview?.rightsConfirmed) {
      return res.status(409).json({ error: 'An administrator must complete the licensing review before approval' });
    }
    const reviewDueTime = source.reviewDueAt ? new Date(source.reviewDueAt).getTime() : Number.NaN;
    if (!Number.isFinite(reviewDueTime) || reviewDueTime <= Date.now()) {
      return res.status(409).json({ error: 'A future reviewDueAt is required before approval' });
    }
    if (knowledgeStore.findPassagesForSource(source.id).length === 0) {
      return res.status(409).json({ error: 'At least one extracted passage is required before approval' });
    }
  }
  res.json({ source: knowledgeStore.setStatus(source.id, status, user.id) });
});

knowledgeRouter.post('/knowledge/search', requireAuth(), (req, res) => {
  const user: User = (req as any).user;
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (query.length < 3 || query.length > 1000) return res.status(400).json({ error: 'query must be between 3 and 1000 characters' });
  const filters = {
    examBoard: req.body.examBoard,
    qualificationCode: req.body.qualificationCode,
    courseId: req.body.courseId,
    tier: req.body.tier,
    topicId: req.body.topicId,
    specificationPoint: req.body.specificationPoint,
    contentTypes: Array.isArray(req.body.contentTypes) ? req.body.contentTypes : undefined,
    limit: req.body.limit,
  };
  const results = searchApprovedKnowledge(query, filters);
  const audit = recordKnowledgeRetrievalAudit({ actorUserId: user.id, context: 'api_search', query, filters, results });
  res.json({ results, grounded: results.length > 0, auditId: audit.id });
});

knowledgeRouter.post('/knowledge/retrieval/test', requireAuth(['administrator']), (req, res) => {
  const user: User = (req as any).user;
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (query.length < 3 || query.length > 1000) return res.status(400).json({ error: 'query must be between 3 and 1000 characters' });
  const filters = {
    examBoard: req.body.examBoard || 'AQA',
    qualificationCode: req.body.qualificationCode,
    courseId: req.body.courseId,
    tier: req.body.tier,
    topicId: req.body.topicId,
    specificationPoint: req.body.specificationPoint,
    contentTypes: Array.isArray(req.body.contentTypes) ? req.body.contentTypes : undefined,
    limit: Math.min(Number(req.body.limit) || 8, 10),
  };
  const results = searchApprovedKnowledge(query, filters);
  const audit = recordKnowledgeRetrievalAudit({ actorUserId: user.id, context: 'admin_test', query, filters, results });
  res.json({ grounded: results.length > 0, results, audit });
});

knowledgeRouter.post('/knowledge/retrieval/evaluate', requireAuth(['administrator']), (req, res) => {
  const user: User = (req as any).user;
  const report = runRetrievalEvaluation();
  report.probes.forEach((probe) => recordKnowledgeRetrievalAudit({
    actorUserId: user.id,
    context: 'evaluation',
    query: probe.query,
    filters: { examBoard: 'AQA', topicId: probe.topicId, limit: 5 },
    results: probe.results,
  }));
  res.json(report);
});

knowledgeRouter.get('/knowledge/retrieval/audits', requireAuth(['administrator']), (req, res) => {
  res.json({ audits: knowledgeStore.listRetrievalAudits(Number(req.query.limit) || 100) });
});
