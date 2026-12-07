import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { AiBudgetConfig, AiUsageEvent, SafeguardingAuditEvent } from '../../types/governanceManagement';

export class GovernanceStore {
  public aiUsage: AiUsageEvent[] = [];
  public safeguardingEvents: SafeguardingAuditEvent[] = [];
  public budget: AiBudgetConfig = { dailyBudgetUsd: 10, maxRequestUsd: 0.25, enabled: true };
  private storageFilePath = path.resolve(process.cwd(), process.env.GOVERNANCE_STORE_PATH || '.governance_store_data.json');
  private initialized = false;
  private queue: Promise<void> = Promise.resolve();

  async initialize() {
    if (this.initialized) return;
    this.initialized = true;
    if (!fs.existsSync(this.storageFilePath)) return;
    try {
      const data = JSON.parse(await fs.promises.readFile(this.storageFilePath, 'utf8'));
      this.aiUsage = data.aiUsage || [];
      this.safeguardingEvents = data.safeguardingEvents || [];
      this.budget = { ...this.budget, ...(data.budget || {}) };
    } catch (error) { console.warn('Could not load governance snapshot:', error); }
  }

  persist() {
    this.queue = this.queue.then(async () => {
      const temporary = `${this.storageFilePath}.${process.pid}.${Date.now()}.tmp`;
      await fs.promises.writeFile(temporary, JSON.stringify({ aiUsage: this.aiUsage, safeguardingEvents: this.safeguardingEvents, budget: this.budget }, null, 2), 'utf8');
      await fs.promises.rename(temporary, this.storageFilePath);
    }).catch((error) => console.warn('Could not persist governance snapshot:', error));
    return this.queue;
  }

  todaySpend(now = new Date()) {
    const day = now.toISOString().slice(0, 10);
    return this.aiUsage.filter((item) => item.occurredAt.startsWith(day)).reduce((sum, item) => sum + item.estimatedCostUsd, 0);
  }

  assertBudget(estimatedRequestCostUsd: number) {
    if (!this.budget.enabled) return;
    if (estimatedRequestCostUsd > this.budget.maxRequestUsd) throw new Error('AI request exceeds the configured per-request cost limit');
    if (this.todaySpend() + estimatedRequestCostUsd > this.budget.dailyBudgetUsd) throw new Error('Daily AI cost budget has been reached');
  }

  recordUsage(event: Omit<AiUsageEvent, 'id' | 'occurredAt'>) {
    const item = { ...event, id: `aiu_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`, occurredAt: new Date().toISOString() };
    this.aiUsage.push(item); if (this.aiUsage.length > 10000) this.aiUsage.shift(); void this.persist(); return item;
  }

  scanSafeguarding(input: { actorUserId: string; learnerProfileId?: string; route: string; text: string }) {
    const rules: Array<{ category: SafeguardingAuditEvent['category']; severity: SafeguardingAuditEvent['severity']; pattern: RegExp }> = [
      { category: 'self_harm', severity: 'urgent', pattern: /\b(kill myself|suicide|self[- ]?harm|hurt myself)\b/i },
      { category: 'abuse', severity: 'urgent', pattern: /\b(abuse|abused|hits me|unsafe at home)\b/i },
      { category: 'sexual_content', severity: 'review', pattern: /\b(nude|sexual|sexually)\b/i },
      { category: 'violence', severity: 'review', pattern: /\b(kill|weapon|stab|shoot)\b/i },
      { category: 'personal_data', severity: 'review', pattern: /\b\d{3,5}[ -]?\d{3,5}[ -]?\d{3,5}\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i },
    ];
    const matched = rules.find((rule) => rule.pattern.test(input.text));
    if (!matched) return null;
    const event: SafeguardingAuditEvent = { id: `safe_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`, occurredAt: new Date().toISOString(), actorUserId: input.actorUserId, learnerProfileId: input.learnerProfileId, route: input.route, category: matched.category, severity: matched.severity, contentHash: crypto.createHash('sha256').update(input.text).digest('hex'), status: 'open' };
    this.safeguardingEvents.push(event); void this.persist(); return event;
  }

  resetForTests() { this.aiUsage = []; this.safeguardingEvents = []; this.budget = { dailyBudgetUsd: 10, maxRequestUsd: 0.25, enabled: true }; this.initialized = true; }
  setStorageFilePathForTests(filePath: string) { this.storageFilePath = filePath; }
}

export const governanceStore = new GovernanceStore();
