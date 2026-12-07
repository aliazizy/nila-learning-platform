import { User, LearnerProfile, EducatorAssignment } from '../../types/userManagement';
import { LearningModule, ModuleAccessLink } from '../../types/moduleManagement';
import { ContentReport } from '../../types/studyManagement';
import { userStore } from './userStore';
import { moduleStore } from '../modules/moduleStore';

/**
 * Centralized ABAC Authorization Engine for Learner Profiles, Lesson Notes & Learning Modules.
 */

// ----------------------------------------------------------------------------
// LEARNER PROFILE AUTHORIZATION
// ----------------------------------------------------------------------------

export function canAccessLearnerProfile(user: User, profileId: string): boolean {
  if (!user || !profileId) return false;
  if (user.primaryRole === 'administrator') return true;

  const profile = userStore.findLearnerProfileById(profileId);
  if (!profile) return false;

  // 1. Pupil Access: Pupil owns profile directly or is the linked learner user
  if (user.primaryRole === 'pupil') {
    return profile.accountOwnerUserId === user.id || profile.learnerUserId === user.id;
  }

  // 2. Parent/Guardian Access: Parent owns profile directly or has verified guardian relationship
  if (user.primaryRole === 'parent_guardian') {
    if (profile.accountOwnerUserId === user.id) return true;
    if (profile.learnerUserId) {
      const rel = userStore.findRelationship(profile.learnerUserId, user.id);
      // Strictly require safeguarding verification
      if (!rel || !rel.safeguardingVerified) {
        return false;
      }

      // If consent record exists, ensure it is in 'granted' status
      const consent = userStore.findConsentByPupilId(profile.learnerUserId);
      if (consent && consent.status !== 'granted') {
        return false;
      }

      return true;
    }
    return false;
  }

  // 3. Educator Access: Must have an active server-side educator assignment
  if (user.primaryRole === 'educator') {
    const assignment = userStore.findAssignmentForEducatorAndLearner(user.id, profile.id);
    return Boolean(assignment && assignment.isActive);
  }

  return false;
}

export function canManageLearnerProfile(user: User, profileId: string): boolean {
  if (!user || !profileId) return false;
  if (user.primaryRole === 'administrator') return true;

  const profile = userStore.findLearnerProfileById(profileId);
  if (!profile) return false;

  return profile.accountOwnerUserId === user.id;
}

export function canAccessLessonNotes(user: User, profileId: string): boolean {
  return canAccessLearnerProfile(user, profileId);
}

export function canWriteLessonNote(
  user: User,
  assignmentId: string
): { allowed: boolean; assignment?: EducatorAssignment; error?: string } {
  if (!user || !assignmentId) {
    return { allowed: false, error: 'Missing user or assignment ID' };
  }

  const assignment = userStore.findAssignment(assignmentId);
  if (!assignment) {
    return { allowed: false, error: 'Assignment not found' };
  }

  if (user.primaryRole !== 'administrator' && assignment.educatorUserId !== user.id) {
    return { allowed: false, error: 'Forbidden: You are not assigned to this learner profile' };
  }

  if (!assignment.isActive) {
    return { allowed: false, error: 'Forbidden: This educator assignment has been revoked' };
  }

  return { allowed: true, assignment };
}

// ----------------------------------------------------------------------------
// PLATFORM & EDUCATOR MODULE AUTHORIZATION
// ----------------------------------------------------------------------------

export function canViewModule(
  user: User | null,
  module: LearningModule,
  learnerProfileId?: string
): boolean {
  if (!module || module.deletedAt) return false;

  // Administrator can view all modules
  if (user?.primaryRole === 'administrator') return true;

  // Owner educator can view their own module in any state
  if (user && module.ownerUserId === user.id) return true;

  // Non-owners cannot view disabled or archived modules
  if (module.lifecycleStatus !== 'enabled') {
    return false;
  }

  // Non-owners cannot view modules under administrative restriction
  if (module.administrativeRestriction) {
    return false;
  }

  // Public module
  if (module.visibility === 'public') return true;

  // School only (requires authenticated user)
  if (module.visibility === 'school_only') {
    return Boolean(user);
  }

  // Private assigned (requires active assignment or verified guardian/pupil context)
  if (module.visibility === 'private_assigned') {
    if (!user) return false;
    if (learnerProfileId) {
      const assignments = moduleStore.findAssignmentsForLearner(learnerProfileId);
      return assignments.some((a) => a.moduleId === module.id && a.enabled);
    }
  }

  return false;
}

export function canCreateModule(user: User, ownerType: 'platform' | 'educator'): boolean {
  if (!user) return false;
  if (ownerType === 'platform') {
    return user.primaryRole === 'administrator';
  }
  if (ownerType === 'educator') {
    return user.primaryRole === 'educator' || user.primaryRole === 'administrator';
  }
  return false;
}

export function canEditModule(user: User, module: LearningModule): boolean {
  if (!user || !module || module.deletedAt) return false;
  if (user.primaryRole === 'administrator') return true;
  if (user.primaryRole === 'educator') {
    return module.ownerType === 'educator' && module.ownerUserId === user.id;
  }
  return false;
}

export function canEnableModule(
  user: User,
  module: LearningModule
): { allowed: boolean; reason?: string } {
  if (!user || !module || module.deletedAt) {
    return { allowed: false, reason: 'Module not found or user not authenticated' };
  }

  // Administrative restriction takes precedence
  if (module.administrativeRestriction && user.primaryRole !== 'administrator') {
    return {
      allowed: false,
      reason: `This module is under administrative restriction: ${
        module.administrativeRestrictionReason || 'Restricted by platform administrator'
      }`,
    };
  }

  if (user.primaryRole === 'administrator') return { allowed: true };
  if (user.primaryRole === 'educator' && module.ownerUserId === user.id) {
    return { allowed: true };
  }

  return { allowed: false, reason: 'Forbidden: You do not own this module' };
}

export function canDisableModule(user: User, module: LearningModule): boolean {
  if (!user || !module || module.deletedAt) return false;
  if (user.primaryRole === 'administrator') return true;
  return user.primaryRole === 'educator' && module.ownerUserId === user.id;
}

export function canArchiveModule(user: User, module: LearningModule): boolean {
  return canDisableModule(user, module);
}

export function canDeleteModule(
  user: User,
  module: LearningModule
): { allowed: boolean; reason?: string } {
  if (!user || !module || module.deletedAt) {
    return { allowed: false, reason: 'Module not found' };
  }

  if (user.primaryRole === 'administrator') {
    return { allowed: true };
  }

  if (user.primaryRole === 'educator') {
    if (module.ownerUserId !== user.id) {
      return { allowed: false, reason: 'Forbidden: You cannot delete another educator’s module' };
    }
    if (module.lifecycleStatus !== 'draft') {
      return {
        allowed: false,
        reason: 'Only draft modules can be deleted. Please archive enabled/published modules instead.',
      };
    }
    return { allowed: true };
  }

  return { allowed: false, reason: 'Forbidden' };
}

export function canAssignModule(
  user: User,
  module: LearningModule,
  learnerProfileId: string
): boolean {
  if (!user || !module || !learnerProfileId) return false;

  // Module must be enabled
  if (module.lifecycleStatus !== 'enabled' || module.administrativeRestriction) {
    return false;
  }

  // Admin can assign any enabled module
  if (user.primaryRole === 'administrator') return true;

  // Educator can assign if they have an active assignment with the learner
  if (user.primaryRole === 'educator') {
    // Must own module OR module must be a platform module
    const isOwnerOrPlatform = module.ownerUserId === user.id || module.ownerType === 'platform';
    if (!isOwnerOrPlatform) return false;

    const assignment = userStore.findAssignmentForEducatorAndLearner(user.id, learnerProfileId);
    return Boolean(assignment && assignment.isActive);
  }

  // Parent can assign platform modules to their own children
  if (user.primaryRole === 'parent_guardian') {
    return canAccessLearnerProfile(user, learnerProfileId);
  }

  return false;
}

export function canManageModuleAccessLinks(user: User, module: LearningModule): boolean {
  if (!user || !module || module.deletedAt) return false;
  if (user.primaryRole === 'administrator') return true;
  return user.primaryRole === 'educator' && module.ownerUserId === user.id;
}

export function canViewModuleAnalytics(user: User, module?: LearningModule): boolean {
  if (!user) return false;
  if (user.primaryRole === 'administrator') return true;
  if (user.primaryRole === 'educator') {
    if (!module) return true; // Scoped educator analytics
    return module.ownerUserId === user.id;
  }
  return false;
}

// ============================================================================
// EDUCATOR & TUTOR MANAGEMENT ABAC PERMISSIONS
// ============================================================================

export function canViewEducator(caller: User, educatorUser?: User): boolean {
  if (!caller) return false;
  if (caller.primaryRole === 'administrator') return true;
  // Educator can only view their own profile
  if (caller.primaryRole === 'educator' && educatorUser && caller.id === educatorUser.id) {
    return true;
  }
  return false;
}

export function canCreateEducator(caller: User): boolean {
  if (!caller) return false;
  return caller.primaryRole === 'administrator';
}

export function canEditEducator(caller: User, educatorUser?: User): boolean {
  if (!caller) return false;
  if (caller.primaryRole === 'administrator') return true;
  // Educators can edit limited profile settings for themselves via profile endpoint
  if (caller.primaryRole === 'educator' && educatorUser && caller.id === educatorUser.id) {
    return true;
  }
  return false;
}

export function canEnableEducator(
  caller: User,
  educatorUser: User,
  profile?: { safeguardingStatus?: string; qualificationStatus?: string }
): { allowed: boolean; reason?: string } {
  if (!caller || caller.primaryRole !== 'administrator') {
    return { allowed: false, reason: 'Only administrators can enable educator accounts' };
  }
  if (!educatorUser || educatorUser.deletedAt) {
    return { allowed: false, reason: 'Educator not found' };
  }
  if (!educatorUser.isEmailVerified) {
    return { allowed: false, reason: 'Cannot enable educator: email verification is incomplete' };
  }
  if (!profile || profile.safeguardingStatus !== 'approved') {
    return {
      allowed: false,
      reason: 'Cannot enable educator: safeguarding review has not been approved',
    };
  }
  return { allowed: true };
}

export function canDisableEducator(caller: User, educatorUser: User): boolean {
  if (!caller || caller.primaryRole !== 'administrator') return false;
  return Boolean(educatorUser && !educatorUser.deletedAt);
}

export function canSuspendEducator(caller: User, educatorUser: User): boolean {
  if (!caller || caller.primaryRole !== 'administrator') return false;
  return Boolean(educatorUser && !educatorUser.deletedAt);
}

export function canArchiveEducator(caller: User, educatorUser: User): boolean {
  if (!caller || caller.primaryRole !== 'administrator') return false;
  return Boolean(educatorUser && !educatorUser.deletedAt);
}

export function canDeleteEducator(caller: User, educatorUser: User): boolean {
  if (!caller || caller.primaryRole !== 'administrator') return false;
  return Boolean(educatorUser);
}

export function canManageEducatorAssignments(caller: User): boolean {
  if (!caller) return false;
  return caller.primaryRole === 'administrator';
}

export function canTransferEducatorModules(caller: User): boolean {
  if (!caller) return false;
  return caller.primaryRole === 'administrator';
}

export function canViewEducatorAnalytics(caller: User): boolean {
  if (!caller) return false;
  return caller.primaryRole === 'administrator';
}

// ----------------------------------------------------------------------------
// FLASHCARDS & QUIZ AUTHORIZATION
// ----------------------------------------------------------------------------

export function canManageStudyContent(caller: User, module: LearningModule): boolean {
  if (!caller || !module) return false;
  if (caller.primaryRole === 'administrator') return true;
  if (caller.primaryRole === 'educator') {
    return module.ownerType === 'educator' && module.ownerUserId === caller.id;
  }
  return false;
}

export function canAccessStudySession(caller: User, learnerProfileId: string): boolean {
  if (!caller || !learnerProfileId) return false;
  if (caller.primaryRole === 'administrator') return true;
  return canAccessLearnerProfile(caller, learnerProfileId);
}

export function canAccessQuizAttempt(caller: User, learnerProfileId: string): boolean {
  if (!caller || !learnerProfileId) return false;
  if (caller.primaryRole === 'administrator') return true;
  return canAccessLearnerProfile(caller, learnerProfileId);
}

export function canViewContentReport(caller: User, report: ContentReport): boolean {
  if (!caller || !report) return false;
  if (caller.primaryRole === 'administrator') return true;

  if (caller.primaryRole === 'educator') {
    const mod = moduleStore.findModuleById(report.moduleId);
    if (mod && mod.ownerType === 'educator' && mod.ownerUserId === caller.id) {
      return true;
    }
    if (report.reportedByProfileId) {
      const assignment = userStore.findAssignmentForEducatorAndLearner(caller.id, report.reportedByProfileId);
      if (assignment && assignment.isActive) {
        return true;
      }
    }
  }

  return false;
}

export function canModerateContentReport(caller: User, report: ContentReport): boolean {
  if (!caller || !report) return false;
  if (caller.primaryRole === 'administrator') return true;

  if (caller.primaryRole === 'educator') {
    const mod = moduleStore.findModuleById(report.moduleId);
    if (mod && mod.ownerType === 'educator' && mod.ownerUserId === caller.id) {
      return true;
    }
  }

  return false;
}

