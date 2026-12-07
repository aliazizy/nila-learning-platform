import assert from 'node:assert';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { userStore } from '../src/server/auth/userStore.js';
import { authRouter, authenticateSession } from '../src/server/auth/authRouter.js';
import { knowledgeRouter } from '../src/server/knowledge/knowledgeRouter.js';
import { knowledgeStore } from '../src/server/knowledge/knowledgeStore.js';
import { buildPassages, classifyKnowledgeText, searchApprovedKnowledge, validateKnowledgeCitations } from '../src/server/knowledge/knowledgeRetrieval.js';

function createTextPdf(text: string): Buffer {
  const escaped = text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const stream = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf);
}

async function login(baseUrl: string, email: string): Promise<string> {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'NilaMaster2026!' }),
  });
  assert.strictEqual(response.status, 200);
  return (await response.json()).sessionToken;
}

async function run() {
  console.log('\n📚 Starting Trusted Knowledge Foundation Test Suite...\n');
  const tempPath = path.join(os.tmpdir(), `nila-knowledge-${process.pid}-${Date.now()}.json`);
  knowledgeStore.setStorageFilePathForTests(tempPath);
  knowledgeStore.resetForTests();
  await userStore.initializeSeedData();

  const app = express();
  app.use(express.json());
  app.use(authenticateSession);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1', knowledgeRouter);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${(server.address() as any).port}`;

  try {
    const pupilToken = await login(baseUrl, 'alex.pupil@nila-tutor.co.uk');
    const educatorToken = await login(baseUrl, 'eleanor.educator@nila-tutor.co.uk');
    const adminToken = await login(baseUrl, 'admin@nila-tutor.co.uk');

    console.log('▶ [Test 1] Draft creation, ownership and approval governance');
    const createResponse = await fetch(`${baseUrl}/api/v1/knowledge/sources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${educatorToken}` },
      body: JSON.stringify({
        title: 'Approved AQA Cell Transport Extract',
        publisher: 'AQA',
        authority: 'official_exam_board',
        examBoard: 'AQA',
        qualificationCode: '8461',
        documentVersion: '2016-v1.0',
        courseIds: ['aqa-bio-higher'],
        tiers: ['Higher'],
        topicIds: ['cell_biology'],
        specificationPoints: ['4.1.3.2'],
        licenceStatus: 'licensed',
        reviewDueAt: new Date(Date.now() + 365 * 86400000).toISOString(),
        checksumMaterial: 'controlled-test-document-v1',
      }),
    });
    assert.strictEqual(createResponse.status, 201);
    const source = (await createResponse.json()).source;
    assert.strictEqual(source.status, 'draft');

    const licensingReview = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/licensing`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ licenceStatus: 'licensed', rightsConfirmed: true, usageNotes: 'Test licence permits controlled pupil-facing excerpts.', reviewDueAt: new Date(Date.now() + 365 * 86400000).toISOString() }),
    });
    assert.strictEqual(licensingReview.status, 200);

    const pupilApproval = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.strictEqual(pupilApproval.status, 403, 'Pupils must never approve sources');

    const prematureApproval = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.strictEqual(prematureApproval.status, 409, 'A source without passages must not be approved');
    console.log('  ✔ Draft and approval boundaries verified.\n');

    console.log('▶ [Test 2] Passage ingestion and approval-only retrieval');
    const passageResponse = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/passages`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${educatorToken}` },
      body: JSON.stringify({ pages: [{
        pageNumber: 27,
        topicIds: ['cell_biology'],
        specificationPoints: ['4.1.3.2'],
        contentType: 'specification',
        text: 'Osmosis is the diffusion of water from a dilute solution to a concentrated solution through a partially permeable membrane. Water moves down its concentration gradient.',
      }] }),
    });
    assert.strictEqual(passageResponse.status, 200);
    assert.strictEqual(searchApprovedKnowledge('osmosis partially permeable membrane', { examBoard: 'AQA' }).length, 0, 'Draft passages must never be retrieved');

    const approvalResponse = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.strictEqual(approvalResponse.status, 200);

    const searchResponse = await fetch(`${baseUrl}/api/v1/knowledge/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` },
      body: JSON.stringify({ query: 'How does osmosis move water through a membrane?', examBoard: 'AQA', tier: 'Higher', topicId: 'cell_biology' }),
    });
    assert.strictEqual(searchResponse.status, 200);
    const searchData = await searchResponse.json();
    assert.strictEqual(searchData.grounded, true);
    assert.ok(searchData.results[0].citationId.startsWith('KS-'));
    console.log('  ✔ Only approved, in-scope passages are pupil-retrievable.\n');

    console.log('▶ [Test 3] Expiry gating and citation validation');
    const results = searchApprovedKnowledge('osmosis water membrane', { examBoard: 'AQA' });
    assert.ok(results.length > 0);
    assert.strictEqual(validateKnowledgeCitations(`Water moves by osmosis [${results[0].citationId}].`, results).valid, true);
    assert.strictEqual(validateKnowledgeCitations('Unsupported claim [KS-000000000000].', results).valid, false);
    knowledgeStore.updateSource(source.id, { reviewDueAt: new Date(Date.now() - 1000).toISOString() });
    assert.strictEqual(searchApprovedKnowledge('osmosis water membrane', { examBoard: 'AQA' }).length, 0, 'Expired approval must be excluded immediately');
    console.log('  ✔ Review expiry and invented-citation rejection verified.\n');

    console.log('▶ [Test 4] Controlled PDF extraction and immutable approved content');
    const approvedMutation = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/pdf?contentType=specification`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/pdf', 'X-File-Name': 'replacement.pdf', Authorization: `Bearer ${adminToken}` },
      body: createTextPdf('Approved content must not be replaced without returning the source to draft review status.'),
    });
    assert.strictEqual(approvedMutation.status, 403, 'Approved source passages must be immutable');

    const returnToDraft = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/status`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` }, body: JSON.stringify({ status: 'draft' }),
    });
    assert.strictEqual(returnToDraft.status, 200);
    const pdfUpload = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/pdf?contentType=specification`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/pdf', 'X-File-Name': 'controlled-source.pdf', Authorization: `Bearer ${adminToken}` },
      body: createTextPdf('Osmosis moves water through a partially permeable membrane from a dilute solution toward a more concentrated solution.'),
    });
    assert.strictEqual(pdfUpload.status, 200);
    const pdfData = await pdfUpload.json();
    assert.strictEqual(pdfData.extraction.pageCount, 1);
    assert.ok(pdfData.extraction.passageCount >= 1);
    assert.strictEqual(pdfData.source.ingestion.fileName, 'controlled-source.pdf');

    const pupilPreview = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/passages`, {
      headers: { Authorization: `Bearer ${pupilToken}` },
    });
    assert.strictEqual(pupilPreview.status, 403, 'Pupils must not access the editorial passage preview');

    const adminPreview = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/passages`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminPreview.status, 200);
    const previewData = await adminPreview.json();
    assert.ok(previewData.passages.some((passage: any) => passage.text.includes('partially permeable membrane')));
    assert.strictEqual(previewData.offset, 0);
    assert.strictEqual(previewData.hasMore, false);

    const pastEndPreview = await fetch(`${baseUrl}/api/v1/knowledge/sources/${source.id}/passages?limit=12&offset=${previewData.total}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(pastEndPreview.status, 200);
    const pastEndData = await pastEndPreview.json();
    assert.deepStrictEqual(pastEndData.passages, []);
    assert.strictEqual(pastEndData.offset, previewData.total);
    assert.strictEqual(pastEndData.hasMore, false);
    console.log('  ✔ PDF extraction, metadata and approved-content immutability verified.\n');

    console.log('▶ [Test 5] Specification mapping, boilerplate exclusion, intent ranking and retrieval audit');
    const now = new Date().toISOString();
    const futureReview = new Date(Date.now() + 365 * 86400000).toISOString();
    const specSource = { ...source, id: 'ksrc_eval_spec', title: 'AQA Biology Specification', status: 'approved' as const, reviewDueAt: futureReview, updatedAt: now };
    const practicalSource = { ...source, id: 'ksrc_eval_practical', title: 'AQA Required Practical Handbook', status: 'approved' as const, reviewDueAt: futureReview, updatedAt: now };
    const markSchemeSource = { ...source, id: 'ksrc_eval_mark_scheme', title: 'AQA Biology Mark Scheme', status: 'approved' as const, reviewDueAt: futureReview, updatedAt: now };
    knowledgeStore.createSource(specSource);
    knowledgeStore.createSource(practicalSource);
    knowledgeStore.createSource(markSchemeSource);
    knowledgeStore.replacePassages(specSource.id, buildPassages({ source: specSource, pages: [
      { pageNumber: 20, contentType: 'specification', text: '4.1.3.2 Osmosis is the diffusion of water through a partially permeable membrane from a dilute solution to a concentrated solution.' },
      { pageNumber: 2, contentType: 'specification', text: 'Copyright AQA Education registered charity. All rights reserved. Registered office information.' },
    ] }));
    knowledgeStore.replacePassages(practicalSource.id, buildPassages({ source: practicalSource, pages: [{
      pageNumber: 12, contentType: 'practical', text: 'Required practical method: investigate osmosis in potato cylinders using different sucrose concentrations. Measure initial and final mass and control time, temperature and cylinder size.',
    }] }));
    knowledgeStore.replacePassages(markSchemeSource.id, buildPassages({ source: markSchemeSource, pages: [{
      pageNumber: 4, contentType: 'mark_scheme', topicIds: ['cell_biology'], text: 'Award one mark for diffusion of water and one mark for movement through a partially permeable membrane down the water concentration gradient. Accept a correct comparison of dilute and concentrated solutions.',
    }] }));
    assert.strictEqual(classifyKnowledgeText('Copyright AQA Education. All rights reserved. Registered charity.').retrievable, false);
    assert.ok(classifyKnowledgeText('4.1.3.2 Osmosis through a partially permeable membrane in cells.').specificationPoints.includes('4.1.3.2'));
    assert.strictEqual(searchApprovedKnowledge('Explain the concept of osmosis through a membrane', { topicId: 'cell_biology' })[0].sourceId, specSource.id);
    assert.strictEqual(searchApprovedKnowledge('Describe the required practical method and variables for osmosis', { topicId: 'cell_biology' })[0].sourceId, practicalSource.id);
    const markingEvidence = searchApprovedKnowledge('official mark scheme points for explaining osmosis', { topicId: 'cell_biology', contentTypes: ['mark_scheme'] });
    assert.strictEqual(markingEvidence[0].sourceId, markSchemeSource.id);
    assert.ok(markingEvidence.every((result) => knowledgeStore.passages.get(result.passageId)?.contentType === 'mark_scheme'));

    const retrievalTestResponse = await fetch(`${baseUrl}/api/v1/knowledge/retrieval/test`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ query: 'Explain osmosis through a partially permeable membrane', topicId: 'cell_biology' }),
    });
    assert.strictEqual(retrievalTestResponse.status, 200);
    const retrievalTestData = await retrievalTestResponse.json();
    assert.strictEqual(retrievalTestData.grounded, true);
    assert.ok(retrievalTestData.results[0].rankingSignals.contentTypeWeight > 1);
    assert.ok(retrievalTestData.audit.id.startsWith('kra_'));
    assert.ok(knowledgeStore.listRetrievalAudits().some((audit) => audit.context === 'admin_test'));
    assert.ok(knowledgeStore.listRetrievalAudits().some((audit) => audit.context === 'api_search'));
    console.log('  ✔ Mapping, exclusion, intent-aware ranking and auditable diagnostics verified.\n');

    console.log('🎉 ALL TRUSTED KNOWLEDGE FOUNDATION TESTS PASSED (5/5)!\n');
  } finally {
    server.close();
    await knowledgeStore.persist();
    fs.rmSync(tempPath, { force: true });
  }
}

run().catch((error) => {
  console.error('❌ Trusted knowledge foundation tests failed:', error);
  process.exit(1);
});
