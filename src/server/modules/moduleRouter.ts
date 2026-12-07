import { Router, Request, Response } from 'express';
import { moduleStore } from './moduleStore';
import { userStore } from '../auth/userStore';
import { requireAuth } from '../auth/authRouter';
import {
  canViewModule,
  canCreateModule,
  canEditModule,
  canEnableModule,
  canDisableModule,
  canArchiveModule,
  canDeleteModule,
  canAssignModule,
  canManageModuleAccessLinks,
  canViewModuleAnalytics,
  canAccessLearnerProfile,
} from '../auth/authorization';
import { computeSha256, anonymizeIpAddress, generateSecureToken } from '../auth/cryptoUtils';
import {
  LearningModule,
  ModuleContent,
  ModuleAssignment,
  ModuleAccessLink,
  ModuleActivity,
  ModuleLifecycleStatus,
} from '../../types/moduleManagement';
import { User } from '../../types/userManagement';

export const moduleRouter = Router();

// ============================================================================
// 1. ADMINISTRATOR MODULE API
// ============================================================================

moduleRouter.get('/admin/modules', requireAuth(['administrator']), (req: Request, res: Response) => {
  const { status, subject, examBoard, tier, search } = req.query;
  const modules = moduleStore.listModules({
    status: status as ModuleLifecycleStatus,
    subject: typeof subject === 'string' ? subject : undefined,
    examBoard: typeof examBoard === 'string' ? examBoard : undefined,
    tier: typeof tier === 'string' ? tier : undefined,
    search: typeof search === 'string' ? search : undefined,
    includeArchived: true,
  });

  res.json({ total: modules.length, modules });
});

moduleRouter.get('/admin/modules/analytics', requireAuth(['administrator']), (req: Request, res: Response) => {
  const metrics = moduleStore.calculateMetrics({ role: 'administrator' });
  res.json({ metrics });
});

moduleRouter.post('/admin/modules', requireAuth(['administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const {
    title,
    shortDescription,
    detailedDescription,
    subject = 'Biology',
    courseId = 'aqa-bio-higher',
    examBoard = 'AQA',
    tier = 'Higher',
    level = 'GCSE',
    topicId = 'cell_biology',
    subtopic,
    moduleType = 'lesson',
    difficulty = 'higher',
    objectives = [],
    content = { text: '' },
    estimatedMinutes = 25,
    visibility = 'public',
    youtubeVideoId,
    videoName,
    duration,
    videoNotes,
    diagramType,
    diagramTitle,
    diagramDescription,
    practicalSteps,
    questions,
    resourceLinks,
  } = req.body || {};

  if (!title || !shortDescription) {
    return res.status(400).json({ error: 'Title and short description are required' });
  }

  const slug = String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const normalizedContent: ModuleContent = {
    ...(typeof content === 'object' && content !== null ? content : { text: String(content || '') }),
  };
  if (youtubeVideoId !== undefined) normalizedContent.youtubeVideoId = youtubeVideoId ? String(youtubeVideoId).trim() : undefined;
  if (videoName !== undefined) normalizedContent.videoName = videoName ? String(videoName).trim() : undefined;
  if (duration !== undefined) normalizedContent.duration = duration ? String(duration).trim() : undefined;
  if (videoNotes !== undefined) normalizedContent.videoNotes = videoNotes ? String(videoNotes).trim() : undefined;
  if (diagramType !== undefined) normalizedContent.diagramType = diagramType ? String(diagramType).trim() : undefined;
  if (diagramTitle !== undefined) normalizedContent.diagramTitle = diagramTitle ? String(diagramTitle).trim() : undefined;
  if (diagramDescription !== undefined) normalizedContent.diagramDescription = diagramDescription ? String(diagramDescription).trim() : undefined;
  if (practicalSteps !== undefined && Array.isArray(practicalSteps)) normalizedContent.practicalSteps = practicalSteps;
  if (questions !== undefined && Array.isArray(questions)) normalizedContent.questions = questions;
  if (resourceLinks !== undefined && Array.isArray(resourceLinks)) normalizedContent.resourceLinks = resourceLinks;

  const newModule: LearningModule = {
    id: `mod_plat_${Date.now()}_${generateSecureToken(4)}`,
    ownerUserId: 'platform',
    ownerType: 'platform',
    ownerName: 'Nila Curriculum Team',
    title: String(title).trim(),
    slug,
    shortDescription: String(shortDescription).trim(),
    detailedDescription: detailedDescription ? String(detailedDescription).trim() : undefined,
    subject,
    courseId,
    examBoard,
    tier,
    level,
    topicId,
    subtopic,
    moduleType,
    difficulty,
    objectives: Array.isArray(objectives) ? objectives : [],
    content: normalizedContent,
    youtubeVideoId: normalizedContent.youtubeVideoId,
    videoName: normalizedContent.videoName,
    duration: normalizedContent.duration,
    diagramType: normalizedContent.diagramType,
    diagramTitle: normalizedContent.diagramTitle,
    resourceLinks: normalizedContent.resourceLinks,
    estimatedMinutes: Number(estimatedMinutes) || 25,
    visibility,
    lifecycleStatus: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  moduleStore.createModule(newModule);
  moduleStore.logAuditEvent({
    id: `audit_mod_${Date.now()}`,
    actorUserId: caller.id,
    actorRole: caller.primaryRole,
    moduleId: newModule.id,
    eventType: 'MODULE_CREATED',
    payload: { title: newModule.title, ownerType: 'platform' },
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({ module: newModule });
});

moduleRouter.get('/admin/modules/:id', requireAuth(['administrator']), (req: Request, res: Response) => {
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) {
    return res.status(404).json({ error: 'Module not found' });
  }
  const links = moduleStore.findAccessLinksForModule(mod.id);
  res.json({ module: mod, accessLinks: links });
});

moduleRouter.patch('/admin/modules/:id', requireAuth(['administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) {
    return res.status(404).json({ error: 'Module not found' });
  }

  const {
    title,
    shortDescription,
    detailedDescription,
    subject,
    courseId,
    examBoard,
    tier,
    level,
    topicId,
    subtopic,
    moduleType,
    difficulty,
    objectives,
    content,
    estimatedMinutes,
    visibility,
    youtubeVideoId,
    videoName,
    duration,
    videoNotes,
    diagramType,
    diagramTitle,
    diagramDescription,
    practicalSteps,
    questions,
    resourceLinks,
  } = req.body || {};

  const cleanUpdates: Partial<LearningModule> = {};
  if (title !== undefined) cleanUpdates.title = String(title).trim();
  if (shortDescription !== undefined) cleanUpdates.shortDescription = String(shortDescription).trim();
  if (detailedDescription !== undefined) cleanUpdates.detailedDescription = detailedDescription ? String(detailedDescription).trim() : undefined;
  if (subject !== undefined) cleanUpdates.subject = subject;
  if (courseId !== undefined) cleanUpdates.courseId = courseId;
  if (examBoard !== undefined) cleanUpdates.examBoard = examBoard;
  if (tier !== undefined) cleanUpdates.tier = tier;
  if (level !== undefined) cleanUpdates.level = level;
  if (topicId !== undefined) cleanUpdates.topicId = topicId;
  if (subtopic !== undefined) cleanUpdates.subtopic = subtopic ? String(subtopic).trim() : undefined;
  if (moduleType !== undefined) cleanUpdates.moduleType = moduleType;
  if (difficulty !== undefined) cleanUpdates.difficulty = difficulty;
  if (objectives !== undefined && Array.isArray(objectives)) cleanUpdates.objectives = objectives;
  if (estimatedMinutes !== undefined) cleanUpdates.estimatedMinutes = Number(estimatedMinutes);
  if (visibility !== undefined) cleanUpdates.visibility = visibility;

  // Merge or overwrite content updates safely
  const existingContent: ModuleContent = mod.content || { text: '' };
  const incomingContent: any = typeof content === 'object' && content !== null ? content : (content !== undefined ? { text: String(content) } : {});

  const updatedContent: ModuleContent = {
    text: incomingContent.text !== undefined ? String(incomingContent.text).trim() : existingContent.text,
    keyPoints: Array.isArray(incomingContent.keyPoints) ? incomingContent.keyPoints : existingContent.keyPoints,
    examinerAlerts: Array.isArray(incomingContent.examinerAlerts) ? incomingContent.examinerAlerts : existingContent.examinerAlerts,
    practicalSteps: Array.isArray(practicalSteps) ? practicalSteps : (Array.isArray(incomingContent.practicalSteps) ? incomingContent.practicalSteps : existingContent.practicalSteps),
    questions: Array.isArray(questions) ? questions : (Array.isArray(incomingContent.questions) ? incomingContent.questions : existingContent.questions),
    resourceLinks: Array.isArray(resourceLinks) ? resourceLinks : (Array.isArray(incomingContent.resourceLinks) ? incomingContent.resourceLinks : existingContent.resourceLinks),
    videoNotes: videoNotes !== undefined ? (videoNotes ? String(videoNotes).trim() : undefined) : (incomingContent.videoNotes !== undefined ? (incomingContent.videoNotes ? String(incomingContent.videoNotes).trim() : undefined) : existingContent.videoNotes),
    diagramDescription: diagramDescription !== undefined ? (diagramDescription ? String(diagramDescription).trim() : undefined) : (incomingContent.diagramDescription !== undefined ? (incomingContent.diagramDescription ? String(incomingContent.diagramDescription).trim() : undefined) : existingContent.diagramDescription),
  };

  // Video fields (clearing supported if passed as null, empty string, or undefined in payload)
  if (youtubeVideoId !== undefined) {
    const vId = youtubeVideoId ? String(youtubeVideoId).trim() : undefined;
    updatedContent.youtubeVideoId = vId;
    cleanUpdates.youtubeVideoId = vId;
  } else if ('youtubeVideoId' in incomingContent) {
    const vId = incomingContent.youtubeVideoId ? String(incomingContent.youtubeVideoId).trim() : undefined;
    updatedContent.youtubeVideoId = vId;
    cleanUpdates.youtubeVideoId = vId;
  }

  if (videoName !== undefined) {
    const vName = videoName ? String(videoName).trim() : undefined;
    updatedContent.videoName = vName;
    cleanUpdates.videoName = vName;
  } else if ('videoName' in incomingContent) {
    const vName = incomingContent.videoName ? String(incomingContent.videoName).trim() : undefined;
    updatedContent.videoName = vName;
    cleanUpdates.videoName = vName;
  }

  if (duration !== undefined) {
    const dur = duration ? String(duration).trim() : undefined;
    updatedContent.duration = dur;
    cleanUpdates.duration = dur;
  } else if ('duration' in incomingContent) {
    const dur = incomingContent.duration ? String(incomingContent.duration).trim() : undefined;
    updatedContent.duration = dur;
    cleanUpdates.duration = dur;
  }

  // Diagram fields (clearing supported if passed as null, empty string, or 'none')
  if (diagramType !== undefined) {
    const dType = diagramType && diagramType !== 'none' ? String(diagramType).trim() : undefined;
    updatedContent.diagramType = dType;
    cleanUpdates.diagramType = dType;
  } else if ('diagramType' in incomingContent) {
    const dType = incomingContent.diagramType && incomingContent.diagramType !== 'none' ? String(incomingContent.diagramType).trim() : undefined;
    updatedContent.diagramType = dType;
    cleanUpdates.diagramType = dType;
  }

  if (diagramTitle !== undefined) {
    const dTitle = diagramTitle ? String(diagramTitle).trim() : undefined;
    updatedContent.diagramTitle = dTitle;
    cleanUpdates.diagramTitle = dTitle;
  } else if ('diagramTitle' in incomingContent) {
    const dTitle = incomingContent.diagramTitle ? String(incomingContent.diagramTitle).trim() : undefined;
    updatedContent.diagramTitle = dTitle;
    cleanUpdates.diagramTitle = dTitle;
  }

  if (updatedContent.resourceLinks !== undefined) {
    cleanUpdates.resourceLinks = updatedContent.resourceLinks;
  }

  cleanUpdates.content = updatedContent;

  const updated = moduleStore.updateModule(mod.id, cleanUpdates);
  res.json({ module: updated });
});

moduleRouter.post('/admin/modules/:id/duplicate', requireAuth(['administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  const duplicated: LearningModule = {
    ...mod,
    id: `mod_plat_${Date.now()}_${generateSecureToken(4)}`,
    title: `${mod.title} (Copy)`,
    slug: `${mod.slug}-copy-${Date.now().toString().slice(-4)}`,
    lifecycleStatus: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    publishedAt: undefined,
  };

  moduleStore.createModule(duplicated);
  res.status(201).json({ module: duplicated });
});

moduleRouter.post('/admin/modules/:id/enable', requireAuth(['administrator']), (req: Request, res: Response) => {
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  const updated = moduleStore.updateModule(mod.id, {
    lifecycleStatus: 'enabled',
    administrativeRestriction: false,
    administrativeRestrictionReason: undefined,
    publishedAt: mod.publishedAt || new Date().toISOString(),
  });

  res.json({ module: updated });
});

moduleRouter.post('/admin/modules/:id/disable', requireAuth(['administrator']), (req: Request, res: Response) => {
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  const updated = moduleStore.updateModule(mod.id, { lifecycleStatus: 'disabled' });
  res.json({ module: updated });
});

moduleRouter.post('/admin/modules/:id/archive', requireAuth(['administrator']), (req: Request, res: Response) => {
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  const updated = moduleStore.updateModule(mod.id, {
    lifecycleStatus: 'archived',
    archivedAt: new Date().toISOString(),
  });
  res.json({ module: updated });
});

moduleRouter.post('/admin/modules/:id/restore', requireAuth(['administrator']), (req: Request, res: Response) => {
  const mod = moduleStore.modules.get(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  const updated = moduleStore.updateModule(mod.id, {
    lifecycleStatus: 'draft',
    deletedAt: undefined,
    archivedAt: undefined,
  });
  res.json({ module: updated });
});

moduleRouter.post('/admin/modules/:id/restrict', requireAuth(['administrator']), (req: Request, res: Response) => {
  const { reason } = req.body || {};
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  const updated = moduleStore.updateModule(mod.id, {
    administrativeRestriction: true,
    administrativeRestrictionReason: reason ? String(reason).trim() : 'Under administrative review',
    lifecycleStatus: 'disabled',
  });

  res.json({ module: updated });
});

moduleRouter.delete('/admin/modules/:id', requireAuth(['administrator']), (req: Request, res: Response) => {
  const result = moduleStore.deleteModule(req.params.id);
  if (!result.success) {
    return res.status(404).json({ error: result.error });
  }
  res.json({
    status: 'ok',
    softDeleted: result.softDeleted,
    message: result.softDeleted
      ? 'Module has existing learning activities and was archived rather than permanently destroyed.'
      : 'Unused draft module permanently removed.',
  });
});

// ============================================================================
// 2. EDUCATOR MODULE API
// ============================================================================

moduleRouter.get('/educator/modules', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const modules = moduleStore.listModules({
    ownerUserId: caller.id,
    includeArchived: true,
  });

  res.json({ total: modules.length, modules });
});

moduleRouter.get('/educator/modules/analytics', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const metrics = moduleStore.calculateMetrics({
    role: 'educator',
    userId: caller.id,
  });
  res.json({ metrics });
});

moduleRouter.post('/educator/modules', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const {
    title,
    shortDescription,
    detailedDescription,
    subject = 'Biology',
    courseId = 'aqa-bio-higher',
    examBoard = 'AQA',
    tier = 'Higher',
    level = 'GCSE',
    topicId = 'cell_biology',
    subtopic,
    moduleType = 'exam_practice',
    difficulty = 'higher',
    objectives = [],
    content = { text: '' },
    estimatedMinutes = 30,
    visibility = 'school_only',
    youtubeVideoId,
    videoName,
    duration,
    videoNotes,
    diagramType,
    diagramTitle,
    diagramDescription,
    practicalSteps,
    questions,
    resourceLinks,
  } = req.body || {};

  if (!title || !shortDescription) {
    return res.status(400).json({ error: 'Title and short description are required' });
  }

  const slug = String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const normalizedContent: ModuleContent = {
    ...(typeof content === 'object' && content !== null ? content : { text: String(content || '') }),
  };
  if (youtubeVideoId !== undefined) normalizedContent.youtubeVideoId = youtubeVideoId ? String(youtubeVideoId).trim() : undefined;
  if (videoName !== undefined) normalizedContent.videoName = videoName ? String(videoName).trim() : undefined;
  if (duration !== undefined) normalizedContent.duration = duration ? String(duration).trim() : undefined;
  if (videoNotes !== undefined) normalizedContent.videoNotes = videoNotes ? String(videoNotes).trim() : undefined;
  if (diagramType !== undefined) normalizedContent.diagramType = diagramType ? String(diagramType).trim() : undefined;
  if (diagramTitle !== undefined) normalizedContent.diagramTitle = diagramTitle ? String(diagramTitle).trim() : undefined;
  if (diagramDescription !== undefined) normalizedContent.diagramDescription = diagramDescription ? String(diagramDescription).trim() : undefined;
  if (practicalSteps !== undefined && Array.isArray(practicalSteps)) normalizedContent.practicalSteps = practicalSteps;
  if (questions !== undefined && Array.isArray(questions)) normalizedContent.questions = questions;
  if (resourceLinks !== undefined && Array.isArray(resourceLinks)) normalizedContent.resourceLinks = resourceLinks;

  const newModule: LearningModule = {
    id: `mod_edu_${Date.now()}_${generateSecureToken(4)}`,
    ownerUserId: caller.id,
    ownerType: 'educator',
    ownerName: `${caller.firstName} ${caller.lastName}`,
    title: String(title).trim(),
    slug,
    shortDescription: String(shortDescription).trim(),
    detailedDescription: detailedDescription ? String(detailedDescription).trim() : undefined,
    subject,
    courseId,
    examBoard,
    tier,
    level,
    topicId,
    subtopic,
    moduleType,
    difficulty,
    objectives: Array.isArray(objectives) ? objectives : [],
    content: normalizedContent,
    youtubeVideoId: normalizedContent.youtubeVideoId,
    videoName: normalizedContent.videoName,
    duration: normalizedContent.duration,
    diagramType: normalizedContent.diagramType,
    diagramTitle: normalizedContent.diagramTitle,
    resourceLinks: normalizedContent.resourceLinks,
    estimatedMinutes: Number(estimatedMinutes) || 30,
    visibility,
    lifecycleStatus: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  moduleStore.createModule(newModule);
  res.status(201).json({ module: newModule });
});

moduleRouter.get('/educator/modules/:id', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);

  if (!mod) return res.status(404).json({ error: 'Module not found' });
  if (caller.primaryRole !== 'administrator' && mod.ownerUserId !== caller.id) {
    return res.status(404).json({ error: 'Module not found' }); // 404 to avoid enumeration
  }

  const links = moduleStore.findAccessLinksForModule(mod.id);
  res.json({ module: mod, accessLinks: links });
});

moduleRouter.patch('/educator/modules/:id', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);

  if (!mod) return res.status(404).json({ error: 'Module not found' });
  if (!canEditModule(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden: You cannot edit another educator’s module' });
  }

  const {
    title,
    shortDescription,
    detailedDescription,
    subject,
    courseId,
    examBoard,
    tier,
    level,
    topicId,
    subtopic,
    moduleType,
    difficulty,
    objectives,
    content,
    estimatedMinutes,
    visibility,
    youtubeVideoId,
    videoName,
    duration,
    videoNotes,
    diagramType,
    diagramTitle,
    diagramDescription,
    practicalSteps,
    questions,
    resourceLinks,
  } = req.body || {};

  const cleanUpdates: Partial<LearningModule> = {};
  if (title !== undefined) cleanUpdates.title = String(title).trim();
  if (shortDescription !== undefined) cleanUpdates.shortDescription = String(shortDescription).trim();
  if (detailedDescription !== undefined) cleanUpdates.detailedDescription = detailedDescription ? String(detailedDescription).trim() : undefined;
  if (subject !== undefined) cleanUpdates.subject = subject;
  if (courseId !== undefined) cleanUpdates.courseId = courseId;
  if (examBoard !== undefined) cleanUpdates.examBoard = examBoard;
  if (tier !== undefined) cleanUpdates.tier = tier;
  if (level !== undefined) cleanUpdates.level = level;
  if (topicId !== undefined) cleanUpdates.topicId = topicId;
  if (subtopic !== undefined) cleanUpdates.subtopic = subtopic ? String(subtopic).trim() : undefined;
  if (moduleType !== undefined) cleanUpdates.moduleType = moduleType;
  if (difficulty !== undefined) cleanUpdates.difficulty = difficulty;
  if (objectives !== undefined && Array.isArray(objectives)) cleanUpdates.objectives = objectives;
  if (estimatedMinutes !== undefined) cleanUpdates.estimatedMinutes = Number(estimatedMinutes);
  if (visibility !== undefined) cleanUpdates.visibility = visibility;

  // Merge or overwrite content updates safely
  const existingContent: ModuleContent = mod.content || { text: '' };
  const incomingContent: any = typeof content === 'object' && content !== null ? content : (content !== undefined ? { text: String(content) } : {});

  const updatedContent: ModuleContent = {
    text: incomingContent.text !== undefined ? String(incomingContent.text).trim() : existingContent.text,
    keyPoints: Array.isArray(incomingContent.keyPoints) ? incomingContent.keyPoints : existingContent.keyPoints,
    examinerAlerts: Array.isArray(incomingContent.examinerAlerts) ? incomingContent.examinerAlerts : existingContent.examinerAlerts,
    practicalSteps: Array.isArray(practicalSteps) ? practicalSteps : (Array.isArray(incomingContent.practicalSteps) ? incomingContent.practicalSteps : existingContent.practicalSteps),
    questions: Array.isArray(questions) ? questions : (Array.isArray(incomingContent.questions) ? incomingContent.questions : existingContent.questions),
    resourceLinks: Array.isArray(resourceLinks) ? resourceLinks : (Array.isArray(incomingContent.resourceLinks) ? incomingContent.resourceLinks : existingContent.resourceLinks),
    videoNotes: videoNotes !== undefined ? (videoNotes ? String(videoNotes).trim() : undefined) : (incomingContent.videoNotes !== undefined ? (incomingContent.videoNotes ? String(incomingContent.videoNotes).trim() : undefined) : existingContent.videoNotes),
    diagramDescription: diagramDescription !== undefined ? (diagramDescription ? String(diagramDescription).trim() : undefined) : (incomingContent.diagramDescription !== undefined ? (incomingContent.diagramDescription ? String(incomingContent.diagramDescription).trim() : undefined) : existingContent.diagramDescription),
  };

  // Video fields (clearing supported if passed as null, empty string, or undefined in payload)
  if (youtubeVideoId !== undefined) {
    const vId = youtubeVideoId ? String(youtubeVideoId).trim() : undefined;
    updatedContent.youtubeVideoId = vId;
    cleanUpdates.youtubeVideoId = vId;
  } else if ('youtubeVideoId' in incomingContent) {
    const vId = incomingContent.youtubeVideoId ? String(incomingContent.youtubeVideoId).trim() : undefined;
    updatedContent.youtubeVideoId = vId;
    cleanUpdates.youtubeVideoId = vId;
  }

  if (videoName !== undefined) {
    const vName = videoName ? String(videoName).trim() : undefined;
    updatedContent.videoName = vName;
    cleanUpdates.videoName = vName;
  } else if ('videoName' in incomingContent) {
    const vName = incomingContent.videoName ? String(incomingContent.videoName).trim() : undefined;
    updatedContent.videoName = vName;
    cleanUpdates.videoName = vName;
  }

  if (duration !== undefined) {
    const dur = duration ? String(duration).trim() : undefined;
    updatedContent.duration = dur;
    cleanUpdates.duration = dur;
  } else if ('duration' in incomingContent) {
    const dur = incomingContent.duration ? String(incomingContent.duration).trim() : undefined;
    updatedContent.duration = dur;
    cleanUpdates.duration = dur;
  }

  // Diagram fields (clearing supported if passed as null, empty string, or 'none')
  if (diagramType !== undefined) {
    const dType = diagramType && diagramType !== 'none' ? String(diagramType).trim() : undefined;
    updatedContent.diagramType = dType;
    cleanUpdates.diagramType = dType;
  } else if ('diagramType' in incomingContent) {
    const dType = incomingContent.diagramType && incomingContent.diagramType !== 'none' ? String(incomingContent.diagramType).trim() : undefined;
    updatedContent.diagramType = dType;
    cleanUpdates.diagramType = dType;
  }

  if (diagramTitle !== undefined) {
    const dTitle = diagramTitle ? String(diagramTitle).trim() : undefined;
    updatedContent.diagramTitle = dTitle;
    cleanUpdates.diagramTitle = dTitle;
  } else if ('diagramTitle' in incomingContent) {
    const dTitle = incomingContent.diagramTitle ? String(incomingContent.diagramTitle).trim() : undefined;
    updatedContent.diagramTitle = dTitle;
    cleanUpdates.diagramTitle = dTitle;
  }

  if (updatedContent.resourceLinks !== undefined) {
    cleanUpdates.resourceLinks = updatedContent.resourceLinks;
  }

  cleanUpdates.content = updatedContent;

  const updated = moduleStore.updateModule(mod.id, cleanUpdates);
  res.json({ module: updated });
});

moduleRouter.post('/educator/modules/:id/duplicate', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });
  if (caller.primaryRole !== 'administrator' && mod.ownerUserId !== caller.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const duplicated: LearningModule = {
    ...mod,
    id: `mod_edu_${Date.now()}_${generateSecureToken(4)}`,
    ownerUserId: caller.id,
    ownerName: `${caller.firstName} ${caller.lastName}`,
    title: `${mod.title} (Copy)`,
    slug: `${mod.slug}-copy-${Date.now().toString().slice(-4)}`,
    lifecycleStatus: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    publishedAt: undefined,
  };

  moduleStore.createModule(duplicated);
  res.status(201).json({ module: duplicated });
});

moduleRouter.post('/educator/modules/:id/enable', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  const authResult = canEnableModule(caller, mod);
  if (!authResult.allowed) {
    return res.status(403).json({ error: authResult.reason || 'Forbidden' });
  }

  const updated = moduleStore.updateModule(mod.id, {
    lifecycleStatus: 'enabled',
    publishedAt: mod.publishedAt || new Date().toISOString(),
  });
  res.json({ module: updated });
});

moduleRouter.post('/educator/modules/:id/disable', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });
  if (!canDisableModule(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const updated = moduleStore.updateModule(mod.id, { lifecycleStatus: 'disabled' });
  res.json({ module: updated });
});

moduleRouter.post('/educator/modules/:id/archive', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });
  if (!canArchiveModule(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const updated = moduleStore.updateModule(mod.id, {
    lifecycleStatus: 'archived',
    archivedAt: new Date().toISOString(),
  });
  res.json({ module: updated });
});

moduleRouter.delete('/educator/modules/:id', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  const authResult = canDeleteModule(caller, mod);
  if (!authResult.allowed) {
    return res.status(403).json({ error: authResult.reason });
  }

  const result = moduleStore.deleteModule(mod.id);
  res.json({ status: 'ok', message: 'Module removed' });
});

moduleRouter.post('/educator/modules/:id/assignments', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const { learnerProfileId, dueAt } = req.body || {};
  const mod = moduleStore.findModuleById(req.params.id);

  if (!mod) return res.status(404).json({ error: 'Module not found' });
  if (!learnerProfileId) return res.status(400).json({ error: 'learnerProfileId is required' });

  if (!canAssignModule(caller, mod, String(learnerProfileId))) {
    return res.status(403).json({
      error: 'Forbidden: You cannot assign modules to a learner without an active educator assignment.',
    });
  }

  const assignment: ModuleAssignment = {
    id: `assign_mod_${Date.now()}_${generateSecureToken(4)}`,
    moduleId: mod.id,
    learnerProfileId: String(learnerProfileId),
    assignedByUserId: caller.id,
    assignedByName: `${caller.firstName} ${caller.lastName}`,
    dueAt: dueAt ? String(dueAt) : undefined,
    enabled: true,
    assignedAt: new Date().toISOString(),
  };

  moduleStore.assignModule(assignment);
  res.status(201).json({ assignment });
});

// ============================================================================
// 3. SHORT-LINK ACCESS TOKENS & PUBLIC LAUNCHER
// ============================================================================

moduleRouter.get('/modules/:id/access-links', requireAuth(), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  if (!canManageModuleAccessLinks(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const links = moduleStore.findAccessLinksForModule(mod.id);
  res.json({ links });
});

moduleRouter.post('/modules/:id/access-links', requireAuth(), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  if (!canManageModuleAccessLinks(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const { accessMode = 'authenticated_users', learnerProfileId, maximumUses, expiresInDays = 14 } = req.body || {};

  const created = moduleStore.createAccessLink({
    moduleId: mod.id,
    createdByUserId: caller.id,
    createdByName: `${caller.firstName} ${caller.lastName}`,
    accessMode,
    learnerProfileId: learnerProfileId ? String(learnerProfileId) : undefined,
    maximumUses: maximumUses ? Number(maximumUses) : undefined,
    expiresInDays: Number(expiresInDays) || 14,
  });

  res.status(201).json({
    accessLink: created.accessLink,
    shortUrl: created.shortUrl,
    token: created.rawToken,
    message: 'Short link created. Full URL is returned once and secret token is hashed in storage.',
  });
});

moduleRouter.post('/modules/:id/access-links/:linkId/revoke', requireAuth(), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod) return res.status(404).json({ error: 'Module not found' });

  // [P1 Fix] Cross-Module IDOR: Verify link belongs to this module before revocation
  const link = moduleStore.accessLinks.get(req.params.linkId);
  if (!link || link.moduleId !== mod.id) {
    return res.status(404).json({ error: 'Access link not found for this module' });
  }

  if (!canManageModuleAccessLinks(caller, mod)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const revoked = moduleStore.revokeAccessLink(req.params.linkId);
  if (!revoked) return res.status(404).json({ error: 'Link not found' });

  res.json({ status: 'revoked', message: 'Access link has been immediately revoked.' });
});

// Short Code Resolver: GET /api/v1/modules/access/:shortCode
moduleRouter.get('/modules/access/:shortCode', async (req: Request, res: Response) => {
  const shortCode = req.params.shortCode;
  const rawToken = typeof req.query.token === 'string' ? req.query.token : undefined;
  const link = moduleStore.findAccessLinkByShortCode(shortCode);

  if (!link) {
    return res.status(404).json({ error: 'Invalid or non-existent access link' });
  }

  // [P0 Fix] Mandatory secret token verification: Reject missing or mismatched tokens
  if (!rawToken || typeof rawToken !== 'string' || rawToken.trim() === '') {
    return res.status(401).json({ error: 'Valid secret access token required (?token=...)' });
  }
  const computedHash = computeSha256(rawToken.trim());
  if (computedHash !== link.tokenHash) {
    return res.status(401).json({ error: 'Invalid access token for this short link' });
  }

  // 1. Check revocation
  if (link.revokedAt) {
    return res.status(410).json({ error: 'This access link has been revoked by the educator/administrator.' });
  }

  // 2. Check expiration
  if (new Date(link.expiresAt).getTime() <= Date.now()) {
    return res.status(410).json({ error: 'This access link has expired.' });
  }

  // 3. Check use limit
  if (link.maximumUses && link.useCount >= link.maximumUses) {
    return res.status(410).json({ error: 'This access link has reached its maximum allowed use limit.' });
  }

  // [P0 Fix] Access Mode Enforcement
  let callerUser: User | null = null;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    callerUser = userStore.findUserBySession(token);
  }

  if (link.accessMode === 'authenticated_users') {
    if (!callerUser) {
      return res.status(401).json({
        error: 'Authentication required. Please sign in to access this module.',
        requiresAuth: true,
      });
    }
  } else if (link.accessMode === 'assigned_learners_only') {
    if (!callerUser) {
      return res.status(401).json({
        error: 'Authentication required. Please sign in with your pupil account to access this assigned module.',
        requiresAuth: true,
      });
    }

    let isAssigned = false;
    if (link.learnerProfileId) {
      isAssigned = canAccessLearnerProfile(callerUser, link.learnerProfileId);
    } else {
      const callerProfiles = userStore.findLearnerProfilesForOwner(callerUser.id);
      for (const prof of callerProfiles) {
        const assignments = moduleStore.findAssignmentsForLearner(prof.id);
        if (assignments.some((a) => a.moduleId === link.moduleId && a.enabled)) {
          isAssigned = true;
          break;
        }
      }
      if (callerUser.primaryRole === 'administrator') isAssigned = true;
    }

    if (!isAssigned) {
      return res.status(403).json({
        error: 'Access restricted. This module has not been assigned to your learner account.',
      });
    }
  }

  // 4. Check underlying module status
  const mod = moduleStore.findModuleById(link.moduleId);
  if (!mod || mod.lifecycleStatus !== 'enabled' || mod.administrativeRestriction) {
    return res.status(404).json({ error: 'This module is currently unavailable or restricted.' });
  }

  // 5. Record usage count
  moduleStore.recordLinkUsage(link.id);

  // Return safe module content without learner private data
  res.json({
    module: {
      id: mod.id,
      title: mod.title,
      shortDescription: mod.shortDescription,
      detailedDescription: mod.detailedDescription,
      subject: mod.subject,
      examBoard: mod.examBoard,
      tier: mod.tier,
      topicId: mod.topicId,
      moduleType: mod.moduleType,
      difficulty: mod.difficulty,
      objectives: mod.objectives,
      content: mod.content,
      estimatedMinutes: mod.estimatedMinutes,
    },
    accessMode: link.accessMode,
    expiresAt: link.expiresAt,
  });
});

// [P1 Fix] Hardened activity logging endpoint
moduleRouter.post('/modules/:id/activity', (req: Request, res: Response) => {
  const moduleId = req.params.id;
  const mod = moduleStore.findModuleById(moduleId);
  if (!mod) {
    return res.status(404).json({ error: 'Module not found' });
  }

  let callerUser: User | null = null;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    callerUser = userStore.findUserBySession(token);
  }

  const {
    eventType = 'completed',
    score,
    maxScore,
    completionPercentage = 100,
    durationSeconds = 60,
    learnerProfileId: claimedProfileId,
    accessLinkToken,
    shortCode,
  } = req.body || {};

  const validEventTypes = ['started', 'completed', 'question_answered'];
  const safeEventType = validEventTypes.includes(eventType) ? eventType : 'completed';

  const safeCompletion = Math.min(100, Math.max(0, Number(completionPercentage) || 0));
  const safeDuration = Math.min(14400, Math.max(1, Number(durationSeconds) || 60));

  let safeScore: number | undefined = undefined;
  let safeMaxScore: number | undefined = undefined;
  if (maxScore !== undefined && Number(maxScore) > 0) {
    safeMaxScore = Math.min(1000, Math.max(1, Number(maxScore)));
    if (score !== undefined) {
      safeScore = Math.min(safeMaxScore, Math.max(0, Number(score) || 0));
    }
  }

  let verifiedLearnerProfileId: string | undefined = undefined;
  let verifiedLearnerName: string | undefined = undefined;

  if (callerUser) {
    if (claimedProfileId) {
      if (!canAccessLearnerProfile(callerUser, String(claimedProfileId))) {
        return res.status(403).json({ error: 'Forbidden: Cannot attach activity to an unauthorized learner profile' });
      }
      verifiedLearnerProfileId = String(claimedProfileId);
      const prof = userStore.findLearnerProfileById(verifiedLearnerProfileId);
      verifiedLearnerName = prof?.displayName || `${callerUser.firstName} ${callerUser.lastName}`;
    } else {
      const profiles = userStore.findLearnerProfilesForOwner(callerUser.id);
      if (profiles.length > 0) {
        verifiedLearnerProfileId = profiles[0].id;
        verifiedLearnerName = profiles[0].displayName;
      } else {
        verifiedLearnerName = `${callerUser.firstName} ${callerUser.lastName}`;
      }
    }
  } else if (shortCode && accessLinkToken) {
    const link = moduleStore.findAccessLinkByShortCode(String(shortCode));
    if (!link || link.moduleId !== moduleId || computeSha256(String(accessLinkToken)) !== link.tokenHash) {
      return res.status(401).json({ error: 'Unauthorized: Invalid access link credentials for activity logging' });
    }
    if (link.accessMode === 'public_anonymous') {
      verifiedLearnerName = 'Anonymous Pupil';
    }
  } else {
    return res.status(401).json({ error: 'Authentication or valid access token required to log activity' });
  }

  const activity: ModuleActivity = {
    id: `act_${Date.now()}_${generateSecureToken(4)}`,
    moduleId,
    learnerProfileId: verifiedLearnerProfileId,
    learnerName: verifiedLearnerName,
    eventType: safeEventType as any,
    score: safeScore,
    maxScore: safeMaxScore,
    completionPercentage: safeCompletion,
    durationSeconds: safeDuration,
    occurredAt: new Date().toISOString(),
  };

  moduleStore.recordActivity(activity);
  res.status(201).json({ activity });
});

// [P1 Fix] List assigned modules for learner with ABAC protection
moduleRouter.get('/learner-profiles/:id/modules', requireAuth(), (req: Request, res: Response) => {
  const caller: User = (req as any).user;
  const learnerProfileId = req.params.id;

  if (!canAccessLearnerProfile(caller, learnerProfileId)) {
    return res.status(403).json({ error: 'Forbidden: You do not have authorization to view this learner profile' });
  }

  const assignments = moduleStore.findAssignmentsForLearner(learnerProfileId);
  const moduleIds = assignments.map((a) => a.moduleId);
  const modules = moduleIds.map((id) => moduleStore.findModuleById(id)).filter(Boolean);

  res.json({ assignments, modules });
});

// ============================================================================
// 4. PUBLIC & PUPIL MODULE DISCOVERY
// ============================================================================

moduleRouter.get('/modules', (req: Request, res: Response) => {
  const { status, lifecycleStatus, subject, examBoard, tier, topicId, search } = req.query;
  const caller: User | undefined = (req as any).user;

  // Pupils and unauthenticated callers can only see enabled modules without administrative restrictions
  const requestedStatus = typeof lifecycleStatus === 'string' ? lifecycleStatus : typeof status === 'string' ? status : undefined;
  const isManager = caller && (caller.primaryRole === 'administrator' || caller.primaryRole === 'educator');

  const effectiveStatus = isManager && requestedStatus
    ? (requestedStatus as ModuleLifecycleStatus)
    : 'enabled';

  let modules = moduleStore.listModules({
    status: effectiveStatus,
    subject: typeof subject === 'string' ? subject : undefined,
    examBoard: typeof examBoard === 'string' ? examBoard : undefined,
    tier: typeof tier === 'string' ? tier : undefined,
    topicId: typeof topicId === 'string' ? topicId : undefined,
    search: typeof search === 'string' ? search : undefined,
    includeArchived: false,
  });

  // Filter out any administratively restricted modules for non-managers
  if (!isManager) {
    modules = modules.filter((m) => !m.administrativeRestriction && m.lifecycleStatus === 'enabled');
  }

  res.json({ total: modules.length, modules });
});

moduleRouter.get('/modules/:id', (req: Request, res: Response) => {
  const mod = moduleStore.findModuleById(req.params.id);
  if (!mod || mod.deletedAt) {
    return res.status(404).json({ error: 'Module not found' });
  }

  const caller: User | undefined = (req as any).user;
  const isManager = caller && (caller.primaryRole === 'administrator' || caller.primaryRole === 'educator');

  if (!isManager && (mod.lifecycleStatus !== 'enabled' || mod.administrativeRestriction)) {
    return res.status(404).json({ error: 'Module is currently unavailable or restricted' });
  }

  res.json({ module: mod });
});
