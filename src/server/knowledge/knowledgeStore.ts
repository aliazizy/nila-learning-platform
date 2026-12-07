import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  KnowledgePassage,
  KnowledgeSource,
  KnowledgeSourceStatus,
  KnowledgeRetrievalAudit,
} from '../../types/knowledgeManagement';

interface KnowledgeSnapshot {
  sources: [string, KnowledgeSource][];
  passages: [string, KnowledgePassage][];
  retrievalAudits?: [string, KnowledgeRetrievalAudit][];
}

export class KnowledgeStore {
  public sources = new Map<string, KnowledgeSource>();
  public passages = new Map<string, KnowledgePassage>();
  public retrievalAudits = new Map<string, KnowledgeRetrievalAudit>();
  private initialized = false;
  private storageFilePath = path.resolve(process.cwd(), process.env.KNOWLEDGE_STORE_PATH || '.knowledge_store_data.json');
  private persistQueue: Promise<void> = Promise.resolve();

  public async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    if (!fs.existsSync(this.storageFilePath)) return;
    try {
      const snapshot = JSON.parse(await fs.promises.readFile(this.storageFilePath, 'utf8')) as KnowledgeSnapshot;
      this.sources = new Map(snapshot.sources || []);
      this.passages = new Map(snapshot.passages || []);
      this.retrievalAudits = new Map(snapshot.retrievalAudits || []);
    } catch (error) {
      console.warn('Could not load trusted knowledge snapshot:', error);
    }
  }

  public async persist(): Promise<void> {
    this.persistQueue = this.persistQueue.then(async () => {
      const snapshot: KnowledgeSnapshot = {
        sources: Array.from(this.sources.entries()),
        passages: Array.from(this.passages.entries()),
        retrievalAudits: Array.from(this.retrievalAudits.entries()),
      };
      const temporaryPath = `${this.storageFilePath}.${process.pid}.${Date.now()}.tmp`;
      await fs.promises.writeFile(temporaryPath, JSON.stringify(snapshot, null, 2), 'utf8');
      await fs.promises.rename(temporaryPath, this.storageFilePath);
    }).catch((error) => console.warn('Could not persist trusted knowledge snapshot:', error));
    return this.persistQueue;
  }

  public createSource(source: KnowledgeSource): KnowledgeSource {
    this.sources.set(source.id, source);
    void this.persist();
    return source;
  }

  public findSource(sourceId: string): KnowledgeSource | undefined {
    return this.sources.get(sourceId);
  }

  public listSources(): KnowledgeSource[] {
    return Array.from(this.sources.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  public updateSource(sourceId: string, updates: Partial<KnowledgeSource>): KnowledgeSource | undefined {
    const current = this.sources.get(sourceId);
    if (!current) return undefined;
    const updated = { ...current, ...updates, id: current.id, updatedAt: new Date().toISOString() };
    this.sources.set(sourceId, updated);
    void this.persist();
    return updated;
  }

  public replacePassages(sourceId: string, passages: KnowledgePassage[]): void {
    for (const [passageId, passage] of this.passages.entries()) {
      if (passage.sourceId === sourceId) this.passages.delete(passageId);
    }
    passages.forEach((passage) => this.passages.set(passage.id, passage));
    void this.persist();
  }

  public findPassagesForSource(sourceId: string): KnowledgePassage[] {
    return Array.from(this.passages.values()).filter((passage) => passage.sourceId === sourceId);
  }

  public getApprovedPassages(now = new Date()): Array<{ source: KnowledgeSource; passage: KnowledgePassage }> {
    return Array.from(this.passages.values()).flatMap((passage) => {
      const source = this.sources.get(passage.sourceId);
      if (!source || source.status !== 'approved') return [];
      if (source.reviewDueAt && new Date(source.reviewDueAt) <= now) return [];
      return [{ source, passage }];
    });
  }

  public recordRetrievalAudit(audit: KnowledgeRetrievalAudit): void {
    this.retrievalAudits.set(audit.id, audit);
    if (this.retrievalAudits.size > 5000) {
      const oldestId = this.retrievalAudits.keys().next().value;
      if (oldestId) this.retrievalAudits.delete(oldestId);
    }
    void this.persist();
  }

  public listRetrievalAudits(limit = 100): KnowledgeRetrievalAudit[] {
    return Array.from(this.retrievalAudits.values())
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
      .slice(0, Math.max(1, Math.min(limit, 500)));
  }

  public setStatus(sourceId: string, status: KnowledgeSourceStatus, actorUserId: string): KnowledgeSource | undefined {
    const approval = status === 'approved'
      ? { approvedByUserId: actorUserId, approvedAt: new Date().toISOString() }
      : { approvedByUserId: undefined, approvedAt: undefined };
    return this.updateSource(sourceId, { status, ...approval });
  }

  public static sha256(value: string | Buffer): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }

  public resetForTests(): void {
    this.sources.clear();
    this.passages.clear();
    this.retrievalAudits.clear();
    this.initialized = true;
  }

  public setStorageFilePathForTests(filePath: string): void {
    this.storageFilePath = filePath;
  }
}

export const knowledgeStore = new KnowledgeStore();
