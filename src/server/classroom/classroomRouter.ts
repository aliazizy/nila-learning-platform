import { Router, Request, Response } from 'express';
import { requireAuth } from '../auth/authRouter';
import { canAccessLearnerProfile } from '../auth/authorization';
import { userStore } from '../auth/userStore';
import { classroomStore } from './classroomStore';
import { governanceStore } from '../governance/governanceStore';

export const classroomRouter = Router();

function canEducatorControl(user: any, learnerProfileId: string): boolean {
  if (user.primaryRole === 'administrator') return true;
  return user.primaryRole === 'educator' && Boolean(userStore.findAssignmentForEducatorAndLearner(user.id, learnerProfileId)?.isActive);
}

classroomRouter.get('/classroom/sessions/current', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const user = (req as any).user;
  const learnerProfileId = String(req.query.learnerProfileId || '');
  if (!learnerProfileId || !canAccessLearnerProfile(user, learnerProfileId)) return res.status(403).json({ error: 'Forbidden' });
  const learnerSessions = classroomStore.forLearner(learnerProfileId);
  const session = learnerSessions.find((item) => item.status === 'active' || item.status === 'paused') || learnerSessions[0] || null;
  res.json({ session });
});

classroomRouter.post('/classroom/sessions/:sessionId/answer', requireAuth(['pupil', 'parent_guardian', 'educator', 'administrator']), (req: Request, res: Response) => {
  const user = (req as any).user;
  const session = classroomStore.find(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Lesson session not found' });
  if (!canAccessLearnerProfile(user, session.learnerProfileId)) return res.status(403).json({ error: 'Forbidden' });
  if (session.status !== 'active') return res.status(409).json({ error: `Lesson session is ${session.status}` });
  const answer = typeof req.body?.answer === 'string' ? req.body.answer.trim() : '';
  const requestedIndex = Number(req.body?.stepIndex);
  if (!answer || answer.length > 2000) return res.status(400).json({ error: 'Answer must contain 1 to 2000 characters' });
  governanceStore.scanSafeguarding({ actorUserId: user.id, learnerProfileId: session.learnerProfileId, route: '/api/v1/classroom/sessions/:sessionId/answer', text: answer });
  if (requestedIndex !== session.currentStepIndex) return res.status(409).json({ error: 'Answer does not belong to the current lesson step' });

  const step = session.steps[session.currentStepIndex];
  const expected = new Set(step.boardPoints.join(' ').toLowerCase().match(/[a-z]{4,}/g) || []);
  const submitted = new Set(answer.toLowerCase().match(/[a-z]{4,}/g) || []);
  const matches = Array.from(expected).filter((term) => submitted.has(term)).length;
  const ratio = matches / Math.max(1, Math.min(expected.size, 8));
  const score = Math.max(0, Math.min(1, ratio));
  const adaptation = score >= 0.6 ? 'advance' : score >= 0.25 ? 'support' : 'remediate';
  const feedback = adaptation === 'advance'
    ? 'Good use of the lesson terminology. Move to the next stage and apply it.'
    : adaptation === 'support'
      ? `You have part of the idea. Revisit: ${step.boardPoints.slice(0, 2).join(' ')}`
      : `Let’s rebuild this in smaller steps. Start with: ${step.boardPoints[0]}`;
  const nextIndex = adaptation === 'advance' ? Math.min(session.steps.length - 1, session.currentStepIndex + 1) : session.currentStepIndex;
  const isComplete = adaptation === 'advance' && session.currentStepIndex === session.steps.length - 1;
  const masteryDelta = adaptation === 'advance' ? 3 : adaptation === 'support' ? 1 : -1;
  const updated = classroomStore.update(session.id, {
    answers: [...session.answers, { stepIndex: session.currentStepIndex, answer, score, feedback, adaptation, answeredAt: new Date().toISOString() }],
    currentStepIndex: nextIndex,
    masteryAfter: Math.max(0, Math.min(100, session.masteryAfter + masteryDelta)),
    status: isComplete ? 'completed' : session.status,
    completedAt: isComplete ? new Date().toISOString() : session.completedAt,
  })!;
  res.json({ session: updated, evaluation: { score, feedback, adaptation, masteryDelta } });
});

classroomRouter.get('/classroom/educator/sessions', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const user = (req as any).user;
  const allowedProfiles = user.primaryRole === 'administrator'
    ? null
    : new Set(userStore.findAssignmentsForEducator(user.id).filter((item) => item.isActive).map((item) => item.learnerProfileId || item.memberProfileId));
  const sessions = Array.from(classroomStore.sessions.values()).filter((session) => !allowedProfiles || allowedProfiles.has(session.learnerProfileId));
  res.json({ sessions: sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) });
});

classroomRouter.patch('/classroom/educator/sessions/:sessionId', requireAuth(['educator', 'administrator']), (req: Request, res: Response) => {
  const user = (req as any).user;
  const session = classroomStore.find(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Lesson session not found' });
  if (!canEducatorControl(user, session.learnerProfileId)) return res.status(403).json({ error: 'Forbidden' });
  const action = req.body?.action;
  if (!['pause', 'resume', 'end', 'set_step', 'message'].includes(action)) return res.status(400).json({ error: 'Unsupported classroom action' });
  if (action === 'resume' && session.status !== 'paused') return res.status(409).json({ error: 'Only paused sessions can resume' });
  if (action === 'pause' && session.status !== 'active') return res.status(409).json({ error: 'Only active sessions can pause' });
  const updates: any = {};
  if (action === 'pause') updates.status = 'paused';
  if (action === 'resume') updates.status = 'active';
  if (action === 'end') { updates.status = 'ended'; updates.completedAt = new Date().toISOString(); }
  if (action === 'set_step') {
    const stepIndex = Number(req.body?.stepIndex);
    if (!Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex >= session.steps.length) return res.status(400).json({ error: 'Invalid lesson step' });
    updates.currentStepIndex = stepIndex;
  }
  if (action === 'message') updates.educatorMessage = String(req.body?.message || '').trim().slice(0, 500);
  res.json({ session: classroomStore.update(session.id, updates) });
});
