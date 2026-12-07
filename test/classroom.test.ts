import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { authenticateSession, authRouter } from '../src/server/auth/authRouter';
import { classroomRouter } from '../src/server/classroom/classroomRouter';
import { ClassroomStore, classroomStore } from '../src/server/classroom/classroomStore';
import { userStore } from '../src/server/auth/userStore';

async function login(baseUrl: string, email: string) {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'NilaMaster2026!' }) });
  return (await response.json()).sessionToken as string;
}

async function run() {
  console.log('\n🏫 Starting Interactive Classroom Test Suite...\n');
  await userStore.initializeSeedData();
  classroomStore.resetForTests();
  const app = express();
  app.use(express.json()); app.use(authenticateSession); app.use('/api/v1/auth', authRouter); app.use('/api/v1', classroomRouter);
  const server = http.createServer(app); await new Promise<void>((resolve) => server.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${(server.address() as any).port}`;
  const pupilToken = await login(baseUrl, 'alex.pupil@nila-tutor.co.uk');
  const educatorToken = await login(baseUrl, 'eleanor.educator@nila-tutor.co.uk');
  const now = new Date().toISOString();
  const steps = ['diagnostic', 'teach', 'guided_practice', 'exit_check'].map((type, index) => ({ type: type as any, title: type, minutes: 3, boardHeading: type, boardPoints: ['osmosis water concentration membrane', 'partially permeable membrane'], tutorPrompt: 'Explain the idea.', checkQuestion: 'Explain osmosis.', evidenceCitationIds: ['KS-test'] }));
  const session = classroomStore.create({ id: 'cls_test', learnerProfileId: 'mem_profile_alex_01', createdByUserId: 'usr_pupil_alex_01', topicId: 'cell_biology', subtopicId: 'transport', title: 'Osmosis', objective: 'Explain osmosis', durationMinutes: 12, steps, currentStepIndex: 0, status: 'active', answers: [], masteryBefore: 40, masteryAfter: 40, createdAt: now, updatedAt: now });

  const unauth = await fetch(`${baseUrl}/api/v1/classroom/sessions/current?learnerProfileId=${session.learnerProfileId}`);
  assert.strictEqual(unauth.status, 401);
  const answer = await fetch(`${baseUrl}/api/v1/classroom/sessions/${session.id}/answer`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` }, body: JSON.stringify({ stepIndex: 0, answer: 'Osmosis is water moving down a water concentration gradient through a partially permeable membrane.' }) });
  assert.strictEqual(answer.status, 200);
  const answerData = await answer.json();
  assert.strictEqual(answerData.evaluation.adaptation, 'advance');
  assert.strictEqual(answerData.session.currentStepIndex, 1);
  assert.strictEqual(answerData.session.masteryAfter, 43);

  const stale = await fetch(`${baseUrl}/api/v1/classroom/sessions/${session.id}/answer`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` }, body: JSON.stringify({ stepIndex: 0, answer: 'replayed answer' }) });
  assert.strictEqual(stale.status, 409);
  const pupilControl = await fetch(`${baseUrl}/api/v1/classroom/educator/sessions/${session.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pupilToken}` }, body: JSON.stringify({ action: 'pause' }) });
  assert.strictEqual(pupilControl.status, 403);
  const educatorControl = await fetch(`${baseUrl}/api/v1/classroom/educator/sessions/${session.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${educatorToken}` }, body: JSON.stringify({ action: 'pause' }) });
  assert.strictEqual(educatorControl.status, 200);

  const temp = path.join(os.tmpdir(), `nila-classroom-${process.pid}-${Date.now()}.json`);
  const persisted = new ClassroomStore(); persisted.setStorageFilePathForTests(temp); persisted.create(answerData.session); await persisted.persist();
  const restored = new ClassroomStore(); restored.setStorageFilePathForTests(temp); await restored.initialize();
  assert.strictEqual(restored.find(session.id)?.masteryAfter, 43);
  fs.rmSync(temp, { force: true });
  server.close();
  console.log('🎉 INTERACTIVE CLASSROOM TESTS PASSED (5/5)!\n');
}

run().catch((error) => { console.error(error); process.exit(1); });

