import {
  LearningModule,
  ModuleAssignment,
  ModuleAccessLink,
  ModuleActivity,
  ModuleAuditEvent,
  ModuleAggregateMetrics,
  ModuleLifecycleStatus,
} from '../../types/moduleManagement';
import { generateSecureToken, computeSha256 } from '../auth/cryptoUtils';

export class ModuleStore {
  public modules: Map<string, LearningModule> = new Map();
  public assignments: Map<string, ModuleAssignment> = new Map();
  public accessLinks: Map<string, ModuleAccessLink> = new Map();
  public activities: ModuleActivity[] = [];
  public auditEvents: ModuleAuditEvent[] = [];

  private isInitialized = false;

  public async initializeSeedData(): Promise<void> {
    if (this.isInitialized) return;
    this.isInitialized = true;

    // 1. Platform Module: Osmosis Required Practical 2 Lab
    const modOsmosis: LearningModule = {
      id: 'mod_plat_osmosis_rp2',
      ownerUserId: 'platform',
      ownerType: 'platform',
      ownerName: 'Nila Curriculum Team',
      title: 'AQA Required Practical 2: Osmosis in Potato Tissue',
      slug: 'aqa-required-practical-2-osmosis',
      shortDescription: 'Master percentage mass calculations, control variables, and resolution for potato chip osmosis experiments.',
      detailedDescription: 'Step-by-step diagnostic and exam practice focused on graph interpretation, identifying isotonic balance points, and converting units.',
      subject: 'Biology',
      courseId: 'aqa-bio-higher',
      examBoard: 'AQA',
      tier: 'Higher',
      level: 'GCSE',
      topicId: 'cell_biology',
      subtopic: 'Transport in Cells',
      moduleType: 'required_practical',
      difficulty: 'higher',
      objectives: [
        'Calculate percentage change in mass of plant tissue in varied sucrose concentrations.',
        'Plot and interpret concentration vs mass percentage graphs to find isotonic concentration.',
        'Distinguish control variables (temperature, surface area, volume of solution).',
      ],
      content: {
        text: 'In Required Practical 2, plant tissue (such as potato cylinders) is immersed in varying concentrations of sucrose solution. Water moves across the partially permeable cell membrane by osmosis.',
        keyPoints: [
          'Osmosis is the net diffusion of water from a dilute solution (high water concentration) to a concentrated solution (low water concentration) through a partially permeable membrane.',
          'Percentage change in mass = ((Final Mass - Initial Mass) / Initial Mass) * 100.',
          'The isotonic point is where the line of best fit crosses the x-axis (0% mass change).',
        ],
        examinerAlerts: [
          'Never just write "amount of water" — write "volume of sucrose solution".',
          'Remember: potato cylinders must be blotted dry gently with paper towel to remove surface liquid before weighing.',
        ],
        questions: [
          {
            id: 'q_osm_1',
            prompt: 'Explain why the percentage change in mass is calculated rather than just the change in mass in grams.',
            marks: 2,
            expectedKeywords: ['initial mass varies', 'allows comparison', 'starting mass'],
            modelAnswer: 'The potato cylinders will have different starting/initial masses. Calculating percentage change allows a fair comparison between them.',
          },
        ],
      },
      estimatedMinutes: 25,
      visibility: 'public',
      lifecycleStatus: 'enabled',
      publishedAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.modules.set(modOsmosis.id, modOsmosis);

    // 2. Platform Module: Active Transport vs Diffusion Diagnostic
    const modActiveTransport: LearningModule = {
      id: 'mod_plat_active_transport_diag',
      ownerUserId: 'platform',
      ownerType: 'platform',
      ownerName: 'Nila Curriculum Team',
      title: 'Diagnostic: Active Transport vs Diffusion Mechanisms',
      slug: 'active-transport-vs-diffusion',
      shortDescription: 'Targeted remediation on carrier proteins, concentration gradients, and cellular respiration energy requirements.',
      subject: 'Biology',
      courseId: 'aqa-bio-higher',
      examBoard: 'AQA',
      tier: 'Higher',
      level: 'GCSE',
      topicId: 'cell_biology',
      subtopic: 'Cell Transport',
      moduleType: 'diagnostic_assessment',
      difficulty: 'higher',
      objectives: [
        'Distinguish passive diffusion from energy-requiring active transport against a gradient.',
        'Explain root hair cell mineral absorption and small intestine glucose uptake.',
      ],
      content: {
        text: 'Active transport moves substances against their concentration gradient (from a low concentration to a high concentration). This requires energy from cellular respiration and specific protein carriers in the membrane.',
        keyPoints: [
          'Requires metabolic energy (ATP) released during cellular respiration.',
          'Occurs in root hair cells (absorbing mineral ions like nitrates) and villi (absorbing glucose into blood).',
        ],
        examinerAlerts: [
          'Do not state that active transport "creates energy" — respiration releases energy.',
        ],
      },
      estimatedMinutes: 20,
      visibility: 'public',
      lifecycleStatus: 'enabled',
      publishedAt: new Date(Date.now() - 25 * 86400000).toISOString(),
      createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.modules.set(modActiveTransport.id, modActiveTransport);

    // 3. Platform Module: Microscopy & Magnification Calculations
    const modMicroscopy: LearningModule = {
      id: 'mod_plat_microscopy_calc',
      ownerUserId: 'platform',
      ownerType: 'platform',
      ownerName: 'Nila Curriculum Team',
      title: 'Mastery: Microscopy & Formula Calculations (I = A x M)',
      slug: 'microscopy-formula-calculations',
      shortDescription: 'Convert between millimetres (mm), micrometres (µm), and nanometres (nm) with standard form.',
      subject: 'Biology',
      courseId: 'aqa-bio-higher',
      examBoard: 'AQA',
      tier: 'All',
      level: 'GCSE',
      topicId: 'cell_biology',
      subtopic: 'Microscopy',
      moduleType: 'lesson',
      difficulty: 'intermediate',
      youtubeVideoId: 'h7qs6TAoUOE',
      videoName: 'How Microscopes Reveal the Invisible World of Cells',
      duration: '7:15',
      diagramType: 'microscope',
      diagramTitle: 'Optical vs Electron Microscope Comparison',
      objectives: [
        'Apply the formula: Image Size = Actual Size * Magnification.',
        'Convert between mm, µm, and nm flawlessly.',
        'Compare light and electron microscopes in resolution and magnification.',
      ],
      content: {
        text: 'Light microscopes use light and lenses to form an image. Electron microscopes use electrons and have higher magnification and resolving power.',
        keyPoints: [
          '1 mm = 1,000 µm = 1,000,000 nm.',
          'Resolution is the ability to distinguish between two points that are close together.',
          'Magnification = Image Size / Real Size (I = M x A)',
        ],
        examinerAlerts: [
          'Always convert measurements into identical units (usually micrometres) before dividing.',
          'Do not state that electron microscopes can view living cells; the vacuum destroys living specimens.',
        ],
        practicalSteps: [
          'Place thin specimen slice on clean glass slide.',
          'Add a drop of iodine stain to highlight sub-cellular structures.',
          'Lower coverslip slowly using a mounted needle to avoid air bubbles.',
          'Select lowest-power objective lens first and use coarse focus knob.',
        ],
        youtubeVideoId: 'h7qs6TAoUOE',
        videoName: 'How Microscopes Reveal the Invisible World of Cells',
        duration: '7:15',
        diagramType: 'microscope',
        diagramTitle: 'Optical vs Electron Microscope Comparison',
        questions: [
          {
            id: 'q_mic_1',
            prompt: 'An image of a plant cell measures 40 mm in length. If the actual cell is 50 µm long, calculate the magnification.',
            marks: 3,
            expectedKeywords: ['40000', '50', 'x800', '800'],
            examinerTip: 'Convert 40 mm into 40,000 µm first. Magnification has no units, write x800.',
            modelAnswer: '40 mm = 40,000 µm. Magnification = 40,000 / 50 = x800.',
          },
        ],
        resourceLinks: [
          {
            id: 'res_mic_1',
            title: 'AQA Required Practical 1: Microscopy Guide PDF',
            url: 'https://filestore.aqa.org.uk/resources/biology/AQA-8461-PRACTICALS.PDF',
            type: 'pdf',
          },
        ],
      },
      estimatedMinutes: 30,
      visibility: 'public',
      lifecycleStatus: 'enabled',
      publishedAt: new Date(Date.now() - 20 * 86400000).toISOString(),
      createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.modules.set(modMicroscopy.id, modMicroscopy);

    // 4. Educator-Owned Module: Dr. Eleanor Vance's Custom Exam Arena Practice
    const educatorUserId = 'usr_educator_eleanor_04';
    const modEleanorExam: LearningModule = {
      id: 'mod_edu_eleanor_mitosis_01',
      ownerUserId: educatorUserId,
      ownerType: 'educator',
      ownerName: 'Dr. Eleanor Vance',
      title: 'Dr. Vance: Mitosis & Cell Cycle Exam Arena (Grade 8/9 Focus)',
      slug: 'dr-vance-mitosis-cell-cycle',
      shortDescription: 'Targeted high-tier practice questions on chromosome duplication, spindle fibers, and stem cell potency.',
      subject: 'Biology',
      courseId: 'aqa-bio-higher',
      examBoard: 'AQA',
      tier: 'Higher',
      level: 'GCSE',
      topicId: 'cell_biology',
      subtopic: 'Cell Division',
      moduleType: 'exam_practice',
      difficulty: 'grade_8_9',
      youtubeVideoId: 'v0h4Zr29Nho',
      videoName: 'Cell Division, Mitosis & Stem Cells',
      objectives: [
        'Explain the stages of the cell cycle: interphase, mitosis, cytokinesis.',
        'Evaluate therapeutic cloning advantages and ethical objections.',
      ],
      content: {
        youtubeVideoId: 'v0h4Zr29Nho',
        videoName: 'Cell Division, Mitosis & Stem Cells',
        text: 'During the cell cycle, genetic material is doubled and then divided into two identical nuclei. Before a cell divides, it grows and increases sub-cellular structures like ribosomes and mitochondria.',
        keyPoints: [
          'Interphase: DNA replicates to form two copies of each chromosome.',
          'Mitosis: One set of chromosomes is pulled to each end of the cell and the nucleus divides.',
          'Cytokinesis: Cytoplasm and cell membranes divide to form two genetically identical daughter cells.',
        ],
      },
      estimatedMinutes: 35,
      visibility: 'school_only',
      lifecycleStatus: 'enabled',
      publishedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
      createdAt: new Date(Date.now() - 12 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.modules.set(modEleanorExam.id, modEleanorExam);

    // Seed sample assignments for Alex Davies (mem_profile_alex_01)
    const alexProfileId = 'mem_profile_alex_01';
    const assign1: ModuleAssignment = {
      id: 'assign_mod_01',
      moduleId: modOsmosis.id,
      learnerProfileId: alexProfileId,
      pupilName: 'Alex Davies',
      assignedByUserId: 'usr_parent_sarah_01',
      assignedByName: 'Sarah Davies',
      enabled: true,
      assignedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    };
    this.assignments.set(assign1.id, assign1);

    const assign2: ModuleAssignment = {
      id: 'assign_mod_02',
      moduleId: modEleanorExam.id,
      learnerProfileId: alexProfileId,
      pupilName: 'Alex Davies',
      assignedByUserId: educatorUserId,
      assignedByName: 'Dr. Eleanor Vance',
      educatorAssignmentId: 'assign_eleanor_alex_01',
      enabled: true,
      assignedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    };
    this.assignments.set(assign2.id, assign2);

    // Seed sample activities
    this.activities.push(
      {
        id: 'act_01',
        moduleId: modOsmosis.id,
        learnerProfileId: alexProfileId,
        learnerName: 'Alex Davies',
        assignmentId: assign1.id,
        eventType: 'completed',
        score: 18,
        maxScore: 20,
        completionPercentage: 100,
        durationSeconds: 1240,
        occurredAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
      {
        id: 'act_02',
        moduleId: modActiveTransport.id,
        learnerProfileId: alexProfileId,
        learnerName: 'Alex Davies',
        eventType: 'completed',
        score: 15,
        maxScore: 16,
        completionPercentage: 100,
        durationSeconds: 980,
        occurredAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      },
      {
        id: 'act_03',
        moduleId: modEleanorExam.id,
        learnerProfileId: alexProfileId,
        learnerName: 'Alex Davies',
        assignmentId: assign2.id,
        eventType: 'started',
        completionPercentage: 40,
        durationSeconds: 620,
        occurredAt: new Date().toISOString(),
      }
    );

    // Seed sample active access link for Osmosis module
    const token1 = generateSecureToken(32);
    const tokenHash1 = computeSha256(token1);
    const linkOsmosis: ModuleAccessLink = {
      id: 'link_osmosis_demo_01',
      moduleId: modOsmosis.id,
      moduleTitle: modOsmosis.title,
      createdByUserId: 'platform',
      createdByName: 'Nila Admin',
      tokenHash: tokenHash1,
      shortCode: 'Ab3X9kQ',
      accessMode: 'public_anonymous',
      maximumUses: 100,
      useCount: 24,
      expiresAt: new Date(Date.now() + 14 * 86400000).toISOString(),
      lastUsedAt: new Date().toISOString(),
      createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    };
    this.accessLinks.set(linkOsmosis.id, linkOsmosis);
  }

  // --- Module CRUD ---
  public findModuleById(id: string): LearningModule | undefined {
    const mod = this.modules.get(id);
    if (!mod || mod.deletedAt) return undefined;
    return mod;
  }

  public findModuleBySlug(slug: string): LearningModule | undefined {
    for (const mod of this.modules.values()) {
      if (mod.slug === slug && !mod.deletedAt) return mod;
    }
    return undefined;
  }

  public listModules(options?: {
    ownerType?: 'platform' | 'educator';
    ownerUserId?: string;
    status?: ModuleLifecycleStatus;
    subject?: string;
    examBoard?: string;
    tier?: string;
    topicId?: string;
    search?: string;
    includeArchived?: boolean;
  }): LearningModule[] {
    let result = Array.from(this.modules.values()).filter((m) => !m.deletedAt);

    if (options) {
      if (options.ownerType) {
        result = result.filter((m) => m.ownerType === options.ownerType);
      }
      if (options.ownerUserId) {
        result = result.filter((m) => m.ownerUserId === options.ownerUserId);
      }
      if (options.status) {
        result = result.filter((m) => m.lifecycleStatus === options.status);
      } else if (!options.includeArchived) {
        result = result.filter((m) => m.lifecycleStatus !== 'archived');
      }
      if (options.topicId) {
        result = result.filter((m) => m.topicId === options.topicId);
      }
      if (options.subject) {
        result = result.filter((m) => m.subject.toLowerCase() === options.subject?.toLowerCase());
      }
      if (options.examBoard) {
        result = result.filter((m) => m.examBoard.toLowerCase() === options.examBoard?.toLowerCase());
      }
      if (options.tier && options.tier !== 'All') {
        result = result.filter((m) => m.tier === options.tier || m.tier === 'All');
      }
      if (options.search) {
        const q = options.search.toLowerCase();
        result = result.filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.shortDescription.toLowerCase().includes(q) ||
            m.topicId.toLowerCase().includes(q)
        );
      }
    }

    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public createModule(mod: LearningModule): LearningModule {
    this.modules.set(mod.id, mod);
    return mod;
  }

  public updateModule(id: string, updates: Partial<LearningModule>): LearningModule | undefined {
    const existing = this.modules.get(id);
    if (!existing || existing.deletedAt) return undefined;

    const updated: LearningModule = {
      ...existing,
      updatedAt: new Date().toISOString(),
    };

    // Apply all explicitly provided keys
    for (const key of Object.keys(updates) as Array<keyof LearningModule>) {
      (updated as any)[key] = updates[key] === null ? undefined : updates[key];
    }

    this.modules.set(id, updated);
    return updated;
  }

  public deleteModule(id: string): { success: boolean; softDeleted: boolean; error?: string } {
    const existing = this.modules.get(id);
    if (!existing) return { success: false, softDeleted: false, error: 'Module not found' };

    // Check if module has associated learning activity
    const hasActivity = this.activities.some((a) => a.moduleId === id);
    const hasAssignments = Array.from(this.assignments.values()).some((a) => a.moduleId === id);

    if (hasActivity || hasAssignments) {
      // Soft deletion / archive to preserve educational audit trail
      existing.deletedAt = new Date().toISOString();
      existing.lifecycleStatus = 'archived';
      existing.updatedAt = new Date().toISOString();
      this.modules.set(id, existing);
      return { success: true, softDeleted: true };
    }

    // Unused draft: safe permanent deletion
    this.modules.delete(id);
    return { success: true, softDeleted: false };
  }

  // --- Short-Link Access Tokens ---
  public createAccessLink(params: {
    moduleId: string;
    createdByUserId: string;
    createdByName?: string;
    accessMode: 'assigned_learners_only' | 'authenticated_users' | 'public_anonymous';
    learnerProfileId?: string;
    maximumUses?: number;
    expiresInDays?: number;
  }): { accessLink: ModuleAccessLink; rawToken: string; shortUrl: string } {
    const mod = this.modules.get(params.moduleId);
    const rawToken = generateSecureToken(32);
    const tokenHash = computeSha256(rawToken);
    const shortCode = generateSecureToken(6); // 12-char URL safe code

    const days = params.expiresInDays && params.expiresInDays > 0 && params.expiresInDays <= 90 ? params.expiresInDays : 14;
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

    const accessLink: ModuleAccessLink = {
      id: `link_${Date.now()}_${generateSecureToken(4)}`,
      moduleId: params.moduleId,
      moduleTitle: mod?.title,
      createdByUserId: params.createdByUserId,
      createdByName: params.createdByName,
      tokenHash,
      shortCode,
      accessMode: params.accessMode,
      learnerProfileId: params.learnerProfileId,
      maximumUses: params.maximumUses,
      useCount: 0,
      expiresAt,
      createdAt: new Date().toISOString(),
    };

    this.accessLinks.set(accessLink.id, accessLink);
    const shortUrl = `/m/${shortCode}?token=${rawToken}`;

    return { accessLink, rawToken, shortUrl };
  }

  public findAccessLinkByShortCode(shortCode: string): ModuleAccessLink | undefined {
    for (const link of this.accessLinks.values()) {
      if (link.shortCode === shortCode) return link;
    }
    return undefined;
  }

  public findAccessLinksForModule(moduleId: string): ModuleAccessLink[] {
    return Array.from(this.accessLinks.values())
      .filter((l) => l.moduleId === moduleId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public revokeAccessLink(linkId: string): boolean {
    const link = this.accessLinks.get(linkId);
    if (!link) return false;
    link.revokedAt = new Date().toISOString();
    this.accessLinks.set(linkId, link);
    return true;
  }

  public recordLinkUsage(linkId: string): void {
    const link = this.accessLinks.get(linkId);
    if (link) {
      link.useCount += 1;
      link.lastUsedAt = new Date().toISOString();
      this.accessLinks.set(linkId, link);
    }
  }

  // --- Assignments ---
  public assignModule(assignment: ModuleAssignment): ModuleAssignment {
    this.assignments.set(assignment.id, assignment);
    return assignment;
  }

  public findAssignmentsForLearner(learnerProfileId: string): ModuleAssignment[] {
    return Array.from(this.assignments.values()).filter((a) => a.learnerProfileId === learnerProfileId && a.enabled);
  }

  // --- Activities & Analytics ---
  public recordActivity(activity: ModuleActivity): ModuleActivity {
    this.activities.push(activity);
    return activity;
  }

  public calculateMetrics(scope: {
    role: 'administrator' | 'educator';
    userId?: string;
  }): ModuleAggregateMetrics {
    const allModules = Array.from(this.modules.values()).filter((m) => !m.deletedAt);
    const scopedModules =
      scope.role === 'administrator'
        ? allModules
        : allModules.filter((m) => m.ownerUserId === scope.userId);

    const scopedModuleIds = new Set(scopedModules.map((m) => m.id));
    const scopedActivities = this.activities.filter((a) => scopedModuleIds.has(a.moduleId));
    const scopedLinks = Array.from(this.accessLinks.values()).filter((l) => scopedModuleIds.has(l.moduleId));

    const totalModules = scopedModules.length;
    const enabledModules = scopedModules.filter((m) => m.lifecycleStatus === 'enabled').length;
    const draftModules = scopedModules.filter((m) => m.lifecycleStatus === 'draft').length;
    const disabledModules = scopedModules.filter((m) => m.lifecycleStatus === 'disabled').length;
    const archivedModules = scopedModules.filter((m) => m.lifecycleStatus === 'archived').length;
    const platformOwnedModules = scopedModules.filter((m) => m.ownerType === 'platform').length;
    const educatorOwnedModules = scopedModules.filter((m) => m.ownerType === 'educator').length;

    const totalLaunches = scopedActivities.length;
    const distinctLearners = new Set(scopedActivities.map((a) => a.learnerProfileId).filter(Boolean));
    const activeLearnersCount = distinctLearners.size;

    const completed = scopedActivities.filter((a) => a.eventType === 'completed');
    const averageCompletionRate = totalLaunches > 0 ? Math.round((completed.length / totalLaunches) * 100) : 0;

    const scored = scopedActivities.filter((a) => a.score !== undefined && a.maxScore !== undefined && a.maxScore > 0);
    const avgScore =
      scored.length > 0
        ? Math.round(
            (scored.reduce((acc, curr) => acc + ((curr.score || 0) / (curr.maxScore || 1)) * 100, 0) / scored.length)
          )
        : 0;

    const totalDurationSeconds = scopedActivities.reduce((acc, curr) => acc + (curr.durationSeconds || 0), 0);
    const averageTimeSpentMinutes =
      totalLaunches > 0 ? Math.round(totalDurationSeconds / totalLaunches / 60) : 0;

    const now = Date.now();
    const sevenDaysFromNow = now + 7 * 86400000;
    const activeAccessLinks = scopedLinks.filter((l) => !l.revokedAt && new Date(l.expiresAt).getTime() > now).length;
    const expiringSoonLinks = scopedLinks.filter(
      (l) => !l.revokedAt && new Date(l.expiresAt).getTime() > now && new Date(l.expiresAt).getTime() <= sevenDaysFromNow
    ).length;
    const expiredLinks = scopedLinks.filter((l) => !l.revokedAt && new Date(l.expiresAt).getTime() <= now).length;

    // 1. Group activities by moduleId and learnerProfileId
    const moduleActivityMap = new Map<string, { launches: number; scores: number[]; completions: number[] }>();
    const learnerPerformanceMap = new Map<string, { scores: number[]; completions: number[] }>();

    for (const act of scopedActivities) {
      if (!moduleActivityMap.has(act.moduleId)) {
        moduleActivityMap.set(act.moduleId, { launches: 0, scores: [], completions: [] });
      }
      const mStats = moduleActivityMap.get(act.moduleId)!;
      mStats.launches += 1;
      mStats.completions.push(act.completionPercentage !== undefined ? act.completionPercentage : (act.eventType === 'completed' ? 100 : 0));
      if (act.score !== undefined && act.maxScore !== undefined && act.maxScore > 0) {
        mStats.scores.push((act.score / act.maxScore) * 100);
      }

      if (act.learnerProfileId) {
        if (!learnerPerformanceMap.has(act.learnerProfileId)) {
          learnerPerformanceMap.set(act.learnerProfileId, { scores: [], completions: [] });
        }
        const lStats = learnerPerformanceMap.get(act.learnerProfileId)!;
        lStats.completions.push(act.completionPercentage !== undefined ? act.completionPercentage : (act.eventType === 'completed' ? 100 : 0));
        if (act.score !== undefined && act.maxScore !== undefined && act.maxScore > 0) {
          lStats.scores.push((act.score / act.maxScore) * 100);
        }
      }
    }

    // 2. Identify real Most Used Module (highest launches)
    let mostUsedModuleTitle: string | undefined = undefined;
    let maxLaunches = 0;
    for (const [modId, stats] of moduleActivityMap.entries()) {
      if (stats.launches > maxLaunches) {
        maxLaunches = stats.launches;
        const mod = this.modules.get(modId);
        if (mod) mostUsedModuleTitle = mod.title;
      }
    }

    // 3. Identify real Highest Performing Module (highest avg score among modules with scored attempts)
    let highestPerformingModuleTitle: string | undefined = undefined;
    let maxAvgScore = -1;
    for (const [modId, stats] of moduleActivityMap.entries()) {
      if (stats.scores.length > 0) {
        const avg = stats.scores.reduce((a, b) => a + b, 0) / stats.scores.length;
        if (avg > maxAvgScore) {
          maxAvgScore = avg;
          const mod = this.modules.get(modId);
          if (mod) highestPerformingModuleTitle = mod.title;
        }
      }
    }

    // 4. Identify real Lowest Completion Module (lowest avg completion among modules with launches)
    let lowestCompletionModuleTitle: string | undefined = undefined;
    let minAvgCompletion = 101;
    for (const [modId, stats] of moduleActivityMap.entries()) {
      if (stats.launches > 0 && stats.completions.length > 0) {
        const avg = stats.completions.reduce((a, b) => a + b, 0) / stats.completions.length;
        if (avg < minAvgCompletion) {
          minAvgCompletion = avg;
          const mod = this.modules.get(modId);
          if (mod) lowestCompletionModuleTitle = mod.title;
        }
      }
    }

    // 5. Calculate real count of learners needing additional support (avg score < 50% or avg completion < 50%)
    let learnersRequiringSupportCount = 0;
    for (const [, lStats] of learnerPerformanceMap.entries()) {
      const avgScore = lStats.scores.length > 0 ? lStats.scores.reduce((a, b) => a + b, 0) / lStats.scores.length : 100;
      const avgCompletion = lStats.completions.length > 0 ? lStats.completions.reduce((a, b) => a + b, 0) / lStats.completions.length : 100;
      if (avgScore < 50 || avgCompletion < 50) {
        learnersRequiringSupportCount++;
      }
    }

    return {
      totalModules,
      enabledModules,
      draftModules,
      disabledModules,
      archivedModules,
      platformOwnedModules,
      educatorOwnedModules,
      totalLaunches,
      activeLearnersCount,
      averageCompletionRate,
      averageScorePercentage: avgScore,
      averageTimeSpentMinutes,
      activeAccessLinks,
      expiringSoonLinks,
      expiredLinks,
      mostUsedModuleTitle,
      highestPerformingModuleTitle,
      lowestCompletionModuleTitle,
      learnersRequiringSupportCount,
      periodDescription: 'Last 30 Days',
      lastCalculatedAt: new Date().toISOString(),
    };
  }

  public logAuditEvent(event: ModuleAuditEvent): void {
    this.auditEvents.push(event);
  }
}

export const moduleStore = new ModuleStore();
