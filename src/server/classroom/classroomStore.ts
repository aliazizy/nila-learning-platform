import fs from 'node:fs';
import path from 'node:path';
import { ClassroomSession } from '../../types/classroomManagement';

export class ClassroomStore {
  public sessions = new Map<string, ClassroomSession>();
  private storageFilePath = path.resolve(process.cwd(), process.env.CLASSROOM_STORE_PATH || '.classroom_store_data.json');
  private initialized = false;
  private persistQueue: Promise<void> = Promise.resolve();

  async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    if (!fs.existsSync(this.storageFilePath)) return;
    try {
      const data = JSON.parse(await fs.promises.readFile(this.storageFilePath, 'utf8'));
      this.sessions = new Map(data.sessions || []);
    } catch (error) {
      console.warn('Could not load classroom store snapshot:', error);
    }
  }

  async persist(): Promise<void> {
    this.persistQueue = this.persistQueue.then(async () => {
      const temporaryPath = `${this.storageFilePath}.${process.pid}.${Date.now()}.tmp`;
      await fs.promises.writeFile(temporaryPath, JSON.stringify({ sessions: Array.from(this.sessions.entries()) }, null, 2), 'utf8');
      await fs.promises.rename(temporaryPath, this.storageFilePath);
    }).catch((error) => console.warn('Could not persist classroom snapshot:', error));
    return this.persistQueue;
  }

  create(session: ClassroomSession): ClassroomSession {
    this.sessions.set(session.id, session);
    void this.persist();
    return session;
  }

  find(id: string): ClassroomSession | undefined { return this.sessions.get(id); }

  update(id: string, updates: Partial<ClassroomSession>): ClassroomSession | undefined {
    const current = this.sessions.get(id);
    if (!current) return undefined;
    const updated = { ...current, ...updates, id: current.id, learnerProfileId: current.learnerProfileId, updatedAt: new Date().toISOString() };
    this.sessions.set(id, updated);
    void this.persist();
    return updated;
  }

  forLearner(learnerProfileId: string): ClassroomSession[] {
    return Array.from(this.sessions.values()).filter((session) => session.learnerProfileId === learnerProfileId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  resetForTests(): void { this.sessions.clear(); this.initialized = true; }
  setStorageFilePathForTests(filePath: string): void { this.storageFilePath = filePath; }
}

export const classroomStore = new ClassroomStore();

