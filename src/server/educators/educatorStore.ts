import {
  EducatorProfile,
  EducatorInvitation,
  SanitizedEducatorInvitation,
  EducatorSummary,
  EducatorAggregateMetrics,
  EducatorAuditEvent,
  EducatorType,
  QualificationStatus,
  SafeguardingStatus,
} from '../../types/educatorManagement';
import { userStore } from '../auth/userStore';
import { moduleStore } from '../modules/moduleStore';
import { computeSha256, generateSecureToken } from '../auth/cryptoUtils';
import { User, AccountStatus } from '../../types/userManagement';

export class EducatorStore {
  public profiles: Map<string, EducatorProfile> = new Map();
  public invitations: Map<string, EducatorInvitation> = new Map();
  public auditEvents: EducatorAuditEvent[] = [];

  public async initializeSeedData(): Promise<void> {
    this.profiles.clear();
    this.invitations.clear();
    this.auditEvents = [];

    // 1. Seed Active Educator Profile for Dr. Eleanor Vance
    const eleanorUser = userStore.findUserByEmail('eleanor.educator@nila-tutor.co.uk');
    if (eleanorUser) {
      const eleanorProfile: EducatorProfile = {
        id: 'prof_edu_eleanor_01',
        userId: eleanorUser.id,
        professionalDisplayName: 'Dr. Eleanor Vance, PhD',
        educatorType: 'teacher',
        subjects: ['Biology', 'Chemistry'],
        examBoards: ['AQA', 'Edexcel'],
        qualificationSummary: 'PhD Cell Biology, PGCE Secondary Science (QTS)',
        qualificationStatus: 'verified',
        safeguardingStatus: 'approved',
        safeguardingReviewedByUserId: 'usr_admin_nila_05',
        safeguardingReviewedAt: new Date(Date.now() - 30 * 86400000).toISOString(),
        safeguardingDbsReference: 'DBS-ENH-2026-89421',
        countryCode: 'GB',
        internalNotes: 'Lead science educator, verified enhanced DBS certificate on file.',
        createdAt: new Date(Date.now() - 40 * 86400000).toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.profiles.set(eleanorProfile.id, eleanorProfile);
    }

    // 2. Seed Invited Educator Account: Marcus Wright (Subject Specialist)
    // No fabricated birth date or policy acceptance timestamps prior to actual registration
    const marcusId = 'usr_educator_marcus_07';
    const marcusUser: User = {
      id: marcusId,
      email: 'marcus.wright@physics-tutor.co.uk',
      emailNormalized: 'marcus.wright@physics-tutor.co.uk',
      firstName: 'Marcus',
      lastName: 'Wright',
      phoneNumber: '+44 7700 900888',
      countryCode: 'GB',
      preferredLanguage: 'en-GB',
      primaryRole: 'educator',
      status: 'invited',
      isEmailVerified: false,
      isPhoneVerified: false,
      marketingConsent: false,
      failedLoginAttempts: 0,
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    userStore.users.set(marcusId, marcusUser);

    const marcusProfile: EducatorProfile = {
      id: 'prof_edu_marcus_02',
      userId: marcusId,
      professionalDisplayName: 'Marcus Wright, MPhys',
      educatorType: 'subject_specialist',
      subjects: ['Physics', 'Maths'],
      examBoards: ['AQA', 'OCR'],
      qualificationSummary: 'MPhys Physics (Oxon), 5+ years GCSE & A-Level Tutoring',
      qualificationStatus: 'in_review',
      safeguardingStatus: 'in_review',
      countryCode: 'GB',
      internalNotes: 'Awaiting copy of enhanced DBS certificate.',
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.profiles.set(marcusProfile.id, marcusProfile);

    // Invitation for Marcus
    const invitationToken = 'marcus_invitation_secret_2026';
    const marcusInvitation: EducatorInvitation = {
      id: 'inv_marcus_01',
      emailNormalized: 'marcus.wright@physics-tutor.co.uk',
      invitedByUserId: 'usr_admin_nila_05',
      tokenHash: computeSha256(invitationToken),
      expiresAt: new Date(Date.now() + 11 * 86400000).toISOString(),
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    };
    this.invitations.set(marcusInvitation.id, marcusInvitation);
  }

  // --- Profile Queries ---
  public findProfileById(id: string): EducatorProfile | undefined {
    return this.profiles.get(id);
  }

  public findProfileByUserId(userId: string): EducatorProfile | undefined {
    for (const profile of this.profiles.values()) {
      if (profile.userId === userId) {
        return profile;
      }
    }
    return undefined;
  }

  public createProfile(profile: EducatorProfile): EducatorProfile {
    this.profiles.set(profile.id, profile);
    return profile;
  }

  public updateProfile(id: string, updates: Partial<EducatorProfile>): EducatorProfile | undefined {
    const existing = this.profiles.get(id);
    if (!existing) return undefined;

    // Sanitize updates: omit undefined keys so partial PATCH never overwrites required attributes
    const cleanUpdates: Partial<EducatorProfile> = {};
    for (const key of Object.keys(updates) as Array<keyof EducatorProfile>) {
      if (updates[key] !== undefined) {
        (cleanUpdates as any)[key] = updates[key];
      }
    }

    const updated: EducatorProfile = {
      ...existing,
      ...cleanUpdates,
      updatedAt: new Date().toISOString(),
    };
    this.profiles.set(id, updated);
    return updated;
  }

  // --- Invitation Operations ---
  public sanitizeInvitation(inv: EducatorInvitation): SanitizedEducatorInvitation {
    const { tokenHash, ...rest } = inv;
    return rest;
  }

  public revokePendingInvitationsForEmail(email: string): number {
    const normalized = email.trim().toLowerCase();
    let count = 0;
    const now = new Date().toISOString();
    for (const inv of this.invitations.values()) {
      if (inv.emailNormalized === normalized && !inv.revokedAt && !inv.acceptedAt) {
        inv.revokedAt = now;
        count++;
      }
    }
    return count;
  }

  public createInvitation(params: {
    email: string;
    invitedByUserId: string;
    expiresInDays?: number;
  }): { invitation: EducatorInvitation; rawToken: string } {
    const emailNormalized = params.email.trim().toLowerCase();

    // Atomically revoke any outstanding invitations for this email before creating replacement
    this.revokePendingInvitationsForEmail(emailNormalized);

    const rawToken = generateSecureToken(32);
    const tokenHash = computeSha256(rawToken);
    const expiresInDays = params.expiresInDays && params.expiresInDays > 0 ? params.expiresInDays : 14;

    const invitation: EducatorInvitation = {
      id: `inv_edu_${Date.now()}_${generateSecureToken(4)}`,
      emailNormalized,
      invitedByUserId: params.invitedByUserId,
      tokenHash,
      expiresAt: new Date(Date.now() + expiresInDays * 86400000).toISOString(),
      createdAt: new Date().toISOString(),
    };

    this.invitations.set(invitation.id, invitation);
    return { invitation, rawToken };
  }

  public findInvitationByTokenHash(tokenHash: string): EducatorInvitation | undefined {
    for (const inv of this.invitations.values()) {
      if (inv.tokenHash === tokenHash) return inv;
    }
    return undefined;
  }

  public findActiveInvitationByToken(rawToken: string): EducatorInvitation | undefined {
    if (!rawToken || typeof rawToken !== 'string') return undefined;
    const tokenHash = computeSha256(rawToken.trim());
    for (const inv of this.invitations.values()) {
      if (
        inv.tokenHash === tokenHash &&
        !inv.revokedAt &&
        !inv.acceptedAt &&
        new Date(inv.expiresAt).getTime() > Date.now()
      ) {
        return inv;
      }
    }
    return undefined;
  }

  public acceptInvitation(invitationId: string): EducatorInvitation | undefined {
    const inv = this.invitations.get(invitationId);
    if (!inv || inv.revokedAt || inv.acceptedAt) return undefined;
    inv.acceptedAt = new Date().toISOString();
    return inv;
  }

  public findInvitationByEmail(email: string): EducatorInvitation | undefined {
    const normalized = email.trim().toLowerCase();
    for (const inv of this.invitations.values()) {
      if (inv.emailNormalized === normalized && !inv.revokedAt && !inv.acceptedAt) {
        return inv;
      }
    }
    return undefined;
  }

  public revokeInvitation(id: string): boolean {
    const inv = this.invitations.get(id);
    if (!inv) return false;
    inv.revokedAt = new Date().toISOString();
    return true;
  }

  // --- List & Search Educators ---
  public listEducators(params?: {
    status?: AccountStatus;
    safeguardingStatus?: SafeguardingStatus;
    qualificationStatus?: QualificationStatus;
    subject?: string;
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
  }): { educators: EducatorSummary[]; total: number; page: number; limit: number } {
    const allUsers = Array.from(userStore.users.values()).filter(
      (u) => u.primaryRole === 'educator' && !u.deletedAt
    );

    const summaries: EducatorSummary[] = allUsers.map((user) => {
      let profile = this.findProfileByUserId(user.id);
      if (!profile) {
        // Auto-generate placeholder profile if missing
        profile = {
          id: `prof_${user.id}`,
          userId: user.id,
          professionalDisplayName: `${user.firstName} ${user.lastName}`,
          educatorType: 'teacher',
          subjects: ['Biology'],
          examBoards: ['AQA'],
          qualificationSummary: 'Standard Educator Profile',
          qualificationStatus: 'unreviewed',
          safeguardingStatus: 'unreviewed',
          countryCode: user.countryCode || 'GB',
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        };
        this.profiles.set(profile.id, profile);
      }

      const invitation = this.findInvitationByEmail(user.email);
      const assignments = userStore.findAssignmentsForEducator(user.id);
      const ownedModules = moduleStore.listModules({ ownerUserId: user.id });
      const enabledModules = ownedModules.filter((m) => m.lifecycleStatus === 'enabled');

      // Calculate real total launches from activities
      let totalLaunches = 0;
      for (const mod of ownedModules) {
        const modActivities = moduleStore.activities.filter((a) => a.moduleId === mod.id);
        totalLaunches += modActivities.length;
      }

      return {
        user,
        profile,
        invitation: invitation ? this.sanitizeInvitation(invitation) : undefined,
        activeLearnersCount: assignments.length,
        totalAssignmentsCount: assignments.length,
        ownedModulesCount: ownedModules.length,
        enabledModulesCount: enabledModules.length,
        totalLaunchesCount: totalLaunches,
        lastActivityAt: user.updatedAt,
      };
    });

    let filtered = summaries;

    if (params?.status) {
      filtered = filtered.filter((e) => e.user.status === params.status);
    }
    if (params?.safeguardingStatus) {
      filtered = filtered.filter((e) => e.profile.safeguardingStatus === params.safeguardingStatus);
    }
    if (params?.qualificationStatus) {
      filtered = filtered.filter((e) => e.profile.qualificationStatus === params.qualificationStatus);
    }
    if (params?.subject) {
      const subLower = params.subject.toLowerCase();
      filtered = filtered.filter((e) =>
        e.profile.subjects.some((s) => s.toLowerCase().includes(subLower))
      );
    }
    if (params?.search) {
      const q = params.search.trim().toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.user.emailNormalized.includes(q) ||
          e.user.firstName.toLowerCase().includes(q) ||
          e.user.lastName.toLowerCase().includes(q) ||
          e.profile.professionalDisplayName.toLowerCase().includes(q) ||
          e.user.id.toLowerCase().includes(q) ||
          e.profile.subjects.some((s) => s.toLowerCase().includes(q))
      );
    }

    // Sort
    const sortBy = params?.sortBy || 'createdAt';
    const sortDir = params?.sortDir === 'asc' ? 1 : -1;

    filtered.sort((a, b) => {
      if (sortBy === 'name') {
        return sortDir * a.profile.professionalDisplayName.localeCompare(b.profile.professionalDisplayName);
      }
      if (sortBy === 'email') {
        return sortDir * a.user.emailNormalized.localeCompare(b.user.emailNormalized);
      }
      if (sortBy === 'activeLearners') {
        return sortDir * (a.activeLearnersCount - b.activeLearnersCount);
      }
      if (sortBy === 'ownedModules') {
        return sortDir * (a.ownedModulesCount - b.ownedModulesCount);
      }
      // default createdAt
      return sortDir * (new Date(a.user.createdAt).getTime() - new Date(b.user.createdAt).getTime());
    });

    const page = Math.max(1, params?.page || 1);
    const limit = Math.min(100, Math.max(1, params?.limit || 20));
    const startIndex = (page - 1) * limit;
    const paginated = filtered.slice(startIndex, startIndex + limit);

    return {
      educators: paginated,
      total: filtered.length,
      page,
      limit,
    };
  }

  // --- Real Server-Side Aggregate Metrics ---
  public calculateMetrics(): EducatorAggregateMetrics {
    const allEducators = Array.from(userStore.users.values()).filter(
      (u) => u.primaryRole === 'educator' && !u.deletedAt
    );

    const totalEducators = allEducators.length;
    const activeEducators = allEducators.filter((u) => u.status === 'active').length;
    const invitedEducators = allEducators.filter((u) => u.status === 'invited').length;
    const pendingVerificationCount = allEducators.filter(
      (u) => !u.isEmailVerified || !u.isPhoneVerified
    ).length;

    let pendingSafeguardingCount = 0;
    for (const u of allEducators) {
      const profile = this.findProfileByUserId(u.id);
      if (!profile || profile.safeguardingStatus === 'unreviewed' || profile.safeguardingStatus === 'in_review') {
        pendingSafeguardingCount++;
      }
    }

    const disabledEducators = allEducators.filter((u) => u.status === 'disabled').length;
    const suspendedEducators = allEducators.filter((u) => u.status === 'suspended').length;
    const archivedEducators = allEducators.filter((u) => u.status === 'archived').length;

    // Calculate active during period (updated in last 30 days)
    const thirtyDaysAgo = Date.now() - 30 * 86400000;
    const activeDuringPeriodCount = allEducators.filter(
      (u) => new Date(u.updatedAt).getTime() >= thirtyDaysAgo
    ).length;

    // Total assignments across active educators
    let totalLearnerAssignments = 0;
    for (const u of allEducators) {
      const assignments = userStore.findAssignmentsForEducator(u.id);
      totalLearnerAssignments += assignments.length;
    }

    const averageActiveLearnersPerEducator =
      activeEducators > 0 ? Math.round((totalLearnerAssignments / activeEducators) * 10) / 10 : 0;

    // Educator-owned modules
    const allEducatorModules = Array.from(moduleStore.modules.values()).filter(
      (m) => m.ownerType === 'educator' && !m.deletedAt
    );
    const educatorOwnedModulesTotal = allEducatorModules.length;
    const enabledEducatorModulesTotal = allEducatorModules.filter((m) => m.lifecycleStatus === 'enabled').length;

    // Access links expiring soon
    const now = Date.now();
    const sevenDaysFromNow = now + 7 * 86400000;
    let accessLinksExpiringSoonTotal = 0;
    for (const link of moduleStore.accessLinks.values()) {
      if (
        !link.revokedAt &&
        new Date(link.expiresAt).getTime() > now &&
        new Date(link.expiresAt).getTime() <= sevenDaysFromNow
      ) {
        const mod = moduleStore.findModuleById(link.moduleId);
        if (mod && mod.ownerType === 'educator') {
          accessLinksExpiringSoonTotal++;
        }
      }
    }

    return {
      totalEducators,
      activeEducators,
      invitedEducators,
      pendingVerificationCount,
      pendingSafeguardingCount,
      disabledEducators,
      suspendedEducators,
      archivedEducators,
      activeDuringPeriodCount,
      totalLearnerAssignments,
      averageActiveLearnersPerEducator,
      educatorOwnedModulesTotal,
      enabledEducatorModulesTotal,
      accessLinksExpiringSoonTotal,
      periodDescription: 'Last 30 Days',
      lastCalculatedAt: new Date().toISOString(),
    };
  }

  // --- Audit Events ---
  public logAuditEvent(event: EducatorAuditEvent): void {
    this.auditEvents.push(event);
    if (this.auditEvents.length > 5000) {
      this.auditEvents.shift();
    }
  }

  public getAuditEventsForEducator(userId: string): EducatorAuditEvent[] {
    return this.auditEvents
      .filter((e) => e.educatorUserId === userId)
      .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
  }
}

export const educatorStore = new EducatorStore();
