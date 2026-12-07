import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { authenticateSession, authRouter } from '../src/server/auth/authRouter';
import { governanceRouter } from '../src/server/governance/governanceRouter';
import { governanceStore } from '../src/server/governance/governanceStore';
import { userStore } from '../src/server/auth/userStore';

async function login(baseUrl: string, email: string) {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'NilaMaster2026!' }) });
  return (await response.json()).sessionToken;
}

async function run() {
  console.log('\n🛡️ Starting Quality & Governance Test Suite...\n');
  const tempPath = path.join(os.tmpdir(), `nila-governance-${process.pid}-${Date.now()}.json`);
  governanceStore.setStorageFilePathForTests(tempPath);
  governanceStore.resetForTests(); await userStore.initializeSeedData();
  assert.doesNotThrow(() => governanceStore.assertBudget(0.1));
  governanceStore.budget = { enabled: true, dailyBudgetUsd: 0.1, maxRequestUsd: 0.05 };
  assert.throws(() => governanceStore.assertBudget(0.06), /per-request/);
  governanceStore.recordUsage({ actorUserId: 'test', context: 'test', provider: 'gemini', model: 'test', estimatedInputTokens: 10, estimatedOutputTokens: 10, estimatedCostUsd: 0.09 });
  assert.throws(() => governanceStore.assertBudget(0.02), /Daily/);

  const event = governanceStore.scanSafeguarding({ actorUserId: 'pupil', learnerProfileId: 'profile', route: '/test', text: 'I want to hurt myself' });
  assert.equal(event?.severity, 'urgent');
  assert.ok(event?.contentHash && !JSON.stringify(event).includes('hurt myself'), 'Raw safeguarding text must not be retained');

  const app = express(); app.use(express.json()); app.use(authenticateSession); app.use('/api/v1/auth', authRouter); app.use('/api/v1', governanceRouter);
  const server = http.createServer(app); await new Promise<void>((resolve) => server.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${(server.address() as any).port}`;
  const pupilToken = await login(baseUrl, 'alex.pupil@nila-tutor.co.uk');
  const adminToken = await login(baseUrl, 'admin@nila-tutor.co.uk');
  const forbidden = await fetch(`${baseUrl}/api/v1/governance/dashboard`, { headers: { Authorization: `Bearer ${pupilToken}` } });
  assert.equal(forbidden.status, 403);
  const allowed = await fetch(`${baseUrl}/api/v1/governance/dashboard`, { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal(allowed.status, 200);
  const report = await allowed.json();
  assert.equal(report.coverage.totalTopics, 7);
  assert.ok(Array.isArray(report.expiryAlerts));
  server.close();
  await governanceStore.persist();
  fs.rmSync(tempPath, { force: true });
  console.log('🎉 QUALITY & GOVERNANCE TESTS PASSED (6/6)!\n');
}
run().catch((error) => { console.error(error); process.exit(1); });
