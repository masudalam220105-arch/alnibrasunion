import {
  calculateResultPoints,
  createSanitizedActivityLog,
  formatINR,
  getFineAmounts,
  getIndiaDateISO,
  recomputeStudentPointSummaries,
  sanitizeMediaUrl,
  sanitizeText,
  validateStudentUpdatePayload,
} from './portal-logic';
import { getInitialPortalState } from './seed-data';
import type {
  ActivityLog,
  Announcement,
  AppointmentBooking,
  AssignmentRecord,
  AssignmentSubmissionRecord,
  BrandingConfig,
  CalendarEvent,
  CertificateRecord,
  ChatMessage,
  CommitteeMember,
  CourseRecord,
  DirectMessage,
  ExpenseRecord,
  FeedbackRecord,
  FinancialReceiptRecord,
  FineRecord,
  GalleryItem,
  IncomeRecord,
  MediaDestination,
  Notice,
  PasswordResetLog,
  PaymentMethodType,
  PointTransaction,
  PortalDatabaseState,
  PortalNotification,
  ProgramParticipant,
  ProgramResult,
  PublicHomepageConfig,
  SlideshowSlide,
  StudentAddress,
  StudentContributionRecord,
  StudentDueRecord,
  StudentResultRecord,
  StudyResource,
  UserProfile,
} from './types';

export interface MutationApplyResult {
  ok: boolean;
  error?: string;
  statusCode?: number;
  state?: PortalDatabaseState;
  createdUser?: UserProfile;
  student?: UserProfile;
  user?: UserProfile;
  receipt?: FinancialReceiptRecord;
  message?: ChatMessage;
}

function makeUniqueId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function cloneState(state: PortalDatabaseState): PortalDatabaseState {
  return JSON.parse(JSON.stringify(state)) as PortalDatabaseState;
}

/**
 * Pure client/server-compatible mutation reducer applying all 32-collection portal actions
 * with identical validation, RBAC, audit logging, and automatic calculations as /api/portal.
 */
export function applyPortalMutation(
  prevState: PortalDatabaseState,
  body: Record<string, unknown>,
  actorInput: UserProfile
): MutationApplyResult {
  const action = String(body.action || '');
  const state = cloneState(prevState);
  const now = new Date().toISOString();

  // Resolve actor inside cloned state so in-place updates (like username/avatar) reflect cleanly
  const actor =
    state.users.find((u) => u.uid === actorInput.uid) ||
    state.users.find(
      (u) =>
        actorInput.contactEmail &&
        u.contactEmail &&
        u.contactEmail.toLowerCase() === actorInput.contactEmail.toLowerCase()
    ) ||
    actorInput;

  if (!Array.isArray(state.activityLogs)) state.activityLogs = [];
  if (!Array.isArray(state.notifications)) state.notifications = [];

  // 1. LOGOUT (audit log entry only)
  if (action === 'LOGOUT') {
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'LOGOUT',
        details: `Session signed out by ${actor.fullName} (@${actor.username})`,
        targetId: actor.uid,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  // 2. CREATE_STUDENT
  if (action === 'CREATE_STUDENT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Forbidden: Only SUPER ADMIN can create student accounts.' };
    }
    const fullName = sanitizeText(String(body.fullName || ''), 120);
    const username = sanitizeText(String(body.username || ''), 64).toLowerCase();
    const studentId = sanitizeText(String(body.studentId || ''), 40);
    const rollNumber = sanitizeText(String(body.rollNumber || ''), 40);
    const classInfo = sanitizeText(String(body.classInfo || '11th Batch of DHBC'), 100);
    const department = sanitizeText(String(body.department || classInfo || '11th Batch of DHBC'), 100);
    const contactEmail = sanitizeText(String(body.contactEmail || ''), 120).toLowerCase();
    const contactPhone = sanitizeText(String(body.contactPhone || ''), 40);
    const avatarUrl = sanitizeMediaUrl(body.avatarUrl, '/images/avatar_admin_portrait.jpg');
    const status = body.status === 'inactive' ? 'inactive' : 'active';
    const rawPassword = String(body.password || '');

    const rawAddr = (body.address || {}) as Record<string, unknown>;
    const address: StudentAddress = {
      villageArea: sanitizeText(String(rawAddr.villageArea || ''), 120),
      postOffice: sanitizeText(String(rawAddr.postOffice || ''), 120),
      policeStation: sanitizeText(String(rawAddr.policeStation || ''), 120),
      district: sanitizeText(String(rawAddr.district || ''), 120),
      state: sanitizeText(String(rawAddr.state || ''), 120),
      pinCode: sanitizeText(String(rawAddr.pinCode || ''), 20),
      country: sanitizeText(String(rawAddr.country || 'India'), 80),
    };

    if (
      fullName.length < 2 ||
      username.length < 3 ||
      studentId.length < 2 ||
      rollNumber.length < 1 ||
      contactPhone.length < 3 ||
      rawPassword.length < 6
    ) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Full Name, Username, Student ID, Roll Number, Phone Number, and Password (min 6 chars) are required.',
      };
    }

    if (contactEmail.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Please enter a valid email address or leave Contact Email empty.',
      };
    }

    if (state.users.some((u) => u.username.toLowerCase() === username)) {
      return { ok: false, statusCode: 409, error: 'That username is already assigned to another account.' };
    }

    const newUid = `student_${Date.now()}`;
    const newStudent: UserProfile = {
      uid: newUid,
      fullName,
      username,
      studentId,
      rollNumber,
      role: 'student',
      status,
      contactEmail,
      contactPhone,
      avatarUrl,
      department,
      classInfo,
      address,
      createdAt: now,
      updatedAt: now,
    };

    state.users.push(newStudent);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'ACCOUNT_CREATION',
        details: `Created student account for ${fullName} (@${username}, ID: ${studentId})`,
        targetId: newUid,
        createdAt: now,
      })
    );
    return { ok: true, student: newStudent, createdUser: newStudent, state };
  }

  // 3. UPDATE_STUDENT
  if (action === 'UPDATE_STUDENT') {
    if (actor.role !== 'admin') {
      return {
        ok: false,
        statusCode: 403,
        error: 'Forbidden: Student profiles are managed exclusively by SUPER ADMIN.',
      };
    }
    const targetUid = String(body.targetUid || '');
    const targetUser = state.users.find((u) => u.uid === targetUid);
    if (!targetUser) {
      return { ok: false, statusCode: 404, error: 'Student account not found.' };
    }

    const patch = (body.patch || {}) as Record<string, unknown>;
    if (typeof patch.username === 'string') {
      const cleanUsername = sanitizeText(patch.username, 64).toLowerCase();
      if (state.users.some((u) => u.uid !== targetUid && u.username.toLowerCase() === cleanUsername)) {
        return { ok: false, statusCode: 409, error: 'Username is already taken by another union member.' };
      }
      targetUser.username = cleanUsername;
    }

    if (typeof patch.fullName === 'string') targetUser.fullName = sanitizeText(patch.fullName, 120);
    if (typeof patch.contactEmail === 'string') {
      const cleanEmail = sanitizeText(patch.contactEmail, 120).toLowerCase();
      if (cleanEmail.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return {
          ok: false,
          statusCode: 400,
          error: 'Please enter a valid email address or leave Contact Email empty.',
        };
      }
      targetUser.contactEmail = cleanEmail;
    }
    if (typeof patch.contactPhone === 'string') targetUser.contactPhone = sanitizeText(patch.contactPhone, 40);
    if (typeof patch.avatarUrl === 'string') targetUser.avatarUrl = sanitizeMediaUrl(patch.avatarUrl, targetUser.avatarUrl);
    if (typeof patch.studentId === 'string') targetUser.studentId = sanitizeText(patch.studentId, 40);
    if (typeof patch.rollNumber === 'string') targetUser.rollNumber = sanitizeText(patch.rollNumber, 40);
    if (typeof patch.classInfo === 'string') targetUser.classInfo = sanitizeText(patch.classInfo, 100);
    if (typeof patch.department === 'string') targetUser.department = sanitizeText(patch.department, 100);
    if (patch.status === 'active' || patch.status === 'inactive') targetUser.status = patch.status;
    if (patch.address && typeof patch.address === 'object') {
      const rawAddr = patch.address as Record<string, unknown>;
      targetUser.address = {
        villageArea: sanitizeText(String(rawAddr.villageArea ?? targetUser.address?.villageArea ?? ''), 120),
        postOffice: sanitizeText(String(rawAddr.postOffice ?? targetUser.address?.postOffice ?? ''), 120),
        policeStation: sanitizeText(String(rawAddr.policeStation ?? targetUser.address?.policeStation ?? ''), 120),
        district: sanitizeText(String(rawAddr.district ?? targetUser.address?.district ?? ''), 120),
        state: sanitizeText(String(rawAddr.state ?? targetUser.address?.state ?? ''), 120),
        pinCode: sanitizeText(String(rawAddr.pinCode ?? targetUser.address?.pinCode ?? ''), 20),
        country: sanitizeText(String(rawAddr.country ?? targetUser.address?.country ?? 'India'), 80),
      };
    }

    targetUser.updatedAt = now;
    if (Array.isArray(state.studentResults)) {
      for (const r of state.studentResults) {
        if (r.studentUid === targetUser.uid) {
          r.studentAvatar = targetUser.avatarUrl;
          r.studentName = targetUser.fullName;
        }
      }
    }
    if (Array.isArray(state.certificates)) {
      for (const c of state.certificates) {
        if (c.studentUid === targetUser.uid) {
          c.studentAvatar = targetUser.avatarUrl;
          c.studentName = targetUser.fullName;
        }
      }
    }
    if (Array.isArray(state.studentPoints)) {
      state.studentPoints = recomputeStudentPointSummaries(state.users, state.studentResults || [], now);
    }

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'PROFILE_UPDATE',
        details: `Updated profile details for ${targetUser.fullName} (@${targetUser.username})`,
        targetId: targetUser.uid,
        createdAt: now,
      })
    );
    return { ok: true, user: targetUser, state };
  }

  // 4. CHANGE_USERNAME
  if (action === 'CHANGE_USERNAME') {
    const newUsername = sanitizeText(String(body.newUsername || ''), 64).toLowerCase();
    if (newUsername.length < 3 || /\s/.test(newUsername)) {
      return { ok: false, statusCode: 400, error: 'Username must be at least 3 characters with no spaces.' };
    }
    if (state.users.some((u) => u.uid !== actor.uid && u.username.toLowerCase() === newUsername)) {
      return { ok: false, statusCode: 409, error: 'That username is already in use.' };
    }
    const previousUsername = actor.username;
    actor.username = newUsername;
    actor.updatedAt = now;
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'USERNAME_CHANGE',
        details: `Changed portal username from @${previousUsername} to @${newUsername}`,
        targetId: actor.uid,
        createdAt: now,
      })
    );
    return { ok: true, user: actor, state };
  }

  // 5. CHANGE_PASSWORD (records audit log when invoked)
  if (action === 'CHANGE_PASSWORD') {
    const newPassword = String(body.newPassword || '');
    if (newPassword.length < 6) {
      return { ok: false, statusCode: 400, error: 'New password must be at least 6 characters long.' };
    }
    actor.updatedAt = now;
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'PASSWORD_CHANGE',
        details: `Updated account security password for ${actor.fullName}`,
        targetId: actor.uid,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  // 6. UPDATE_AVATAR
  if (action === 'UPDATE_AVATAR') {
    const rawAvatarUrl = String(body.avatarUrl || '').trim();
    const avatarUrl = sanitizeMediaUrl(rawAvatarUrl, '');
    if (
      !avatarUrl ||
      (!avatarUrl.startsWith('/') && !avatarUrl.startsWith('http') && !avatarUrl.startsWith('data:image/'))
    ) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Please select a valid avatar preset or upload an image file.',
      };
    }

    const validation = validateStudentUpdatePayload(
      actor,
      { avatarUrl, updatedAt: now },
      { uid: actor.uid, role: actor.role, emailVerified: true }
    );
    if (!validation.valid) {
      return { ok: false, statusCode: 403, error: `Avatar update rejected (${validation.reason}).` };
    }

    actor.avatarUrl = avatarUrl;
    actor.updatedAt = now;

    if (Array.isArray(state.studentResults)) {
      for (const r of state.studentResults) {
        if (r.studentUid === actor.uid) {
          r.studentAvatar = avatarUrl;
        }
      }
    }
    if (Array.isArray(state.certificates)) {
      for (const c of state.certificates) {
        if (c.studentUid === actor.uid) {
          c.studentAvatar = avatarUrl;
        }
      }
    }
    if (Array.isArray(state.studentPoints)) {
      state.studentPoints = recomputeStudentPointSummaries(state.users, state.studentResults || [], now);
    }

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'PROFILE_UPDATE',
        details: `Updated profile avatar image for ${actor.fullName} (@${actor.username})`,
        targetId: actor.uid,
        createdAt: now,
      })
    );
    return { ok: true, user: actor, state };
  }

  // 7. CMS ACTIONS (Admin Only)
  if (action === 'SAVE_ANNOUNCEMENT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Forbidden: Administrative privileges required.' };
    }
    const id = String(body.id || '');
    const title = sanitizeText(String(body.title || ''), 180);
    const content = sanitizeText(String(body.content || ''), 4000);
    const category = sanitizeText(String(body.category || 'Academic'), 60);
    const status = body.status === 'draft' ? 'draft' : 'published';
    const priority = body.priority === 'urgent' || body.priority === 'high' ? body.priority : 'normal';
    const showOnHomepage = body.showOnHomepage !== undefined ? Boolean(body.showOnHomepage) : true;
    const attachmentUrl = body.attachmentUrl ? sanitizeMediaUrl(body.attachmentUrl, '') || undefined : undefined;
    const attachmentName = body.attachmentName ? sanitizeText(String(body.attachmentName), 180) : undefined;

    if (title.length < 3 || content.length < 5) {
      return { ok: false, statusCode: 400, error: 'Announcement title and content are required.' };
    }

    const existingIdx = state.announcements.findIndex((a) => a.id === id);
    if (existingIdx >= 0) {
      const prev = state.announcements[existingIdx];
      const wasDraft = prev.status === 'draft';
      state.announcements[existingIdx] = {
        ...prev,
        title,
        content,
        category,
        status,
        priority,
        showOnHomepage,
        attachmentUrl: attachmentUrl !== undefined ? attachmentUrl : prev.attachmentUrl,
        attachmentName: attachmentName !== undefined ? attachmentName : prev.attachmentName,
        updatedAt: now,
      };
      if (status === 'published') {
        state.notifications.unshift({
          id: makeUniqueId('notif'),
          recipientId: 'ALL_STUDENTS',
          title: wasDraft
            ? 'New Official Announcement Published'
            : `Announcement Updated: ${title}`,
          message: title,
          type: 'announcement',
          read: false,
          readByUids: [],
          relatedId: prev.id,
          createdAt: now,
          updatedAt: now,
        });
      }
      state.activityLogs.unshift(
        createSanitizedActivityLog({
          id: makeUniqueId('log'),
          actorId: actor.uid,
          actorName: actor.fullName,
          actionType: status === 'published' ? 'CONTENT_PUBLICATION' : 'CONTENT_EDIT',
          details: `Updated announcement "${title}" (${status})`,
          targetId: prev.id,
          createdAt: now,
        })
      );
    } else {
      const newAnn: Announcement = {
        id: makeUniqueId('ann'),
        title,
        content,
        category,
        status,
        priority,
        showOnHomepage,
        attachmentUrl,
        attachmentName,
        authorId: actor.uid,
        authorName: actor.fullName,
        createdAt: now,
        updatedAt: now,
      };
      state.announcements.unshift(newAnn);
      if (status === 'published') {
        state.notifications.unshift({
          id: makeUniqueId('notif'),
          recipientId: 'ALL_STUDENTS',
          title: 'New Official Announcement Published',
          message: title,
          type: 'announcement',
          read: false,
          readByUids: [],
          relatedId: newAnn.id,
          createdAt: now,
          updatedAt: now,
        });
      }
      state.activityLogs.unshift(
        createSanitizedActivityLog({
          id: makeUniqueId('log'),
          actorId: actor.uid,
          actorName: actor.fullName,
          actionType: status === 'published' ? 'CONTENT_PUBLICATION' : 'CONTENT_EDIT',
          details: `Created announcement "${title}" (${status})`,
          targetId: newAnn.id,
          createdAt: now,
        })
      );
    }
    return { ok: true, state };
  }

  if (action === 'DELETE_ANNOUNCEMENT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Forbidden: Administrative privileges required.' };
    }
    const id = String(body.id || body.announcementId || '');
    const target = state.announcements.find((a) => a.id === id);
    if (!target) {
      return { ok: false, statusCode: 404, error: 'Announcement not found.' };
    }
    state.announcements = state.announcements.filter((a) => a.id !== id);
    state.notifications = state.notifications.filter((n) => n.relatedId !== id);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_DELETION',
        details: `Deleted announcement "${target.title}"`,
        targetId: id,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'SAVE_NOTICE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Forbidden: Administrative privileges required.' };
    }
    const id = String(body.id || '');
    const title = sanitizeText(String(body.title || ''), 180);
    const content = sanitizeText(String(body.content || ''), 3000);
    const referenceCode = sanitizeText(
      String(body.referenceCode || `CIR-AN/2026/${Math.floor(100 + Math.random() * 899)}`),
      50
    );
    const category = body.category ? sanitizeText(String(body.category), 60) : undefined;
    const effectiveDate = sanitizeText(String(body.effectiveDate || 'Immediate Effect'), 40);
    const status = body.status === 'draft' ? 'draft' : 'published';
    const showOnHomepage = body.showOnHomepage !== undefined ? Boolean(body.showOnHomepage) : true;
    const attachmentUrl = body.attachmentUrl ? sanitizeMediaUrl(body.attachmentUrl, '') || undefined : undefined;
    const attachmentName = body.attachmentName ? sanitizeText(String(body.attachmentName), 180) : undefined;

    if (title.length < 3 || content.length < 5) {
      return { ok: false, statusCode: 400, error: 'Notice title and content are required.' };
    }

    const existingIdx = state.notices.findIndex((n) => n.id === id);
    if (existingIdx >= 0) {
      const prev = state.notices[existingIdx];
      state.notices[existingIdx] = {
        ...prev,
        title,
        content,
        referenceCode,
        category: category ?? prev.category,
        effectiveDate,
        status,
        showOnHomepage,
        attachmentUrl: attachmentUrl !== undefined ? attachmentUrl : prev.attachmentUrl,
        attachmentName: attachmentName !== undefined ? attachmentName : prev.attachmentName,
        updatedAt: now,
      };
      if (status === 'published') {
        state.notifications.unshift({
          id: makeUniqueId('notif'),
          recipientId: 'ALL_STUDENTS',
          title:
            prev.status === 'draft'
              ? `Official Notice ${referenceCode}`
              : `Notice Updated ${referenceCode}`,
          message: title,
          type: 'notice',
          read: false,
          readByUids: [],
          relatedId: prev.id,
          createdAt: now,
          updatedAt: now,
        });
      }
      state.activityLogs.unshift(
        createSanitizedActivityLog({
          id: makeUniqueId('log'),
          actorId: actor.uid,
          actorName: actor.fullName,
          actionType: status === 'published' ? 'CONTENT_PUBLICATION' : 'CONTENT_EDIT',
          details: `Updated official notice ${referenceCode}: "${title}" (${status})`,
          targetId: prev.id,
          createdAt: now,
        })
      );
    } else {
      const newNotice: Notice = {
        id: makeUniqueId('not'),
        title,
        content,
        referenceCode,
        category,
        effectiveDate,
        status,
        showOnHomepage,
        attachmentUrl,
        attachmentName,
        authorId: actor.uid,
        createdAt: now,
        updatedAt: now,
      };
      state.notices.unshift(newNotice);
      if (status === 'published') {
        state.notifications.unshift({
          id: makeUniqueId('notif'),
          recipientId: 'ALL_STUDENTS',
          title: `Official Notice ${referenceCode}`,
          message: title,
          type: 'notice',
          read: false,
          readByUids: [],
          relatedId: newNotice.id,
          createdAt: now,
          updatedAt: now,
        });
      }
      state.activityLogs.unshift(
        createSanitizedActivityLog({
          id: makeUniqueId('log'),
          actorId: actor.uid,
          actorName: actor.fullName,
          actionType: status === 'published' ? 'CONTENT_PUBLICATION' : 'CONTENT_EDIT',
          details: `Issued notice ${referenceCode}: "${title}" (${status})`,
          targetId: newNotice.id,
          createdAt: now,
        })
      );
    }
    return { ok: true, state };
  }

  if (action === 'DELETE_NOTICE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Forbidden: Administrative privileges required.' };
    }
    const id = String(body.id || body.noticeId || '');
    const target = state.notices.find((n) => n.id === id);
    if (!target) {
      return { ok: false, statusCode: 404, error: 'Notice not found.' };
    }
    state.notices = state.notices.filter((n) => n.id !== id);
    state.notifications = state.notifications.filter((n) => n.relatedId !== id);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_DELETION',
        details: `Deleted notice "${target.title}"`,
        targetId: id,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'SAVE_GALLERY') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Forbidden: Administrative privileges required.' };
    }
    const id = String(body.id || '');
    const title = sanitizeText(String(body.title || ''), 150);
    const caption = sanitizeText(String(body.caption || ''), 1000);
    const imageUrl = sanitizeMediaUrl(body.imageUrl, '/images/union_hall_symposium.jpg');
    const category = sanitizeText(String(body.category || 'Academic Archive'), 60);
    const status = body.status === 'draft' ? 'draft' : 'published';
    const destination: MediaDestination = body.destination === 'user' ? 'user' : 'public';
    const showOnHomepage = destination === 'public';

    if (title.length < 2 || caption.length < 2) {
      return { ok: false, statusCode: 400, error: 'Gallery title and caption are required.' };
    }

    const existingIdx = state.gallery.findIndex((g) => g.id === id);
    const targetId = existingIdx >= 0 ? state.gallery[existingIdx].id : makeUniqueId('gal');
    if (existingIdx >= 0) {
      const prev = state.gallery[existingIdx];
      state.gallery[existingIdx] = {
        ...prev,
        title,
        caption,
        imageUrl,
        category,
        status,
        destination,
        showOnHomepage,
        updatedAt: now,
      };
    } else {
      const newItem: GalleryItem = {
        id: targetId,
        title,
        caption,
        imageUrl,
        category,
        status,
        destination,
        showOnHomepage,
        authorId: actor.uid,
        createdAt: now,
        updatedAt: now,
      };
      state.gallery.unshift(newItem);
    }
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: status === 'published' ? 'CONTENT_PUBLICATION' : 'CONTENT_EDIT',
        details: `Saved gallery archive entry "${title}" (${status})`,
        targetId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_GALLERY') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Forbidden: Administrative privileges required.' };
    }
    const id = String(body.id || body.galleryId || '');
    const target = state.gallery.find((g) => g.id === id);
    if (!target) {
      return { ok: false, statusCode: 404, error: 'Gallery item not found.' };
    }
    state.gallery = state.gallery.filter((g) => g.id !== id);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_DELETION',
        details: `Removed gallery photograph "${target.title}"`,
        targetId: id,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'UPDATE_SETTINGS') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Forbidden: Administrative privileges required.' };
    }
    state.settings = {
      ...state.settings,
      unionName: sanitizeText(String(body.unionName || state.settings.unionName), 120),
      academicSession: sanitizeText(String(body.academicSession || state.settings.academicSession), 60),
      motto: sanitizeText(String(body.motto || state.settings.motto), 200),
      missionStatement: sanitizeText(String(body.missionStatement || state.settings.missionStatement), 2500),
      facultyAdvisor: sanitizeText(String(body.facultyAdvisor || state.settings.facultyAdvisor), 120),
      unionPresident: sanitizeText(String(body.unionPresident || state.settings.unionPresident), 120),
      generalSecretary: sanitizeText(String(body.generalSecretary || state.settings.generalSecretary), 120),
      officeLocation: sanitizeText(String(body.officeLocation || state.settings.officeLocation), 160),
      officeEmail: sanitizeText(String(body.officeEmail || state.settings.officeEmail), 120),
      bannerImageUrl: body.bannerImageUrl
        ? sanitizeMediaUrl(body.bannerImageUrl, state.settings.bannerImageUrl)
        : state.settings.bannerImageUrl,
      updatedBy: actor.uid,
      updatedAt: now,
    };
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_EDIT',
        details: 'Updated AL-NIBRAS Class Union charter and institutional settings',
        targetId: 'union_settings',
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  // 8. DIRECT MESSAGING
  if (action === 'SEND_MESSAGE') {
    const subject = sanitizeText(String(body.subject || ''), 160);
    const messageBody = sanitizeText(String(body.body || ''), 3000);
    const recipientId = sanitizeText(String(body.recipientId || 'admin_super'), 128);
    const attachmentUrl = body.attachmentUrl ? sanitizeMediaUrl(body.attachmentUrl, '') || undefined : undefined;
    const attachmentName = body.attachmentName ? sanitizeText(String(body.attachmentName), 180) : undefined;
    if (subject.length < 2 || messageBody.length < 2) {
      return { ok: false, statusCode: 400, error: 'Message subject and body are required.' };
    }
    const msg: DirectMessage = {
      id: makeUniqueId('msg'),
      senderId: actor.uid,
      senderName: actor.fullName,
      recipientId,
      subject,
      body: messageBody,
      status: 'unread',
      attachmentUrl,
      attachmentName,
      createdAt: now,
      updatedAt: now,
    };
    state.messages.unshift(msg);
    return { ok: true, state };
  }

  if (action === 'REPLY_MESSAGE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Forbidden: Only SUPER ADMIN can reply to portal inquiries.' };
    }
    const messageId = String(body.messageId || '');
    const replyText = sanitizeText(String(body.replyText || ''), 2000);
    const targetMsg = state.messages.find((m) => m.id === messageId);
    if (!targetMsg || replyText.length < 2) {
      return { ok: false, statusCode: 400, error: 'Valid message and reply text are required.' };
    }
    targetMsg.status = 'replied';
    targetMsg.replyText = replyText;
    targetMsg.updatedAt = now;
    return { ok: true, state };
  }

  if (action === 'DELETE_MESSAGE') {
    const messageId = String(body.messageId || body.id || '');
    const targetMsg = state.messages.find((m) => m.id === messageId);
    if (!targetMsg) {
      return { ok: false, statusCode: 404, error: 'Message not found.' };
    }
    if (actor.role !== 'admin' && targetMsg.senderId !== actor.uid) {
      return { ok: false, statusCode: 403, error: 'Forbidden: You can only delete your own messages.' };
    }
    state.messages = state.messages.filter((m) => m.id !== messageId);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_DELETION',
        details: `Deleted message inquiry "${targetMsg.subject}"`,
        targetId: messageId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  // 9. NOTIFICATIONS & ACTIVITY LOGS
  if (action === 'MARK_NOTIFICATION_READ') {
    const notifId = String(body.notificationId || '');
    const notif = state.notifications.find((n) => n.id === notifId);
    if (notif) {
      const canMark =
        actor.role === 'admin' ||
        notif.recipientId === actor.uid ||
        notif.recipientId === 'ALL_USERS' ||
        (actor.role === 'student' && notif.recipientId === 'ALL_STUDENTS') ||
        (actor.role === 'teacher' && notif.recipientId === 'ALL_STAFF');
      if (!canMark) {
        return { ok: false, statusCode: 403, error: 'Forbidden: You cannot modify another user notification.' };
      }
      const readBy = new Set(notif.readByUids || []);
      readBy.add(actor.uid);
      notif.readByUids = Array.from(readBy);
      notif.updatedAt = now;
    }
    return { ok: true, state };
  }

  if (action === 'MARK_ALL_NOTIFICATIONS_READ') {
    for (const notif of state.notifications) {
      const isRecipient =
        actor.role === 'admin' ||
        notif.recipientId === actor.uid ||
        notif.recipientId === 'ALL_USERS' ||
        (actor.role === 'student' && notif.recipientId === 'ALL_STUDENTS') ||
        (actor.role === 'teacher' && notif.recipientId === 'ALL_STAFF');
      if (isRecipient) {
        const readBy = new Set(notif.readByUids || []);
        readBy.add(actor.uid);
        notif.readByUids = Array.from(readBy);
        notif.updatedAt = now;
      }
    }
    return { ok: true, state };
  }

  if (action === 'DELETE_NOTIFICATION') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete notifications.' };
    }
    const notifId = String(body.notificationId || body.id || '');
    if (!state.notifications.some((n) => n.id === notifId)) {
      return { ok: false, statusCode: 404, error: 'Notification not found.' };
    }
    state.notifications = state.notifications.filter((n) => n.id !== notifId);
    return { ok: true, state };
  }

  if (action === 'DELETE_ACTIVITY_LOG') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete activity logs.' };
    }
    const logId = String(body.logId || body.id || '');
    if (!state.activityLogs.some((l) => l.id === logId)) {
      return { ok: false, statusCode: 404, error: 'Activity log entry not found.' };
    }
    state.activityLogs = state.activityLogs.filter((l) => l.id !== logId);
    return { ok: true, state };
  }

  // 10. ACCOUNT DELETION / PASSWORD RESET AUDIT
  if (action === 'DELETE_ACCOUNT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete accounts.' };
    }
    const targetUid = String(body.targetUid || body.uid || body.id || '');
    if (targetUid === 'admin_super' || targetUid === actor.uid) {
      return { ok: false, statusCode: 400, error: 'Cannot delete main SUPER ADMIN account.' };
    }
    const idx = state.users.findIndex((u) => u.uid === targetUid);
    if (idx === -1) {
      return { ok: false, statusCode: 404, error: 'Account not found.' };
    }
    const deletedUser = state.users[idx];
    if (deletedUser.username.toLowerCase() === 'alnibras@admin') {
      return { ok: false, statusCode: 400, error: 'Cannot delete main SUPER ADMIN account.' };
    }
    state.users.splice(idx, 1);
    if (state.fines) state.fines = state.fines.filter((f) => f.studentUid !== targetUid);
    if (state.studentResults) state.studentResults = state.studentResults.filter((sr) => sr.studentUid !== targetUid);
    if (state.certificates) state.certificates = state.certificates.filter((c) => c.studentUid !== targetUid);
    if (state.pointTransactions) state.pointTransactions = state.pointTransactions.filter((pt) => pt.studentUid !== targetUid);
    if (state.studentPoints) state.studentPoints = state.studentPoints.filter((sp) => sp.studentUid !== targetUid);
    if (state.programResults) {
      for (const prog of state.programResults) {
        if (Array.isArray(prog.participants)) {
          prog.participants = prog.participants.filter((p) => p.studentUid !== targetUid);
        }
      }
    }
    if (state.messages) {
      state.messages = state.messages.filter((m) => m.senderId !== targetUid && m.recipientId !== targetUid);
    }
    if (state.chatMessages) {
      state.chatMessages = state.chatMessages.filter(
        (m) => m.conversationId !== targetUid && m.senderId !== targetUid && m.recipientId !== targetUid
      );
    }
    if (state.notifications) {
      state.notifications = state.notifications.filter((n) => n.recipientId !== targetUid);
    }
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'ACCOUNT_DELETED',
        details: `Deleted ${deletedUser.role} account and cleaned up associated records: ${deletedUser.fullName} (@${deletedUser.username})`,
        targetId: targetUid,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'INITIATE_PASSWORD_RESET') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can initiate administrative password resets.' };
    }
    const targetUid = String(body.targetUid || '');
    const newPassword = String(body.newPassword || '');
    const notes = sanitizeText(String(body.notes || 'Administrative reset initiated'), 300);
    const targetUser = state.users.find((u) => u.uid === targetUid);
    if (!targetUser) {
      return { ok: false, statusCode: 404, error: 'Target account not found.' };
    }
    if (newPassword.length < 6) {
      return { ok: false, statusCode: 400, error: 'Password must be at least 6 characters long.' };
    }
    const resetLog: PasswordResetLog = {
      id: makeUniqueId('pwd_rst'),
      targetUid,
      targetName: targetUser.fullName,
      targetRole: targetUser.role,
      targetUsername: targetUser.username,
      initiatedByUid: actor.uid,
      initiatedByName: actor.fullName,
      status: 'completed',
      initiatedAt: now,
      completedAt: now,
      notes,
    };
    if (!state.passwordResetLogs) state.passwordResetLogs = [];
    state.passwordResetLogs.unshift(resetLog);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'PASSWORD_RESET_INITIATED',
        details: `Administrative password reset executed for @${targetUser.username}`,
        targetId: targetUid,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  // 11. FINES
  if (action === 'CREATE_FINE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can issue fines.' };
    }
    const targetStudentUids = Array.isArray(body.targetStudentUids) ? (body.targetStudentUids as string[]) : [];
    const title = sanitizeText(String(body.title || ''), 150);
    const description = sanitizeText(String(body.description || ''), 1000);
    const parsedAmount = Number(body.amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return { ok: false, statusCode: 400, error: 'Fine amount must be greater than ₹0.' };
    }
    const amount = Math.round(parsedAmount * 100) / 100;
    const category = sanitizeText(String(body.category || 'Library'), 80);
    const issueDate = String(body.issueDate || getIndiaDateISO());
    const dueDate = String(body.dueDate || getIndiaDateISO());
    const documentUrl = sanitizeMediaUrl(body.documentUrl, '');
    const documentName = sanitizeText(String(body.documentName || ''), 150);

    if (!title) return { ok: false, statusCode: 400, error: 'Fine title is required.' };
    if (targetStudentUids.length === 0) return { ok: false, statusCode: 400, error: 'No student recipients selected.' };
    if (!state.fines) state.fines = [];
    if (!state.notifications) state.notifications = [];

    for (const uid of targetStudentUids) {
      const student = state.users.find((u) => u.uid === uid || u.studentId === uid);
      if (!student) continue;
      const fineRecord: FineRecord = {
        id: makeUniqueId('fine'),
        studentUid: student.uid,
        studentName: student.fullName,
        studentRoll: student.rollNumber,
        studentDepartment: student.department,
        title,
        description,
        amount,
        paidAmount: 0,
        remainingAmount: amount,
        payments: [],
        category,
        status: 'unpaid',
        issueDate,
        dueDate,
        documentUrl: documentUrl || undefined,
        documentName: documentName || undefined,
        createdBy: actor.uid,
        createdAt: now,
        updatedAt: now,
      };
      state.fines.unshift(fineRecord);
      state.notifications.unshift({
        id: makeUniqueId('notif'),
        recipientId: student.uid,
        title: `Fine Notice Issued: ${title}`,
        message: `Amount: ${formatINR(amount)}. Due date: ${dueDate}. Please review notice in My Fines.`,
        type: 'fine',
        read: false,
        readByUids: [],
        relatedId: fineRecord.id,
        createdAt: now,
        updatedAt: now,
      });
    }
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'FINE_ISSUED',
        details: `Issued fine "${title}" (${formatINR(amount)}) to ${targetStudentUids.length} student(s)`,
        targetId: targetStudentUids[0] || 'fines',
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'UPDATE_FINE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can edit fines.' };
    }
    const fineId = String(body.fineId || body.id || '');
    const fine = (state.fines || []).find((f) => f.id === fineId);
    if (!fine) return { ok: false, statusCode: 404, error: 'Fine not found.' };
    if (body.title) fine.title = sanitizeText(String(body.title), 150);
    if (body.description !== undefined) fine.description = sanitizeText(String(body.description), 1000);
    if (body.amount !== undefined) {
      const nextAmount = Number(body.amount);
      if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
        return { ok: false, statusCode: 400, error: 'Fine amount must be greater than ₹0.' };
      }
      fine.amount = Math.round(nextAmount * 100) / 100;
    }
    if (body.category) fine.category = sanitizeText(String(body.category), 80);
    if (body.issueDate) fine.issueDate = String(body.issueDate);
    if (body.dueDate) fine.dueDate = String(body.dueDate);
    if (body.status) fine.status = body.status as FineRecord['status'];
    if (body.documentUrl !== undefined) fine.documentUrl = sanitizeMediaUrl(body.documentUrl, '');
    if (body.documentName !== undefined) fine.documentName = sanitizeText(String(body.documentName), 150);

    if (fine.status === 'paid') {
      fine.paidAmount = fine.amount;
      fine.remainingAmount = 0;
      fine.paidAt = fine.paidAt || now;
    } else if (fine.status === 'cancelled') {
      fine.remainingAmount = 0;
      fine.paidAt = undefined;
    } else {
      const currentPaid = Math.min(fine.amount, Math.max(0, fine.paidAmount ?? 0));
      fine.paidAmount = Math.round(currentPaid * 100) / 100;
      fine.remainingAmount = Math.max(0, Math.round((fine.amount - fine.paidAmount) * 100) / 100);
      if (fine.remainingAmount === 0) {
        fine.status = 'paid';
        fine.paidAt = fine.paidAt || now;
      } else if (fine.paidAmount > 0) {
        fine.status = 'partial';
        fine.paidAt = undefined;
      }
    }
    fine.updatedAt = now;
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'FINE_STATUS_UPDATED',
        details: `Updated fine "${fine.title}" for ${fine.studentName}`,
        targetId: fineId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_FINE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete fines.' };
    }
    const fineId = String(body.fineId || body.id || '');
    if (!state.fines) state.fines = [];
    const idx = state.fines.findIndex((f) => f.id === fineId);
    if (idx === -1) return { ok: false, statusCode: 404, error: 'Fine record not found.' };
    const deletedFine = state.fines[idx];
    state.fines.splice(idx, 1);
    state.notifications = state.notifications.filter((n) => n.relatedId !== fineId);
    state.income = (state.income || []).filter((inc) => inc.sourceFineId !== fineId);
    state.financialReceipts = (state.financialReceipts || []).filter((r) => r.sourceRecordId !== fineId);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'FINE_DELETED',
        details: `Deleted fine "${deletedFine.title}" for ${deletedFine.studentName}`,
        targetId: fineId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'UPDATE_FINE_STATUS') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can change fine settlement status.' };
    }
    const fineId = String(body.fineId || body.id || '');
    const newStatus = String(body.status || 'unpaid') as FineRecord['status'];
    const fine = (state.fines || []).find((f) => f.id === fineId);
    if (!fine) return { ok: false, statusCode: 404, error: 'Fine not found.' };
    fine.status = newStatus;
    if (newStatus === 'paid') {
      fine.paidAmount = fine.amount;
      fine.remainingAmount = 0;
      fine.paidAt = now;
    } else if (newStatus === 'cancelled') {
      fine.remainingAmount = 0;
      fine.paidAt = undefined;
    } else if (newStatus === 'unpaid' || newStatus === 'overdue') {
      fine.paidAmount = 0;
      fine.remainingAmount = fine.amount;
      fine.payments = [];
      fine.paidAt = undefined;
    }
    fine.updatedAt = now;
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'FINE_STATUS_UPDATED',
        details: `Updated fine status to ${newStatus.toUpperCase()} for ${fine.studentName}`,
        targetId: fineId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'RECORD_FINE_PAYMENT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can record fine payments.' };
    }
    const fineId = String(body.fineId || body.id || '');
    if (!state.fines) state.fines = [];
    if (!state.income) state.income = [];
    if (!state.financialReceipts) state.financialReceipts = [];
    if (!state.financialAuditLogs) state.financialAuditLogs = [];
    if (!state.notifications) state.notifications = [];

    const fine = state.fines.find((f) => f.id === fineId);
    if (!fine) {
      return { ok: false, statusCode: 404, error: 'Fine record not found.' };
    }
    if (fine.status === 'cancelled') {
      return { ok: false, statusCode: 400, error: 'Cannot record payment for a cancelled fine.' };
    }

    const { total, paid: currentPaid, remaining: currentRemaining } = getFineAmounts(fine);
    if (currentRemaining <= 0) {
      return { ok: false, statusCode: 400, error: 'This fine has already been paid in full.' };
    }

    const rawAmount = Number(body.amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0 || rawAmount > currentRemaining + 0.001) {
      return {
        ok: false,
        statusCode: 400,
        error: `Payment amount must be between ₹1 and ${formatINR(currentRemaining)}.`,
      };
    }

    const payAmount = Math.min(currentRemaining, Math.round(rawAmount * 100) / 100);
    const date = String(body.date || getIndiaDateISO());
    const paymentMethod = (body.paymentMethod || 'Cash') as PaymentMethodType;
    const referenceNumber = sanitizeText(
      String(body.referenceNumber || `FINE-${Date.now().toString().slice(-6)}`),
      80
    );
    const remarks = sanitizeText(String(body.remarks || ''), 400);
    const receiptNumber = `ALN-RCP-2026-${String(state.financialReceipts.length + 1).padStart(4, '0')}`;

    const nextPaid = Math.min(total, Math.round((currentPaid + payAmount) * 100) / 100);
    const nextRemaining = Math.max(0, Math.round((total - nextPaid) * 100) / 100);

    fine.paidAmount = nextPaid;
    fine.remainingAmount = nextRemaining;
    fine.status = nextRemaining === 0 ? 'paid' : 'partial';
    fine.paidAt = nextRemaining === 0 ? now : undefined;
    fine.updatedAt = now;
    if (!Array.isArray(fine.payments)) fine.payments = [];
    fine.payments.unshift({
      id: makeUniqueId('fp'),
      amount: payAmount,
      date,
      paymentMethod,
      receiptNumber,
      referenceNumber,
      remarks,
      recordedBy: actor.uid,
      createdAt: now,
    });

    state.income.unshift({
      id: makeUniqueId('inc'),
      receiptNumber,
      title: `Fine Payment: ${fine.title} — ${fine.studentName}`,
      category: 'Fine Collection',
      amount: payAmount,
      date,
      receivedFrom: `${fine.studentName} (${fine.studentRoll})`,
      studentUid: fine.studentUid,
      studentId: fine.studentRoll,
      studentName: fine.studentName,
      paymentMethod,
      referenceNumber,
      description:
        remarks ||
        `${nextRemaining === 0 ? 'Full' : 'Partial'} settlement towards ${fine.title}`,
      sourceType: 'DUE_PAYMENT',
      sourceFineId: fine.id,
      verified: true,
      createdBy: actor.uid,
      createdAt: now,
      updatedAt: now,
    });

    const receipt: FinancialReceiptRecord = {
      id: makeUniqueId('rcp'),
      receiptNumber,
      type: 'fine_payment',
      sourceType: 'FINE_PAYMENT',
      sourceRecordId: fine.id,
      studentUid: fine.studentUid,
      studentId: fine.studentRoll,
      studentName: fine.studentName,
      payerOrPayeeName: fine.studentName,
      title: `${nextRemaining === 0 ? 'Full' : 'Partial'} Fine Payment: ${fine.title}`,
      category: fine.category,
      amount: payAmount,
      date,
      paymentMethod,
      referenceNumber,
      remarks: `Paid: ${formatINR(nextPaid)} / ${formatINR(total)} · Remaining: ${formatINR(nextRemaining)}`,
      authorizedBy: actor.fullName,
      createdAt: now,
    };
    state.financialReceipts.unshift(receipt);

    state.notifications.unshift({
      id: makeUniqueId('notif'),
      recipientId: fine.studentUid,
      title:
        nextRemaining === 0
          ? `Fine Settled in Full: ${fine.title}`
          : `Partial Fine Payment Recorded: ${fine.title}`,
      message: `Paid ${formatINR(payAmount)}. Total paid: ${formatINR(nextPaid)} of ${formatINR(total)}. Remaining balance: ${formatINR(nextRemaining)}.`,
      type: 'fine',
      read: false,
      readByUids: [],
      relatedId: fine.id,
      createdAt: now,
      updatedAt: now,
    });

    state.financialAuditLogs.unshift({
      id: makeUniqueId('fa'),
      action: 'FINE_PAYMENT_RECORDED',
      details: `Recorded ${formatINR(payAmount)} fine payment from ${fine.studentName} towards "${fine.title}" (Remaining: ${formatINR(nextRemaining)}, ${receiptNumber})`,
      amount: payAmount,
      actorId: actor.uid,
      actorName: actor.fullName,
      targetId: fine.id,
      createdAt: now,
    });

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'FINE_STATUS_UPDATED',
        details: `Recorded ${formatINR(payAmount)} payment on fine "${fine.title}" for ${fine.studentName} (${nextRemaining === 0 ? 'PAID' : `PARTIAL · ${formatINR(nextRemaining)} left`})`,
        targetId: fine.id,
        createdAt: now,
      })
    );
    return { ok: true, state, receipt };
  }

  // 12. CHAT MESSAGES (1-to-1 personal chat across all active accounts)
  if (action === 'SEND_CHAT_MESSAGE') {
    const requestedRecipientId = String(body.recipientId || '').trim();
    if (!requestedRecipientId) {
      return { ok: false, statusCode: 400, error: 'Recipient account is required for personal chat.' };
    }
    if (requestedRecipientId === actor.uid) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Cannot send a personal chat message to your own account.',
      };
    }
    const recipientUser = state.users.find(
      (u) => u.uid === requestedRecipientId && u.status === 'active'
    );
    if (!recipientUser) {
      return {
        ok: false,
        statusCode: 404,
        error: 'Recipient account not found or currently inactive.',
      };
    }

    const recipientId = recipientUser.uid;
    const text = sanitizeText(String(body.text || ''), 2000);
    const attachmentUrl = sanitizeMediaUrl(body.attachmentUrl, '');
    const attachmentName = sanitizeText(String(body.attachmentName || ''), 150);
    const attachmentType = sanitizeText(String(body.attachmentType || ''), 60);
    const replyToId = body.replyToId ? sanitizeText(String(body.replyToId), 80) : undefined;
    const replyToSenderName = body.replyToSenderName ? sanitizeText(String(body.replyToSenderName), 120) : undefined;
    const replyToText = body.replyToText ? sanitizeText(String(body.replyToText), 300) : undefined;
    const forwardedFromName = body.forwardedFromName ? sanitizeText(String(body.forwardedFromName), 120) : undefined;

    if (!text && !attachmentUrl) {
      return { ok: false, statusCode: 400, error: 'Cannot send empty message.' };
    }
    const conversationId = [actor.uid, recipientId].sort().join('__');
    if (!state.chatMessages) state.chatMessages = [];

    const newMsg: ChatMessage = {
      id: makeUniqueId('chat'),
      conversationId,
      senderId: actor.uid,
      senderName: actor.fullName,
      senderRole: actor.role,
      recipientId,
      text,
      attachmentUrl: attachmentUrl || undefined,
      attachmentName: attachmentName || undefined,
      attachmentType: attachmentType || undefined,
      replyToId,
      replyToSenderName,
      replyToText,
      forwardedFromName,
      read: false,
      delivered: true,
      createdAt: now,
    };
    state.chatMessages.push(newMsg);
    state.notifications.unshift({
      id: makeUniqueId('notif'),
      recipientId,
      title: `New Message from ${actor.fullName}`,
      message: text.slice(0, 80) || 'Sent an attachment',
      type: 'chat',
      read: false,
      readByUids: [],
      relatedId: newMsg.id,
      createdAt: now,
      updatedAt: now,
    });
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'LIVE_MESSAGE_SENT',
        details: `Sent live message to ${recipientUser.fullName} (${recipientId})`,
        targetId: conversationId,
        createdAt: now,
      })
    );
    return { ok: true, state, message: newMsg };
  }

  if (action === 'MARK_CHAT_READ') {
    const peerId = String(body.peerId || body.conversationId || '').trim();
    const pairConversationId = peerId ? [actor.uid, peerId].sort().join('__') : '';
    if (peerId) {
      for (const m of state.chatMessages || []) {
        if (
          !m.read &&
          m.recipientId === actor.uid &&
          (m.senderId === peerId ||
            m.conversationId === peerId ||
            m.conversationId === pairConversationId)
        ) {
          m.read = true;
        }
      }
    }
    return { ok: true, state };
  }

  if (action === 'DELETE_CHAT_MESSAGE') {
    const chatMessageId = String(body.chatMessageId || body.id || '');
    if (!state.chatMessages) state.chatMessages = [];
    const targetMsg = state.chatMessages.find((m) => m.id === chatMessageId);
    if (!targetMsg) return { ok: false, statusCode: 404, error: 'Chat message not found.' };
    if (actor.role !== 'admin' && targetMsg.senderId !== actor.uid) {
      return { ok: false, statusCode: 403, error: 'Forbidden: Cannot delete this message.' };
    }
    state.chatMessages = state.chatMessages.filter((m) => m.id !== chatMessageId);
    state.notifications = state.notifications.filter((n) => n.relatedId !== chatMessageId);
    return { ok: true, state };
  }

  // 13. PROGRAM RESULTS, POINTS & CERTIFICATES
  if (action === 'SAVE_PROGRAM_RESULT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can publish program results.' };
    }
    const programName = sanitizeText(String(body.programName || ''), 150);
    const description = sanitizeText(String(body.description || ''), 2000);
    const programDate = String(body.programDate || getIndiaDateISO());
    const publicationDate = String(body.publicationDate || getIndiaDateISO());
    const programVenue = sanitizeText(String(body.programVenue || body.venue || ''), 160);
    const category = sanitizeText(String(body.category || 'General'), 80);
    const status = body.status === 'draft' ? 'draft' : 'published';
    const certificateUrl = sanitizeMediaUrl(body.certificateUrl, '');
    const certificateName = sanitizeText(String(body.certificateName || ''), 150);
    const documentUrl = sanitizeMediaUrl(body.documentUrl, '');
    const documentName = sanitizeText(String(body.documentName || ''), 150);
    const imageUrl = sanitizeMediaUrl(body.imageUrl, '');
    const certificateTitle = body.certificateTitle ? sanitizeText(String(body.certificateTitle), 120) : undefined;
    const certificateSubtitle = body.certificateSubtitle
      ? sanitizeText(String(body.certificateSubtitle), 160)
      : undefined;
    const rawParticipants = Array.isArray(body.participants)
      ? (body.participants as Partial<ProgramParticipant>[])
      : [];

    if (!programName) {
      return { ok: false, statusCode: 400, error: 'Program name is required.' };
    }

    if (!state.programResults) state.programResults = [];
    if (!state.studentResults) state.studentResults = [];
    if (!state.pointTransactions) state.pointTransactions = [];
    if (!state.certificates) state.certificates = [];

    const id = body.id ? String(body.id) : makeUniqueId('prog');
    const existingIdx = state.programResults.findIndex((p) => p.id === id);

    const currentSummaries = recomputeStudentPointSummaries(state.users, state.studentResults, now);
    const balanceMap = new Map<string, number>();
    for (const s of currentSummaries) {
      balanceMap.set(s.studentUid, s.totalPoints);
    }

    const existingProgramStudentResults = state.studentResults.filter((sr) => sr.programId === id);
    const claimedExistingSrIds = new Set<string>();

    const resolvedInputs = rawParticipants.map((p) => {
      const isCustomCandidate = Boolean(p.isCustomCandidate);
      const matchedStudent = !isCustomCandidate
        ? state.users.find(
            (u) =>
              u.role === 'student' &&
              ((p.studentUid && u.uid === p.studentUid) ||
                (p.studentId && u.studentId.toLowerCase() === String(p.studentId).toLowerCase()) ||
                (p.name && u.fullName.toLowerCase() === String(p.name).trim().toLowerCase()))
          )
        : undefined;

      const studentUid = isCustomCandidate
        ? ''
        : matchedStudent?.uid || (p.studentUid ? String(p.studentUid) : '');

      let existingSr: StudentResultRecord | undefined;
      if (studentUid) {
        const incomingId = p.id ? String(p.id).trim() : '';
        if (incomingId) {
          const byId = existingProgramStudentResults.find(
            (sr) => sr.id === incomingId && !claimedExistingSrIds.has(sr.id)
          );
          if (byId) {
            existingSr = byId;
            claimedExistingSrIds.add(byId.id);
          }
        }
        if (!existingSr && !incomingId) {
          const byUid = existingProgramStudentResults.find(
            (sr) => sr.studentUid === studentUid && !claimedExistingSrIds.has(sr.id)
          );
          if (byUid) {
            existingSr = byUid;
            claimedExistingSrIds.add(byUid.id);
          }
        }
      }

      return { p, isCustomCandidate, matchedStudent, studentUid, existingSr };
    });

    for (const prevSr of existingProgramStudentResults) {
      if (!claimedExistingSrIds.has(prevSr.id)) {
        const prevEffective = prevSr.status === 'published' ? prevSr.totalPoints : 0;
        const oldBal = balanceMap.get(prevSr.studentUid) ?? 0;
        const newBal = Math.max(0, oldBal - prevEffective);
        balanceMap.set(prevSr.studentUid, newBal);

        if (prevEffective > 0) {
          state.pointTransactions.unshift({
            id: makeUniqueId('pt'),
            studentUid: prevSr.studentUid,
            studentId: prevSr.studentId,
            studentName: prevSr.studentName,
            programId: id,
            programName,
            resultId: prevSr.id,
            deltaPoints: -prevEffective,
            previousBalance: oldBal,
            newBalance: newBal,
            reason: 'RESULT_DELETED',
            position: prevSr.position,
            grade: prevSr.grade,
            createdBy: actor.uid,
            createdAt: now,
          });
        }
        state.studentResults = state.studentResults.filter((r) => r.id !== prevSr.id);
        state.certificates = state.certificates.filter((c) => c.resultId !== prevSr.id);
      }
    }

    const normalizedParticipants: ProgramParticipant[] = [];
    const certSettings = state.certificateSettings || {
      title: 'CERTIFICATE OF ACHIEVEMENT',
      subtitle: 'OFFICIAL HONORS & SCHOLASTIC MERIT CONFERMENT',
      authorizedByName: 'SUPER ADMIN',
      authorizedByDesignation: 'Director General · AL-NIBRAS Class Union',
      unionName: 'AL-NIBRAS CLASS UNION',
      footerNote: '',
      showQrCode: true,
      updatedAt: now,
    };

    for (let i = 0; i < resolvedInputs.length; i++) {
      const { p, isCustomCandidate, matchedStudent, studentUid, existingSr } = resolvedInputs[i];
      const calc = calculateResultPoints(p.position, p.grade);
      const studentId = isCustomCandidate
        ? sanitizeText(String(p.studentId || 'CUSTOM'), 60) || 'CUSTOM'
        : matchedStudent?.studentId || (p.studentId ? String(p.studentId) : 'AN-STUDENT');
      const studentName = sanitizeText(
        (isCustomCandidate ? String(p.name || 'Candidate Scholar') : matchedStudent?.fullName || String(p.name || 'Student Scholar')),
        120
      );
      const studentAvatar = isCustomCandidate
        ? (p.studentAvatar || '').trim()
        : matchedStudent?.avatarUrl || p.studentAvatar || '/images/avatar_admin_portrait.jpg';
      const studentDepartment = isCustomCandidate
        ? sanitizeText(String(p.studentDepartment || 'Guest / Custom Entry'), 120)
        : matchedStudent?.department || p.studentDepartment || 'Classical Arabic & Rhetoric';
      const remarks = p.remarks ? sanitizeText(String(p.remarks), 400) : undefined;
      const rawAward = p.award ? sanitizeText(String(p.award), 100) : '';
      const award = rawAward && rawAward.toLowerCase() !== 'none' ? rawAward : undefined;

      const resultId =
        existingSr?.id || (p.id && String(p.id).startsWith('sr_') ? String(p.id) : `${makeUniqueId('sr')}_${i}`);
      const certificateId = existingSr?.certificateId || p.certificateId || `${makeUniqueId('cert')}_${i}`;

      if (studentUid) {
        const oldEffectivePoints = existingSr && existingSr.status === 'published' ? existingSr.totalPoints : 0;
        const newEffectivePoints = status === 'published' ? calc.totalPoints : 0;
        const deltaPoints = newEffectivePoints - oldEffectivePoints;
        const prevBal = balanceMap.get(studentUid) ?? 0;
        const nextBal = Math.max(0, prevBal + deltaPoints);
        balanceMap.set(studentUid, nextBal);

        const srRecord: StudentResultRecord = {
          id: resultId,
          programId: id,
          programName,
          programCategory: category,
          programDate,
          publicationDate,
          studentUid,
          studentId,
          studentName,
          studentAvatar,
          studentDepartment,
          position: calc.position,
          grade: calc.grade,
          award,
          positionPoints: calc.positionPoints,
          gradePoints: calc.gradePoints,
          totalPoints: calc.totalPoints,
          remarks,
          status,
          certificateId,
          createdBy: actor.uid,
          createdAt: existingSr?.createdAt || now,
          updatedAt: now,
        };

        const srIdx = state.studentResults.findIndex((r) => r.id === resultId);
        if (srIdx >= 0) state.studentResults[srIdx] = srRecord;
        else state.studentResults.unshift(srRecord);

        const existingCertIdx = state.certificates.findIndex(
          (c) => c.id === certificateId || c.resultId === resultId
        );
        const certNumber =
          existingCertIdx >= 0
            ? state.certificates[existingCertIdx].certificateNumber
            : `ALN-CERT-2026-${String(state.certificates.length + 1 + i).padStart(4, '0')}`;

        const certRecord: CertificateRecord = {
          id: certificateId,
          certificateNumber: certNumber,
          resultId,
          programId: id,
          programName,
          programCategory: category,
          programDate,
          programVenue: programVenue || undefined,
          publicationDate,
          studentUid,
          studentId,
          studentName,
          studentAvatar,
          studentDepartment,
          position: calc.position,
          grade: calc.grade,
          award,
          positionPoints: calc.positionPoints,
          gradePoints: calc.gradePoints,
          totalPoints: calc.totalPoints,
          authorizedByName: certSettings.authorizedByName || 'SUPER ADMIN',
          authorizedByDesignation:
            certSettings.authorizedByDesignation || 'Director General · AL-NIBRAS Class Union',
          unionName: certSettings.unionName || state.settings.unionName || 'AL-NIBRAS Class Union',
          certificateTitle: certificateTitle || undefined,
          qrVerificationCode: `https://alnibras-union.edu/verify/${certNumber}`,
          status: status === 'published' ? 'active' : 'revoked',
          createdAt: existingCertIdx >= 0 ? state.certificates[existingCertIdx].createdAt : now,
          updatedAt: now,
        };
        if (existingCertIdx >= 0) state.certificates[existingCertIdx] = certRecord;
        else state.certificates.unshift(certRecord);

        if (deltaPoints !== 0 || (!existingSr && status === 'published')) {
          state.pointTransactions.unshift({
            id: `${makeUniqueId('pt')}_${i}`,
            studentUid,
            studentId,
            studentName,
            programId: id,
            programName,
            resultId,
            deltaPoints,
            previousBalance: prevBal,
            newBalance: nextBal,
            reason: existingSr ? 'RESULT_EDITED' : 'RESULT_PUBLISHED',
            position: calc.position,
            grade: calc.grade,
            createdBy: actor.uid,
            createdAt: now,
          });
        }

        const wasPublished = existingSr && existingSr.status === 'published';
        const changedMetadata =
          existingSr &&
          (existingSr.award !== award ||
            existingSr.position !== calc.position ||
            existingSr.grade !== calc.grade);
        if (status === 'published' && (!wasPublished || deltaPoints !== 0 || changedMetadata)) {
          state.notifications.unshift({
            id: `${makeUniqueId('notif')}_${i}`,
            recipientId: studentUid,
            title: wasPublished
              ? `Result Updated: ${programName}`
              : `Official Result & Certificate Published: ${programName}`,
            message: `${studentName}: Position: ${calc.position} (${calc.positionPoints} pts) · Grade: ${calc.grade} (${calc.gradePoints} pts)${
              award ? ` · Award: ${award}` : ''
            } · Total Earned: ${calc.totalPoints} Points. Your certificate (${certNumber}) is ready for download.`,
            type: 'result',
            read: false,
            readByUids: [],
            relatedId: resultId,
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      const posLabel = calc.position !== 'None' ? calc.position : 'Participant';
      const gradeLabel = calc.grade !== 'None' ? `${calc.grade} Grade` : 'No Grade';
      normalizedParticipants.push({
        id: resultId,
        studentUid: studentUid || undefined,
        studentId,
        studentAvatar,
        studentDepartment,
        name: studentName,
        position: calc.position,
        grade: calc.grade,
        award,
        isCustomCandidate: isCustomCandidate || !studentUid ? true : undefined,
        positionPoints: calc.positionPoints,
        gradePoints: calc.gradePoints,
        totalPoints: calc.totalPoints,
        remarks,
        score: `${calc.totalPoints} Points (${posLabel} + ${gradeLabel})`,
        isWinner: calc.position === '1st Place',
        certificateId,
      });
    }

    const computedWinnerSummary =
      body.winnerSummary && String(body.winnerSummary).trim().length > 0
        ? sanitizeText(String(body.winnerSummary), 250)
        : normalizedParticipants
            .slice(0, 3)
            .map((p) => `${p.position !== 'None' ? p.position : 'Merit'} (${p.grade || 'None'}): ${p.name}`)
            .join(' · ') || 'Official Program Results Published';

    const resultRecord: ProgramResult = {
      id,
      programName,
      description,
      programDate,
      publicationDate,
      venue: programVenue || undefined,
      programVenue: programVenue || undefined,
      category,
      status,
      participants: normalizedParticipants,
      winnerSummary: computedWinnerSummary,
      certificateUrl: certificateUrl || undefined,
      certificateName: certificateName || undefined,
      documentUrl: documentUrl || undefined,
      documentName: documentName || undefined,
      imageUrl: imageUrl || undefined,
      certificateTitle,
      certificateSubtitle,
      authorId: actor.uid,
      createdAt: existingIdx >= 0 ? state.programResults[existingIdx].createdAt : now,
      updatedAt: now,
    };

    if (existingIdx >= 0) state.programResults[existingIdx] = resultRecord;
    else state.programResults.unshift(resultRecord);

    state.studentPoints = recomputeStudentPointSummaries(state.users, state.studentResults, now);

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'PROGRAM_RESULT_SAVED',
        details: `${existingIdx >= 0 ? 'Updated' : 'Published'} program result "${programName}" with ${normalizedParticipants.length} student result(s) and certificates`,
        targetId: id,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_PROGRAM_RESULT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete program results.' };
    }
    const programResultId = String(body.programResultId || body.id || '');
    if (!state.programResults) state.programResults = [];
    const idx = state.programResults.findIndex((p) => p.id === programResultId);
    if (idx === -1) return { ok: false, statusCode: 404, error: 'Program result not found.' };

    const deletedProgram = state.programResults[idx];
    const currentSummaries = recomputeStudentPointSummaries(state.users, state.studentResults || [], now);
    const balanceMap = new Map<string, number>();
    for (const s of currentSummaries) balanceMap.set(s.studentUid, s.totalPoints);

    const affectedResults = (state.studentResults || []).filter((sr) => sr.programId === programResultId);
    for (const sr of affectedResults) {
      const effectivePoints = sr.status === 'published' ? sr.totalPoints : 0;
      const oldBal = balanceMap.get(sr.studentUid) ?? 0;
      const newBal = Math.max(0, oldBal - effectivePoints);
      balanceMap.set(sr.studentUid, newBal);
      if (effectivePoints > 0) {
        state.pointTransactions.unshift({
          id: makeUniqueId('pt'),
          studentUid: sr.studentUid,
          studentId: sr.studentId,
          studentName: sr.studentName,
          programId: programResultId,
          programName: deletedProgram.programName,
          resultId: sr.id,
          deltaPoints: -effectivePoints,
          previousBalance: oldBal,
          newBalance: newBal,
          reason: 'RESULT_DELETED',
          position: sr.position,
          grade: sr.grade,
          createdBy: actor.uid,
          createdAt: now,
        });
      }
    }

    state.programResults.splice(idx, 1);
    state.studentResults = (state.studentResults || []).filter((sr) => sr.programId !== programResultId);
    state.certificates = (state.certificates || []).filter((c) => c.programId !== programResultId);
    state.studentPoints = recomputeStudentPointSummaries(state.users, state.studentResults, now);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'PROGRAM_RESULT_DELETED',
        details: `Deleted program result "${deletedProgram.programName}" and deducted points/certificates for ${affectedResults.length} student(s)`,
        targetId: programResultId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_STUDENT_RESULT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete student results.' };
    }
    const resultId = String(body.resultId || body.id || '');
    const sr = (state.studentResults || []).find((r) => r.id === resultId);
    if (!sr) return { ok: false, statusCode: 404, error: 'Student result record not found.' };

    const currentSummaries = recomputeStudentPointSummaries(state.users, state.studentResults || [], now);
    const oldBal = currentSummaries.find((s) => s.studentUid === sr.studentUid)?.totalPoints ?? 0;
    const effectivePoints = sr.status === 'published' ? sr.totalPoints : 0;
    const newBal = Math.max(0, oldBal - effectivePoints);

    if (effectivePoints > 0) {
      state.pointTransactions.unshift({
        id: makeUniqueId('pt'),
        studentUid: sr.studentUid,
        studentId: sr.studentId,
        studentName: sr.studentName,
        programId: sr.programId,
        programName: sr.programName,
        resultId: sr.id,
        deltaPoints: -effectivePoints,
        previousBalance: oldBal,
        newBalance: newBal,
        reason: 'RESULT_DELETED',
        position: sr.position,
        grade: sr.grade,
        createdBy: actor.uid,
        createdAt: now,
      });
    }

    state.studentResults = (state.studentResults || []).filter((r) => r.id !== resultId);
    state.certificates = (state.certificates || []).filter((c) => c.resultId !== resultId);
    state.studentPoints = recomputeStudentPointSummaries(state.users, state.studentResults, now);

    const parentProg = (state.programResults || []).find((p) => p.id === sr.programId);
    if (parentProg && Array.isArray(parentProg.participants)) {
      parentProg.participants = parentProg.participants.filter((p) =>
        p.id ? p.id !== resultId : p.studentUid !== sr.studentUid
      );
      parentProg.updatedAt = now;
    }

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'STUDENT_RESULT_DELETED',
        details: `Deleted result for ${sr.studentName} in "${sr.programName}" (-${effectivePoints} pts)`,
        targetId: resultId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'UPDATE_CERTIFICATE_SETTINGS') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can update certificate settings.' };
    }
    state.certificateSettings = {
      title: sanitizeText(String(body.title || state.certificateSettings?.title || 'CERTIFICATE OF ACHIEVEMENT'), 120),
      subtitle: sanitizeText(
        String(body.subtitle || state.certificateSettings?.subtitle || 'OFFICIAL HONORS & SCHOLASTIC MERIT CONFERMENT'),
        160
      ),
      authorizedByName: sanitizeText(
        String(body.authorizedByName || state.certificateSettings?.authorizedByName || 'SUPER ADMIN'),
        100
      ),
      authorizedByDesignation: sanitizeText(
        String(
          body.authorizedByDesignation ||
            state.certificateSettings?.authorizedByDesignation ||
            'Director General · AL-NIBRAS Class Union'
        ),
        140
      ),
      unionName: sanitizeText(
        String(body.unionName || state.certificateSettings?.unionName || 'AL-NIBRAS CLASS UNION'),
        120
      ),
      footerNote: sanitizeText(String(body.footerNote || state.certificateSettings?.footerNote || ''), 400),
      showQrCode: body.showQrCode !== undefined ? Boolean(body.showQrCode) : true,
      updatedAt: now,
    };
    for (const cert of state.certificates || []) {
      cert.authorizedByName = state.certificateSettings.authorizedByName;
      cert.authorizedByDesignation = state.certificateSettings.authorizedByDesignation;
      cert.unionName = state.certificateSettings.unionName;
    }
    return { ok: true, state };
  }

  // 14. CALENDAR EVENTS
  if (action === 'SAVE_CALENDAR_EVENT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can schedule calendar events.' };
    }
    const title = sanitizeText(String(body.title || ''), 150);
    const description = sanitizeText(String(body.description || ''), 2000);
    const category = sanitizeText(String(body.category || 'Academic'), 80);
    const startDate = String(body.startDate || getIndiaDateISO());
    const endDate = String(body.endDate || startDate);
    const startTime = String(body.startTime || '09:00');
    const endTime = String(body.endTime || '11:00');
    const location = sanitizeText(String(body.location || 'Union Campus'), 150);
    const isAllDay = Boolean(body.isAllDay);
    const visibility = body.visibility === 'private' ? 'private' : 'public';
    const reminder = sanitizeText(String(body.reminder || ''), 60);
    const imageUrl = sanitizeMediaUrl(body.imageUrl, '');
    const attachmentUrl = sanitizeMediaUrl(body.attachmentUrl, '');
    const attachmentName = sanitizeText(String(body.attachmentName || ''), 150);

    if (!title) return { ok: false, statusCode: 400, error: 'Event title is required.' };
    if (!state.calendarEvents) state.calendarEvents = [];

    const id = body.id ? String(body.id) : makeUniqueId('cal');
    const existingIdx = state.calendarEvents.findIndex((e) => e.id === id);

    const eventRecord: CalendarEvent = {
      id,
      title,
      description,
      category,
      startDate,
      endDate,
      startTime: isAllDay ? undefined : startTime,
      endTime: isAllDay ? undefined : endTime,
      location,
      isAllDay,
      visibility,
      reminder: reminder || undefined,
      imageUrl: imageUrl || undefined,
      attachmentUrl: attachmentUrl || undefined,
      attachmentName: attachmentName || undefined,
      authorId: actor.uid,
      createdAt: existingIdx >= 0 ? state.calendarEvents[existingIdx].createdAt : now,
      updatedAt: now,
    };

    if (existingIdx >= 0) state.calendarEvents[existingIdx] = eventRecord;
    else state.calendarEvents.unshift(eventRecord);

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CALENDAR_EVENT_SAVED',
        details: `Scheduled calendar event "${title}" (${startDate})`,
        targetId: id,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_CALENDAR_EVENT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can remove calendar events.' };
    }
    const calendarEventId = String(body.calendarEventId || body.id || '');
    if (!state.calendarEvents) state.calendarEvents = [];
    const idx = state.calendarEvents.findIndex((e) => e.id === calendarEventId);
    if (idx === -1) return { ok: false, statusCode: 404, error: 'Calendar event not found.' };
    const deletedEvt = state.calendarEvents[idx];
    state.calendarEvents.splice(idx, 1);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CALENDAR_EVENT_DELETED',
        details: `Deleted calendar event "${deletedEvt.title}"`,
        targetId: calendarEventId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  // 15. CUSTOM TYPES
  if (action === 'ADD_CUSTOM_TYPE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Forbidden: Only SUPER ADMIN can add custom types.' };
    }
    const moduleName = sanitizeText(String(body.module || 'announcements'), 50);
    const name = sanitizeText(String(body.name || ''), 60);
    if (!name) return { ok: false, statusCode: 400, error: 'Custom type name is required.' };
    if (!state.customTypes) state.customTypes = [];
    if (!state.customTypes.some((ct) => ct.module === moduleName && ct.name.toLowerCase() === name.toLowerCase())) {
      state.customTypes.push({
        id: makeUniqueId('ct'),
        module: moduleName,
        name,
        createdBy: actor.uid,
        createdAt: now,
      });
    }
    return { ok: true, state };
  }

  if (action === 'DELETE_CUSTOM_TYPE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete custom types.' };
    }
    const customTypeId = String(body.customTypeId || body.id || '');
    if (!state.customTypes) state.customTypes = [];
    const idx = state.customTypes.findIndex((ct) => ct.id === customTypeId);
    if (idx === -1) return { ok: false, statusCode: 404, error: 'Custom type not found.' };
    const removed = state.customTypes[idx];
    state.customTypes.splice(idx, 1);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_DELETION',
        details: `Deleted custom category "${removed.name}" (${removed.module})`,
        targetId: customTypeId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  // 16. BRANDING & HOMEPAGE CONFIG
  if (action === 'SAVE_BRANDING') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can manage official branding.' };
    }
    const incoming = ((body.branding && typeof body.branding === 'object' ? body.branding : body) ||
      {}) as Partial<BrandingConfig>;
    const prev = state.branding || getInitialPortalState().branding!;
    const nextBranding: BrandingConfig = {
      ...prev,
      logoUrl: incoming.logoUrl ? sanitizeMediaUrl(incoming.logoUrl, prev.logoUrl) : prev.logoUrl,
      unionTitle: incoming.unionTitle ? sanitizeText(String(incoming.unionTitle), 120) : prev.unionTitle,
      tagline: incoming.tagline ? sanitizeText(String(incoming.tagline), 200) : prev.tagline,
      navbarHeightPx: Number(incoming.navbarHeightPx) || prev.navbarHeightPx || 44,
      sidebarHeightPx: Number(incoming.sidebarHeightPx) || prev.sidebarHeightPx || 40,
      certificateLogoHeightPx:
        Number(incoming.certificateLogoHeightPx) || prev.certificateLogoHeightPx || 72,
      receiptLogoHeightPx: Number(incoming.receiptLogoHeightPx) || prev.receiptLogoHeightPx || 56,
      showInNavbar: incoming.showInNavbar !== undefined ? Boolean(incoming.showInNavbar) : prev.showInNavbar,
      showInSidebars:
        incoming.showInSidebars !== undefined ? Boolean(incoming.showInSidebars) : prev.showInSidebars,
      showInLogin: incoming.showInLogin !== undefined ? Boolean(incoming.showInLogin) : prev.showInLogin,
      showInCertificates:
        incoming.showInCertificates !== undefined
          ? Boolean(incoming.showInCertificates)
          : prev.showInCertificates,
      showInReceipts:
        incoming.showInReceipts !== undefined ? Boolean(incoming.showInReceipts) : prev.showInReceipts,
      showInFooter: incoming.showInFooter !== undefined ? Boolean(incoming.showInFooter) : prev.showInFooter,
      updatedBy: actor.uid,
      updatedAt: now,
    };
    state.branding = nextBranding;
    if (state.homepageConfig && incoming.logoUrl) {
      state.homepageConfig.logoUrl = nextBranding.logoUrl;
    }
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_EDIT',
        details: 'Updated Official AL-NIBRAS Branding & Logo settings',
        targetId: 'branding',
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'SAVE_HOMEPAGE_CONFIG') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can manage homepage settings.' };
    }
    const prev = state.homepageConfig || getInitialPortalState().homepageConfig!;
    const incoming = ((body.config && typeof body.config === 'object' ? body.config : body) ||
      {}) as Partial<PublicHomepageConfig>;
    state.homepageConfig = {
      ...prev,
      logoUrl: incoming.logoUrl ? sanitizeMediaUrl(incoming.logoUrl, prev.logoUrl || '') : prev.logoUrl,
      unionName: incoming.unionName ? sanitizeText(String(incoming.unionName), 120) : prev.unionName,
      unionSubtitle: incoming.unionSubtitle ? sanitizeText(String(incoming.unionSubtitle), 160) : prev.unionSubtitle,
      heroBadgeText: incoming.heroBadgeText ? sanitizeText(String(incoming.heroBadgeText), 140) : prev.heroBadgeText,
      heroHeading: incoming.heroHeading ? sanitizeText(String(incoming.heroHeading), 240) : prev.heroHeading,
      heroSubheading: incoming.heroSubheading ? sanitizeText(String(incoming.heroSubheading), 800) : prev.heroSubheading,
      heroBannerImageUrl: incoming.heroBannerImageUrl
        ? sanitizeMediaUrl(incoming.heroBannerImageUrl, prev.heroBannerImageUrl || '')
        : prev.heroBannerImageUrl,
      heroBackgroundUrl: incoming.heroBackgroundUrl
        ? sanitizeMediaUrl(incoming.heroBackgroundUrl, prev.heroBackgroundUrl || '')
        : prev.heroBackgroundUrl,
      primaryCtaText: incoming.primaryCtaText ? sanitizeText(String(incoming.primaryCtaText), 80) : prev.primaryCtaText,
      secondaryCtaText: incoming.secondaryCtaText
        ? sanitizeText(String(incoming.secondaryCtaText), 80)
        : prev.secondaryCtaText,
      welcomeHeading: incoming.welcomeHeading
        ? sanitizeText(String(incoming.welcomeHeading), 200)
        : prev.welcomeHeading,
      welcomeDescription: incoming.welcomeDescription
        ? sanitizeText(String(incoming.welcomeDescription), 1500)
        : prev.welcomeDescription,
      aboutHeading: incoming.aboutHeading ? sanitizeText(String(incoming.aboutHeading), 200) : prev.aboutHeading,
      aboutMission: incoming.aboutMission ? sanitizeText(String(incoming.aboutMission), 2000) : prev.aboutMission,
      aboutVision: incoming.aboutVision ? sanitizeText(String(incoming.aboutVision), 2000) : prev.aboutVision,
      contactHeading: incoming.contactHeading
        ? sanitizeText(String(incoming.contactHeading), 160)
        : prev.contactHeading,
      contactEmail: incoming.contactEmail ? sanitizeText(String(incoming.contactEmail), 120) : prev.contactEmail,
      contactPhone: incoming.contactPhone ? sanitizeText(String(incoming.contactPhone), 60) : prev.contactPhone,
      contactAddress: incoming.contactAddress
        ? sanitizeText(String(incoming.contactAddress), 300)
        : prev.contactAddress,
      officeHours: incoming.officeHours ? sanitizeText(String(incoming.officeHours), 140) : prev.officeHours,
      socialLinks: incoming.socialLinks
        ? {
            facebook: sanitizeText(String(incoming.socialLinks.facebook || ''), 300),
            instagram: sanitizeText(String(incoming.socialLinks.instagram || ''), 300),
            youtube: sanitizeText(String(incoming.socialLinks.youtube || ''), 300),
            whatsapp: sanitizeText(String(incoming.socialLinks.whatsapp || ''), 300),
          }
        : prev.socialLinks,
      footerDescription: incoming.footerDescription
        ? sanitizeText(String(incoming.footerDescription), 600)
        : prev.footerDescription,
      footerCopyright: incoming.footerCopyright
        ? sanitizeText(String(incoming.footerCopyright), 200)
        : prev.footerCopyright,
      navItems: Array.isArray(incoming.navItems) ? incoming.navItems : prev.navItems,
      sections: Array.isArray(incoming.sections) ? incoming.sections : prev.sections,
      updatedBy: actor.uid,
      updatedAt: now,
    };
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_EDIT',
        details: 'Updated Public Homepage configuration and section layout',
        targetId: 'homepage_config',
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  // 17. VIDEO GALLERY MODULE REMOVED
  if (action === 'SAVE_VIDEO' || action === 'DELETE_VIDEO') {
    return { ok: false, statusCode: 410, error: 'Video Gallery module has been removed from this portal.' };
  }

  // 18. FINANCIAL MANAGEMENT
  if (action === 'SAVE_INCOME') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can record union income.' };
    }
    if (!state.income) state.income = [];
    if (!state.financialReceipts) state.financialReceipts = [];
    if (!state.financialAuditLogs) state.financialAuditLogs = [];

    const id = String(body.id || '');
    const title = sanitizeText(String(body.title || ''), 160);
    const category = sanitizeText(String(body.category || 'Union Membership Fee'), 80);
    const amount = Math.max(0, Number(body.amount) || 0);
    const date = String(body.date || getIndiaDateISO());
    const receivedFrom = sanitizeText(String(body.receivedFrom || ''), 140);
    const studentUid = body.studentUid ? String(body.studentUid) : undefined;
    const matchedStudent = studentUid ? state.users.find((u) => u.uid === studentUid) : undefined;
    const paymentMethod = (body.paymentMethod || 'UPI') as PaymentMethodType;
    const referenceNumber = sanitizeText(
      String(body.referenceNumber || `REF-${Date.now().toString().slice(-6)}`),
      80
    );
    const description = sanitizeText(String(body.description || ''), 1000);
    const attachmentUrl = body.attachmentUrl ? sanitizeMediaUrl(body.attachmentUrl, '') || undefined : undefined;
    const attachmentName = body.attachmentName ? sanitizeText(String(body.attachmentName), 150) : undefined;

    if (!title || amount <= 0 || !receivedFrom) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Income title, positive INR amount, and payer name are required.',
      };
    }

    const existingIdx = state.income.findIndex((inc) => inc.id === id);
    const receiptNumber =
      existingIdx >= 0 && state.income[existingIdx].receiptNumber
        ? state.income[existingIdx].receiptNumber!
        : `ALN-RCP-2026-${String(state.financialReceipts.length + 1).padStart(4, '0')}`;
    const prevInc = existingIdx >= 0 ? state.income[existingIdx] : undefined;
    const recordId = existingIdx >= 0 ? id : makeUniqueId('inc');

    const incomeRecord: IncomeRecord = {
      id: recordId,
      receiptNumber,
      title,
      category,
      amount,
      date,
      receivedFrom,
      studentUid: matchedStudent?.uid || studentUid || prevInc?.studentUid,
      studentId: matchedStudent?.studentId || prevInc?.studentId,
      studentName: matchedStudent?.fullName || prevInc?.studentName,
      paymentMethod,
      referenceNumber,
      description,
      attachmentUrl,
      attachmentName,
      sourceType: prevInc?.sourceType,
      sourceContributionId: prevInc?.sourceContributionId,
      sourceDueId: prevInc?.sourceDueId,
      sourceFineId: prevInc?.sourceFineId,
      verified: true,
      createdBy: prevInc?.createdBy || actor.uid,
      createdAt: prevInc ? prevInc.createdAt : now,
      updatedAt: now,
    };
    if (existingIdx >= 0) {
      state.income[existingIdx] = incomeRecord;
      if (incomeRecord.sourceContributionId && state.studentContributions) {
        const contribIdx = state.studentContributions.findIndex(
          (c) => c.id === incomeRecord.sourceContributionId
        );
        if (contribIdx >= 0) {
          state.studentContributions[contribIdx] = {
            ...state.studentContributions[contribIdx],
            amount,
            date,
            paymentMethod,
            referenceNumber,
            remarks: description || state.studentContributions[contribIdx].remarks,
            updatedAt: now,
          };
        }
      }
    } else {
      state.income.unshift(incomeRecord);
    }

    const rcpIdx = state.financialReceipts.findIndex(
      (r) =>
        r.sourceRecordId === recordId ||
        (prevInc?.sourceContributionId && r.sourceRecordId === prevInc.sourceContributionId)
    );
    const receiptObj: FinancialReceiptRecord = {
      id: rcpIdx >= 0 ? state.financialReceipts[rcpIdx].id : makeUniqueId('rcp'),
      receiptNumber,
      type: rcpIdx >= 0 ? state.financialReceipts[rcpIdx].type : 'income',
      sourceRecordId: rcpIdx >= 0 ? state.financialReceipts[rcpIdx].sourceRecordId : recordId,
      studentUid: matchedStudent?.uid || prevInc?.studentUid,
      studentId: matchedStudent?.studentId || prevInc?.studentId,
      studentName: matchedStudent?.fullName || prevInc?.studentName,
      payerOrPayeeName: receivedFrom,
      title,
      category,
      amount,
      date,
      paymentMethod,
      referenceNumber,
      remarks: description,
      authorizedBy: actor.fullName,
      createdAt: rcpIdx >= 0 ? state.financialReceipts[rcpIdx].createdAt : now,
    };
    if (rcpIdx >= 0) state.financialReceipts[rcpIdx] = receiptObj;
    else state.financialReceipts.unshift(receiptObj);

    state.financialAuditLogs.unshift({
      id: makeUniqueId('fa'),
      action: existingIdx >= 0 ? 'INCOME_UPDATED' : 'INCOME_RECORDED',
      details: `${existingIdx >= 0 ? 'Updated' : 'Recorded'} ${formatINR(amount)} income "${title}" from ${receivedFrom} (${receiptNumber})`,
      amount,
      actorId: actor.uid,
      actorName: actor.fullName,
      targetId: recordId,
      createdAt: now,
    });
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: existingIdx >= 0 ? 'CONTENT_EDIT' : 'CONTENT_PUBLICATION',
        details: `${existingIdx >= 0 ? 'Updated' : 'Recorded'} union income ${formatINR(amount)}: "${title}" (${receiptNumber})`,
        targetId: recordId,
        createdAt: now,
      })
    );
    return { ok: true, state, receipt: receiptObj };
  }

  if (action === 'DELETE_INCOME') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete income records.' };
    }
    const id = String(body.incomeId || body.id || '');
    if (!state.income) state.income = [];
    const target = state.income.find((inc) => inc.id === id);
    if (!target) return { ok: false, statusCode: 404, error: 'Income record not found.' };
    state.income = state.income.filter((inc) => inc.id !== id);
    if (target.sourceContributionId && state.studentContributions) {
      state.studentContributions = state.studentContributions.filter(
        (c) => c.id !== target.sourceContributionId
      );
    }
    state.financialReceipts = (state.financialReceipts || []).filter(
      (r) => r.sourceRecordId !== id && (!target.sourceContributionId || r.sourceRecordId !== target.sourceContributionId)
    );
    state.financialAuditLogs = state.financialAuditLogs || [];
    state.financialAuditLogs.unshift({
      id: makeUniqueId('fa'),
      action: 'INCOME_DELETED',
      details: `Deleted income record "${target.title}" (${formatINR(target.amount)})`,
      amount: target.amount,
      actorId: actor.uid,
      actorName: actor.fullName,
      targetId: id,
      createdAt: now,
    });
    return { ok: true, state };
  }

  if (action === 'SAVE_EXPENSE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can record union expenses.' };
    }
    if (!state.expenses) state.expenses = [];
    if (!state.financialAuditLogs) state.financialAuditLogs = [];

    const id = String(body.id || '');
    const title = sanitizeText(String(body.title || ''), 160);
    const category = sanitizeText(String(body.category || 'Program Expense'), 80);
    const amount = Math.max(0, Number(body.amount) || 0);
    const date = String(body.date || getIndiaDateISO());
    const paidTo = sanitizeText(String(body.paidTo || ''), 140);
    const paymentMethod = (body.paymentMethod || 'UPI') as PaymentMethodType;
    const referenceNumber = sanitizeText(
      String(body.referenceNumber || `EXP-${Date.now().toString().slice(-6)}`),
      80
    );
    const approvedBy = sanitizeText(String(body.approvedBy || actor.fullName), 120);
    const description = sanitizeText(String(body.description || ''), 1000);
    const billUrl = body.billUrl ? sanitizeMediaUrl(body.billUrl, '') || undefined : undefined;
    const billName = body.billName ? sanitizeText(String(body.billName), 150) : undefined;

    if (!title || amount <= 0 || !paidTo) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Expense title, positive INR amount, and vendor/recipient name are required.',
      };
    }

    const existingIdx = state.expenses.findIndex((e) => e.id === id);
    const voucherNumber =
      existingIdx >= 0
        ? state.expenses[existingIdx].voucherNumber
        : `ALN-EXP-2026-${String(state.expenses.length + 1).padStart(4, '0')}`;
    const recordId = existingIdx >= 0 ? id : makeUniqueId('exp');

    const expenseRecord: ExpenseRecord = {
      id: recordId,
      voucherNumber,
      title,
      category,
      amount,
      date,
      paidTo,
      paymentMethod,
      referenceNumber,
      approvedBy,
      description,
      billUrl,
      billName,
      verified: true,
      createdBy: actor.uid,
      createdAt: existingIdx >= 0 ? state.expenses[existingIdx].createdAt : now,
      updatedAt: now,
    };
    if (existingIdx >= 0) state.expenses[existingIdx] = expenseRecord;
    else state.expenses.unshift(expenseRecord);

    state.financialAuditLogs.unshift({
      id: makeUniqueId('fa'),
      action: existingIdx >= 0 ? 'EXPENSE_UPDATED' : 'EXPENSE_RECORDED',
      details: `${existingIdx >= 0 ? 'Updated' : 'Recorded'} ${formatINR(amount)} expense "${title}" paid to ${paidTo} (${voucherNumber})`,
      amount,
      actorId: actor.uid,
      actorName: actor.fullName,
      targetId: recordId,
      createdAt: now,
    });
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_PUBLICATION',
        details: `Recorded union expense ${formatINR(amount)}: "${title}" (${voucherNumber})`,
        targetId: recordId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_EXPENSE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete expense records.' };
    }
    const id = String(body.expenseId || body.id || '');
    if (!state.expenses) state.expenses = [];
    const target = state.expenses.find((e) => e.id === id);
    if (!target) return { ok: false, statusCode: 404, error: 'Expense record not found.' };
    state.expenses = state.expenses.filter((e) => e.id !== id);
    state.financialAuditLogs = state.financialAuditLogs || [];
    state.financialAuditLogs.unshift({
      id: makeUniqueId('fa'),
      action: 'EXPENSE_DELETED',
      details: `Deleted expense record "${target.title}" (${formatINR(target.amount)})`,
      amount: target.amount,
      actorId: actor.uid,
      actorName: actor.fullName,
      targetId: id,
      createdAt: now,
    });
    return { ok: true, state };
  }

  if (action === 'SAVE_STUDENT_CONTRIBUTION') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can record student contributions.' };
    }
    if (!state.studentContributions) state.studentContributions = [];
    if (!state.income) state.income = [];
    if (!state.financialReceipts) state.financialReceipts = [];
    if (!state.financialAuditLogs) state.financialAuditLogs = [];
    if (!state.notifications) state.notifications = [];
    if (!state.activityLogs) state.activityLogs = [];

    const id = String(body.id || '');
    const purpose = sanitizeText(String(body.purpose || ''), 160);
    const category = sanitizeText(String(body.category || 'Union Membership Fee'), 80);
    const amount = Math.max(0, Number(body.amount) || 0);
    const date = String(body.date || getIndiaDateISO());
    const paymentMethod = (body.paymentMethod || 'UPI') as PaymentMethodType;
    const referenceNumberInput = body.referenceNumber ? sanitizeText(String(body.referenceNumber), 80) : '';
    const remarks = sanitizeText(String(body.remarks || ''), 500);
    if (!purpose || amount <= 0) {
      return { ok: false, statusCode: 400, error: 'Contribution purpose and positive INR amount are required.' };
    }

    const existingIdx = id ? state.studentContributions.findIndex((c) => c.id === id) : -1;
    if (existingIdx >= 0) {
      const prev = state.studentContributions[existingIdx];
      const nextStudentUid = body.studentUid ? String(body.studentUid) : prev.studentUid;
      const student = state.users.find((u) => u.uid === nextStudentUid);
      if (!student) return { ok: false, statusCode: 400, error: 'Selected student not found.' };

      const referenceNumber =
        referenceNumberInput || prev.referenceNumber || `CNT-${Date.now().toString().slice(-6)}`;
      state.studentContributions[existingIdx] = {
        ...prev,
        studentUid: student.uid,
        studentId: student.studentId,
        studentName: student.fullName,
        studentClass: student.classInfo || student.department || prev.studentClass || '11th Batch of DHBC',
        purpose,
        category,
        amount,
        date,
        paymentMethod,
        referenceNumber,
        remarks,
        updatedAt: now,
      };

      const incIdx = state.income.findIndex(
        (inc) => inc.id === prev.linkedIncomeId || inc.sourceContributionId === id
      );
      if (incIdx >= 0) {
        state.income[incIdx] = {
          ...state.income[incIdx],
          title: `${purpose} — ${student.fullName}`,
          category: 'Student Contribution',
          amount,
          date,
          receivedFrom: `${student.fullName} (${student.studentId})`,
          studentUid: student.uid,
          studentId: student.studentId,
          studentName: student.fullName,
          paymentMethod,
          referenceNumber,
          description: remarks || purpose,
          updatedAt: now,
        };
      }

      const rcpIdx = state.financialReceipts.findIndex(
        (r) => r.sourceRecordId === id || r.receiptNumber === prev.receiptNumber
      );
      let updatedReceipt = rcpIdx >= 0 ? state.financialReceipts[rcpIdx] : undefined;
      if (rcpIdx >= 0) {
        updatedReceipt = {
          ...state.financialReceipts[rcpIdx],
          studentUid: student.uid,
          studentId: student.studentId,
          studentName: student.fullName,
          payerOrPayeeName: student.fullName,
          title: purpose,
          category,
          amount,
          date,
          paymentMethod,
          referenceNumber,
          remarks,
          authorizedBy: actor.fullName,
        };
        state.financialReceipts[rcpIdx] = updatedReceipt;
      }

      state.financialAuditLogs.unshift({
        id: makeUniqueId('fa'),
        action: 'CONTRIBUTION_UPDATED',
        details: `Updated ${formatINR(amount)} contribution from ${student.fullName} for "${purpose}" (${prev.receiptNumber})`,
        amount,
        actorId: actor.uid,
        actorName: actor.fullName,
        targetId: id,
        createdAt: now,
      });
      state.activityLogs.unshift(
        createSanitizedActivityLog({
          id: makeUniqueId('log'),
          actorId: actor.uid,
          actorName: actor.fullName,
          actionType: 'CONTENT_EDIT',
          details: `Updated student contribution ${formatINR(amount)} from ${student.fullName}: "${purpose}"`,
          targetId: id,
          createdAt: now,
        })
      );
      return { ok: true, state, receipt: updatedReceipt };
    }

    const rawUids =
      Array.isArray(body.targetStudentUids) && body.targetStudentUids.length > 0
        ? (body.targetStudentUids as unknown[]).map((u) => String(u || ''))
        : body.studentUid
        ? [String(body.studentUid)]
        : [];
    const uniqueTargetUids = Array.from(new Set(rawUids.filter(Boolean)));
    const targetStudents = uniqueTargetUids
      .map((uid) => state.users.find((u) => u.uid === uid))
      .filter((u): u is UserProfile => Boolean(u));
    if (targetStudents.length === 0) {
      return { ok: false, statusCode: 400, error: 'Please select at least one valid student.' };
    }

    const createdReceipts: FinancialReceiptRecord[] = [];
    for (let idx = 0; idx < targetStudents.length; idx++) {
      const student = targetStudents[idx];
      const contribId = makeUniqueId('contrib');
      const incomeId = makeUniqueId('inc');
      const receiptNumber = `ALN-RCP-2026-${String(state.financialReceipts.length + 1).padStart(4, '0')}`;
      const referenceNumber = referenceNumberInput || `CNT-${String(Date.now() + idx).slice(-6)}`;

      const contrib: StudentContributionRecord = {
        id: contribId,
        receiptNumber,
        studentUid: student.uid,
        studentId: student.studentId,
        studentName: student.fullName,
        studentClass: student.classInfo || student.department || '11th Batch of DHBC',
        purpose,
        category,
        amount,
        date,
        paymentMethod,
        paymentStatus: 'paid',
        referenceNumber,
        remarks,
        linkedIncomeId: incomeId,
        createdBy: actor.uid,
        createdAt: now,
        updatedAt: now,
      };

      const linkedIncome: IncomeRecord = {
        id: incomeId,
        receiptNumber,
        title: `${purpose} — ${student.fullName}`,
        category: 'Student Contribution',
        amount,
        date,
        receivedFrom: `${student.fullName} (${student.studentId})`,
        studentUid: student.uid,
        studentId: student.studentId,
        studentName: student.fullName,
        paymentMethod,
        referenceNumber,
        description: remarks || purpose,
        sourceType: 'STUDENT_CONTRIBUTION',
        sourceContributionId: contribId,
        verified: true,
        createdBy: actor.uid,
        createdAt: now,
        updatedAt: now,
      };

      const receipt: FinancialReceiptRecord = {
        id: makeUniqueId('rcp'),
        receiptNumber,
        type: 'contribution',
        sourceRecordId: contribId,
        studentUid: student.uid,
        studentId: student.studentId,
        studentName: student.fullName,
        payerOrPayeeName: student.fullName,
        title: purpose,
        category,
        amount,
        date,
        paymentMethod,
        referenceNumber,
        remarks,
        authorizedBy: actor.fullName,
        createdAt: now,
      };

      state.studentContributions.unshift(contrib);
      state.income.unshift(linkedIncome);
      state.financialReceipts.unshift(receipt);
      createdReceipts.push(receipt);

      state.notifications.unshift({
        id: makeUniqueId('notif'),
        recipientId: student.uid,
        title: `Contribution Receipt Issued: ${receiptNumber}`,
        message: `Received ${formatINR(amount)} for "${purpose}". Official receipt is available in your Financial Statement.`,
        type: 'announcement',
        read: false,
        readByUids: [],
        relatedId: contribId,
        createdAt: now,
        updatedAt: now,
      });
    }

    const batchDetails =
      targetStudents.length === 1
        ? `Recorded ${formatINR(amount)} contribution from ${targetStudents[0].fullName} for "${purpose}" (${createdReceipts[0].receiptNumber})`
        : `Recorded ${formatINR(amount)} contribution from ${targetStudents.length} students for "${purpose}"`;

    state.financialAuditLogs.unshift({
      id: makeUniqueId('fa'),
      action: 'CONTRIBUTION_RECORDED',
      details: batchDetails,
      amount: amount * targetStudents.length,
      actorId: actor.uid,
      actorName: actor.fullName,
      targetId: createdReceipts[0]?.sourceRecordId || 'student_contributions',
      createdAt: now,
    });
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_PUBLICATION',
        details: batchDetails,
        targetId: createdReceipts[0]?.sourceRecordId || 'student_contributions',
        createdAt: now,
      })
    );
    return { ok: true, state, receipt: createdReceipts[0] };
  }

  if (action === 'DELETE_STUDENT_CONTRIBUTION') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete student contributions.' };
    }
    const id = String(body.contributionId || body.id || '');
    if (!state.studentContributions) state.studentContributions = [];
    const target = state.studentContributions.find((c) => c.id === id);
    if (!target) return { ok: false, statusCode: 404, error: 'Contribution record not found.' };
    state.studentContributions = state.studentContributions.filter((c) => c.id !== id);
    state.income = (state.income || []).filter(
      (inc) => inc.id !== target.linkedIncomeId && inc.sourceContributionId !== id
    );
    state.financialReceipts = (state.financialReceipts || []).filter((r) => r.sourceRecordId !== id);
    state.financialAuditLogs = state.financialAuditLogs || [];
    state.financialAuditLogs.unshift({
      id: makeUniqueId('fa'),
      action: 'CONTRIBUTION_DELETED',
      details: `Deleted ${formatINR(target.amount)} contribution from ${target.studentName} ("${target.purpose}")`,
      amount: target.amount,
      actorId: actor.uid,
      actorName: actor.fullName,
      targetId: id,
      createdAt: now,
    });
    return { ok: true, state };
  }

  if (action === 'SAVE_STUDENT_DUE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can assign student dues.' };
    }
    if (!state.studentDues) state.studentDues = [];
    if (!state.financialAuditLogs) state.financialAuditLogs = [];
    if (!state.notifications) state.notifications = [];
    if (!state.activityLogs) state.activityLogs = [];

    const id = String(body.id || '');
    const dueTitle = sanitizeText(String(body.dueTitle || ''), 160);
    const dueCategory = sanitizeText(String(body.dueCategory || 'Monthly Union Fee'), 80);
    const totalAmount = Math.max(0, Number(body.totalAmount) || 0);
    const dueDate = String(body.dueDate || getIndiaDateISO());
    const remarks = sanitizeText(String(body.remarks || ''), 500);
    if (!dueTitle || totalAmount <= 0) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Due title and positive INR amount are required.',
      };
    }

    const existingDueIdx = id ? state.studentDues.findIndex((d) => d.id === id) : -1;
    if (existingDueIdx >= 0) {
      const existingDue = state.studentDues[existingDueIdx];
      const currentPaid = Number(existingDue.paidAmount ?? existingDue.amountPaid) || 0;
      if (totalAmount < currentPaid) {
        return {
          ok: false,
          statusCode: 400,
          error: `Updated total amount cannot be less than already paid amount (${formatINR(currentPaid)}).`,
        };
      }
      const remainingAmount = Math.max(0, Math.round((totalAmount - currentPaid) * 100) / 100);
      const nextStatus: StudentDueRecord['status'] =
        existingDue.status === 'cancelled' || existingDue.status === 'Cancelled'
          ? existingDue.status
          : remainingAmount === 0
          ? 'paid'
          : currentPaid > 0
          ? 'partial'
          : 'pending';

      state.studentDues[existingDueIdx] = {
        ...existingDue,
        dueTitle,
        dueCategory,
        totalAmount,
        remainingAmount,
        dueDate,
        remarks,
        status: nextStatus,
        updatedAt: now,
      };
      state.financialAuditLogs.unshift({
        id: makeUniqueId('fa'),
        action: 'DUE_UPDATED',
        details: `Updated due "${dueTitle}" for ${existingDue.studentName} to ${formatINR(totalAmount)} (Remaining: ${formatINR(remainingAmount)})`,
        amount: totalAmount,
        actorId: actor.uid,
        actorName: actor.fullName,
        targetId: id,
        createdAt: now,
      });
      state.activityLogs.unshift(
        createSanitizedActivityLog({
          id: makeUniqueId('log'),
          actorId: actor.uid,
          actorName: actor.fullName,
          actionType: 'CONTENT_EDIT',
          details: `Updated student due "${dueTitle}" (${formatINR(totalAmount)}) for ${existingDue.studentName}`,
          targetId: id,
          createdAt: now,
        })
      );
      return { ok: true, state };
    }

    const rawDueUids = Array.isArray(body.targetStudentUids)
      ? (body.targetStudentUids as unknown[]).map((u) => String(u || ''))
      : body.studentUid
      ? [String(body.studentUid)]
      : [];
    const targetStudentUids = Array.from(new Set(rawDueUids.filter(Boolean)));
    const targetStudents = targetStudentUids
      .map((uid) => state.users.find((u) => u.uid === uid))
      .filter((u): u is UserProfile => Boolean(u));
    if (targetStudents.length === 0) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Please select at least one student for this due.',
      };
    }

    for (const student of targetStudents) {
      const dueId = makeUniqueId('due');
      const newDue: StudentDueRecord = {
        id: dueId,
        studentUid: student.uid,
        studentId: student.studentId,
        studentName: student.fullName,
        studentClass: student.classInfo || student.department || '11th Batch of DHBC',
        dueTitle,
        dueCategory,
        totalAmount,
        paidAmount: 0,
        remainingAmount: totalAmount,
        dueDate,
        status: 'pending',
        remarks,
        payments: [],
        createdBy: actor.uid,
        createdAt: now,
        updatedAt: now,
      };
      state.studentDues.unshift(newDue);
      state.notifications.unshift({
        id: makeUniqueId('notif'),
        recipientId: student.uid,
        title: `Union Due Assigned: ${dueTitle}`,
        message: `Amount: ${formatINR(totalAmount)} · Due by ${dueDate}. View details in your Financial Statement.`,
        type: 'fine',
        read: false,
        readByUids: [],
        relatedId: dueId,
        createdAt: now,
        updatedAt: now,
      });
    }
    state.financialAuditLogs.unshift({
      id: makeUniqueId('fa'),
      action: 'DUE_ASSIGNED',
      details: `Assigned due "${dueTitle}" (${formatINR(totalAmount)}) to ${targetStudents.length} student(s)`,
      amount: totalAmount,
      actorId: actor.uid,
      actorName: actor.fullName,
      targetId: 'student_dues',
      createdAt: now,
    });
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_PUBLICATION',
        details: `Assigned student due "${dueTitle}" (${formatINR(totalAmount)}) to ${targetStudents.length} student(s)`,
        targetId: 'student_dues',
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'RECORD_DUE_PAYMENT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can record due payments.' };
    }
    const dueId = String(body.dueId || '');
    if (!state.studentDues) state.studentDues = [];
    if (!state.income) state.income = [];
    if (!state.financialReceipts) state.financialReceipts = [];
    if (!state.financialAuditLogs) state.financialAuditLogs = [];

    const due = state.studentDues.find((d) => d.id === dueId);
    if (!due) return { ok: false, statusCode: 404, error: 'Student due record not found.' };

    const currentRemaining =
      due.remainingAmount ?? due.remainingDue ?? Math.max(0, due.totalAmount - (due.paidAmount ?? due.amountPaid ?? 0));
    const currentPaid = due.paidAmount ?? due.amountPaid ?? 0;
    const rawPayAmount = Number(body.amount) || 0;
    if (!Number.isFinite(rawPayAmount) || rawPayAmount <= 0 || rawPayAmount > currentRemaining + 0.001) {
      return {
        ok: false,
        statusCode: 400,
        error: `Payment amount must be between ₹1 and ${formatINR(currentRemaining)}.`,
      };
    }
    const payAmount = Math.min(currentRemaining, Math.round(rawPayAmount * 100) / 100);

    const date = String(body.date || getIndiaDateISO());
    const paymentMethod = (body.paymentMethod || 'UPI') as PaymentMethodType;
    const referenceNumber = sanitizeText(
      String(body.referenceNumber || `DUE-${Date.now().toString().slice(-6)}`),
      80
    );
    const remarks = sanitizeText(String(body.remarks || ''), 400);
    const receiptNumber = `ALN-RCP-2026-${String(state.financialReceipts.length + 1).padStart(4, '0')}`;
    const dueTitleText = due.dueTitle || due.feeTitle || due.title || 'Union Due';
    const dueCatText = due.dueCategory || due.category || 'Monthly Union Fee';

    due.paidAmount = Math.min(due.totalAmount, Math.round((currentPaid + payAmount) * 100) / 100);
    due.remainingAmount = Math.max(0, Math.round((due.totalAmount - due.paidAmount) * 100) / 100);
    due.status = due.remainingAmount === 0 ? 'paid' : 'partial';
    due.updatedAt = now;
    if (!Array.isArray(due.payments)) due.payments = [];
    due.payments.unshift({
      id: makeUniqueId('dp'),
      amount: payAmount,
      date,
      paymentMethod,
      receiptNumber,
      referenceNumber,
      remarks,
      recordedBy: actor.uid,
      createdAt: now,
    });

    state.income.unshift({
      id: makeUniqueId('inc'),
      receiptNumber,
      title: `Due Payment: ${dueTitleText} — ${due.studentName}`,
      category: 'Student Due Payment',
      amount: payAmount,
      date,
      receivedFrom: `${due.studentName} (${due.studentId})`,
      studentUid: due.studentUid,
      studentId: due.studentId,
      studentName: due.studentName,
      paymentMethod,
      referenceNumber,
      description: remarks || `Settlement towards ${dueTitleText}`,
      sourceType: 'DUE_PAYMENT',
      sourceDueId: due.id,
      verified: true,
      createdBy: actor.uid,
      createdAt: now,
      updatedAt: now,
    });

    const receipt: FinancialReceiptRecord = {
      id: makeUniqueId('rcp'),
      receiptNumber,
      type: 'due_payment',
      sourceType: 'DUE_PAYMENT',
      sourceRecordId: due.id,
      studentUid: due.studentUid,
      studentId: due.studentId,
      studentName: due.studentName,
      payerOrPayeeName: due.studentName,
      title: `${due.remainingAmount === 0 ? 'Full' : 'Partial'} Due Payment: ${dueTitleText}`,
      category: dueCatText,
      amount: payAmount,
      date,
      paymentMethod,
      referenceNumber,
      remarks: `Paid: ${formatINR(due.paidAmount)} / ${formatINR(due.totalAmount)} · Remaining: ${formatINR(due.remainingAmount)}`,
      authorizedBy: actor.fullName,
      createdAt: now,
    };
    state.financialReceipts.unshift(receipt);

    if (!state.notifications) state.notifications = [];
    state.notifications.unshift({
      id: makeUniqueId('notif'),
      recipientId: due.studentUid,
      title:
        due.remainingAmount === 0
          ? `Union Due Settled: ${dueTitleText}`
          : `Partial Due Payment Recorded: ${dueTitleText}`,
      message: `Paid ${formatINR(payAmount)}. Total paid: ${formatINR(due.paidAmount)} of ${formatINR(due.totalAmount)}. Remaining balance: ${formatINR(due.remainingAmount)}.`,
      type: 'fine',
      read: false,
      readByUids: [],
      relatedId: due.id,
      createdAt: now,
      updatedAt: now,
    });

    state.financialAuditLogs.unshift({
      id: makeUniqueId('fa'),
      action: 'DUE_PAYMENT_RECORDED',
      details: `Recorded ${formatINR(payAmount)} payment from ${due.studentName} towards "${dueTitleText}" (${receiptNumber})`,
      amount: payAmount,
      actorId: actor.uid,
      actorName: actor.fullName,
      targetId: due.id,
      createdAt: now,
    });
    return { ok: true, state, receipt };
  }

  if (action === 'DELETE_STUDENT_DUE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete student dues.' };
    }
    const id = String(body.dueId || body.id || '');
    if (!state.studentDues) state.studentDues = [];
    const target = state.studentDues.find((d) => d.id === id);
    if (!target) {
      return { ok: false, statusCode: 404, error: 'Student due record not found.' };
    }
    state.studentDues = state.studentDues.filter((d) => d.id !== id);
    state.income = (state.income || []).filter((inc) => inc.sourceDueId !== id);
    state.financialReceipts = (state.financialReceipts || []).filter((r) => r.sourceRecordId !== id);
    state.financialAuditLogs = state.financialAuditLogs || [];
    state.financialAuditLogs.unshift({
      id: makeUniqueId('fa'),
      action: 'DUE_DELETED',
      details: `Deleted student due "${target.dueTitle}" (${formatINR(target.totalAmount)}) for ${target.studentName}`,
      amount: target.totalAmount,
      actorId: actor.uid,
      actorName: actor.fullName,
      targetId: id,
      createdAt: now,
    });
    return { ok: true, state };
  }

  // 19. SLIDESHOW & COMMITTEE
  if (action === 'SAVE_SLIDESHOW_SLIDE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can manage homepage slideshow.' };
    }
    if (!state.slideshow) state.slideshow = [];
    const id = String(body.id || '');
    const title = sanitizeText(String(body.title || 'Welcome to Al-Nibras'), 180);
    const subtitle = sanitizeText(
      String(body.subtitle || 'Connecting Students, Building Community, Creating Opportunities.'),
      300
    );
    const imageUrl = sanitizeMediaUrl(body.imageUrl, '/images/hero_campus_library.jpg');
    const ctaText = body.ctaText ? sanitizeText(String(body.ctaText), 60) : undefined;
    const rawLink = body.ctaHref ?? body.ctaLink;
    const ctaHref = rawLink ? sanitizeText(String(rawLink), 120) : undefined;
    const visible =
      body.visible !== undefined ? Boolean(body.visible) : body.enabled !== undefined ? Boolean(body.enabled) : true;

    const existingIdx = state.slideshow.findIndex((s) => s.id === id);
    const targetId = existingIdx >= 0 ? state.slideshow[existingIdx].id : makeUniqueId('slide');
    if (existingIdx >= 0) {
      const prev = state.slideshow[existingIdx];
      state.slideshow[existingIdx] = {
        ...prev,
        title,
        subtitle,
        imageUrl,
        ctaText,
        ctaHref,
        ctaLink: ctaHref,
        visible,
        enabled: visible,
        order: body.order !== undefined ? Number(body.order) : prev.order,
        updatedAt: now,
      };
    } else {
      const newSlide: SlideshowSlide = {
        id: targetId,
        title,
        subtitle,
        imageUrl,
        ctaText,
        ctaHref,
        ctaLink: ctaHref,
        order: state.slideshow.length + 1,
        visible,
        enabled: visible,
        createdAt: now,
        updatedAt: now,
      };
      state.slideshow.push(newSlide);
    }
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_EDIT',
        details: `${existingIdx >= 0 ? 'Updated' : 'Added'} homepage slideshow slide "${title}"`,
        targetId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_SLIDESHOW_SLIDE') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete slideshow slides.' };
    }
    const slideId = String(body.slideId || body.id || '');
    state.slideshow = (state.slideshow || [])
      .filter((s) => s.id !== slideId)
      .map((s, idx) => ({ ...s, order: idx + 1 }));
    return { ok: true, state };
  }

  if (action === 'REORDER_SLIDESHOW_SLIDES') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can reorder slideshow slides.' };
    }
    const orderedIds = Array.isArray(body.orderedIds) ? (body.orderedIds as string[]) : [];
    if (state.slideshow && orderedIds.length > 0) {
      const map = new Map(state.slideshow.map((s) => [s.id, s]));
      const nextSlides: SlideshowSlide[] = [];
      orderedIds.forEach((sid, idx) => {
        const found = map.get(sid);
        if (found) {
          nextSlides.push({ ...found, order: idx + 1, updatedAt: now });
          map.delete(sid);
        }
      });
      map.forEach((rem) => nextSlides.push({ ...rem, order: nextSlides.length + 1 }));
      state.slideshow = nextSlides;
    }
    return { ok: true, state };
  }

  if (action === 'SAVE_COMMITTEE_MEMBER') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can manage committee members.' };
    }
    if (!state.committeeMembers) state.committeeMembers = [];
    const id = String(body.id || '');
    const committeeType = body.committeeType === 'sub' ? 'sub' : 'core';
    const fullName = sanitizeText(String(body.fullName || ''), 120);
    const wingName = body.wingName ? sanitizeText(String(body.wingName), 120) : undefined;
    const subRole = body.subRole ? sanitizeText(String(body.subRole), 80) : undefined;
    const rawPosition = sanitizeText(String(body.position || body.designation || ''), 120);
    const position =
      rawPosition ||
      (committeeType === 'sub'
        ? wingName
          ? `${subRole || 'Convener'} — ${wingName}`
          : subRole || 'Convener'
        : '');
    const roleCategory = (
      sanitizeText(
        String(body.roleCategory || (committeeType === 'sub' ? wingName || 'Sub Committee' : 'Executive')),
        80
      ) || 'Executive'
    ) as CommitteeMember['roleCategory'];
    const department =
      committeeType === 'sub' && wingName
        ? wingName
        : sanitizeText(String(body.department || '11th Batch of DHBC'), 120);
    const batchInfo = sanitizeText(
      String(body.batchInfo || body.batch || (committeeType === 'sub' ? 'Sub Committee' : '11th Batch of DHBC')),
      80
    );
    const contactEmail = body.contactEmail ? sanitizeText(String(body.contactEmail), 120) : undefined;
    const contactPhone = body.contactPhone ? sanitizeText(String(body.contactPhone), 40) : undefined;
    const avatarUrl = sanitizeMediaUrl(body.avatarUrl, '/images/avatar_admin_portrait.jpg');
    const bio = body.bio ? sanitizeText(String(body.bio), 600) : undefined;
    const showOnHomepage = body.showOnHomepage !== undefined ? Boolean(body.showOnHomepage) : true;
    const status = body.status === 'draft' ? 'draft' : 'published';

    if (!fullName || (committeeType === 'sub' ? !wingName || !(subRole || position) : !position)) {
      return {
        ok: false,
        statusCode: 400,
        error:
          committeeType === 'sub'
            ? 'Member name, wing name, and Chairman/Convener role are required for Sub Committee.'
            : 'Member full name and position are required for Core Committee.',
      };
    }

    const existingIdx = state.committeeMembers.findIndex((m) => m.id === id);
    const targetId = existingIdx >= 0 ? state.committeeMembers[existingIdx].id : makeUniqueId('com');
    if (existingIdx >= 0) {
      const prev = state.committeeMembers[existingIdx];
      state.committeeMembers[existingIdx] = {
        ...prev,
        committeeType,
        wingName: committeeType === 'sub' ? wingName : undefined,
        subRole: committeeType === 'sub' ? subRole || 'Convener' : undefined,
        fullName,
        position,
        designation: position,
        roleCategory,
        department,
        batchInfo,
        batch: batchInfo,
        contactEmail,
        contactPhone,
        avatarUrl,
        bio,
        showOnHomepage,
        status,
        order: body.order !== undefined ? Number(body.order) : prev.order,
        updatedAt: now,
      };
    } else {
      state.committeeMembers.push({
        id: targetId,
        committeeType,
        wingName: committeeType === 'sub' ? wingName : undefined,
        subRole: committeeType === 'sub' ? subRole || 'Convener' : undefined,
        fullName,
        position,
        designation: position,
        roleCategory,
        department,
        batchInfo,
        batch: batchInfo,
        contactEmail,
        contactPhone,
        avatarUrl,
        bio,
        order: state.committeeMembers.length + 1,
        showOnHomepage,
        status,
        createdAt: now,
        updatedAt: now,
      });
    }
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_EDIT',
        details: `${existingIdx >= 0 ? 'Updated' : 'Added'} ${committeeType === 'sub' ? 'Sub Committee' : 'Core Committee'} member ${fullName} (${position})`,
        targetId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_COMMITTEE_MEMBER') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can remove committee members.' };
    }
    const memberId = String(body.memberId || body.id || '');
    state.committeeMembers = (state.committeeMembers || []).filter((m) => m.id !== memberId);
    return { ok: true, state };
  }

  // 20. FEEDBACK
  if (action === 'SUBMIT_FEEDBACK') {
    if (!state.feedback) state.feedback = [];
    const category = sanitizeText(String(body.category || 'Academic'), 80);
    const subject = sanitizeText(String(body.subject || ''), 160);
    const message = sanitizeText(String(body.message || ''), 2500);
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
    if (subject.length < 3 || message.length < 5) {
      return { ok: false, statusCode: 400, error: 'Feedback subject and detailed message are required.' };
    }
    const fb: FeedbackRecord = {
      id: makeUniqueId('fb'),
      studentUid: actor.uid,
      studentId: actor.studentId,
      studentName: actor.fullName,
      category,
      subject,
      message,
      rating,
      status: 'submitted',
      createdAt: now,
      updatedAt: now,
    };
    state.feedback.unshift(fb);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'CONTENT_PUBLICATION',
        details: `Submitted member feedback "${subject}"`,
        targetId: fb.id,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'UPDATE_FEEDBACK_STATUS') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can update feedback status.' };
    }
    if (!state.feedback) state.feedback = [];
    const feedbackId = String(body.feedbackId || body.id || '');
    const target = state.feedback.find((f) => f.id === feedbackId);
    if (!target) return { ok: false, statusCode: 404, error: 'Feedback entry not found.' };
    if (body.status === 'submitted' || body.status === 'reviewed' || body.status === 'resolved') {
      target.status = body.status;
    }
    if (body.adminResponse !== undefined) {
      target.adminResponse = sanitizeText(String(body.adminResponse), 1500);
    }
    target.updatedAt = now;
    return { ok: true, state };
  }

  if (action === 'DELETE_FEEDBACK') {
    const feedbackId = String(body.feedbackId || body.id || '');
    if (!state.feedback) state.feedback = [];
    const target = state.feedback.find((f) => f.id === feedbackId);
    if (!target) return { ok: false, statusCode: 404, error: 'Feedback entry not found.' };
    if (actor.role !== 'admin' && target.studentUid !== actor.uid) {
      return { ok: false, statusCode: 403, error: 'Forbidden.' };
    }
    state.feedback = state.feedback.filter((f) => f.id !== feedbackId);
    return { ok: true, state };
  }

  // 20B. APPOINTMENT BOOKINGS
  if (action === 'BOOK_APPOINTMENT') {
    if (!state.appointments) state.appointments = [];
    const fullName = sanitizeText(String(body.fullName || actor.fullName || ''), 120);
    const email = sanitizeText(String(body.email || actor.contactEmail || ''), 120).toLowerCase();
    const phone = sanitizeText(String(body.phone || actor.contactPhone || ''), 40);
    const department = sanitizeText(String(body.department || 'Union Secretariat'), 100);
    const preferredDate = sanitizeText(String(body.preferredDate || ''), 30);
    const preferredTime = sanitizeText(String(body.preferredTime || ''), 40);
    const purpose = sanitizeText(String(body.purpose || ''), 200);
    const notes = sanitizeText(String(body.notes || ''), 1500);

    if (
      fullName.length < 2 ||
      !email.includes('@') ||
      phone.length < 6 ||
      !preferredDate ||
      !preferredTime ||
      purpose.length < 3
    ) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Please enter full name, valid email, phone number, preferred date/time, and purpose.',
      };
    }

    const appt: AppointmentBooking = {
      id: body.id ? String(body.id) : makeUniqueId('appt'),
      fullName,
      email,
      phone,
      department,
      preferredDate,
      preferredTime,
      purpose,
      notes: notes || undefined,
      status: 'pending',
      studentUid: actor.role === 'student' ? actor.uid : undefined,
      createdAt: now,
      updatedAt: now,
    };
    state.appointments.unshift(appt);
    return { ok: true, state };
  }

  if (action === 'UPDATE_APPOINTMENT_STATUS') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can update appointment status.' };
    }
    if (!state.appointments) state.appointments = [];
    const appointmentId = String(body.appointmentId || body.id || '');
    const target = state.appointments.find((a) => a.id === appointmentId);
    if (!target) {
      return { ok: false, statusCode: 404, error: 'Appointment booking not found.' };
    }
    if (
      body.status === 'pending' ||
      body.status === 'confirmed' ||
      body.status === 'completed' ||
      body.status === 'cancelled'
    ) {
      target.status = body.status;
    }
    if (body.adminNotes !== undefined) {
      target.adminNotes = sanitizeText(String(body.adminNotes), 1000);
    }
    target.updatedAt = now;
    return { ok: true, state };
  }

  if (action === 'DELETE_APPOINTMENT') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can delete appointment bookings.' };
    }
    if (!state.appointments) state.appointments = [];
    const appointmentId = String(body.appointmentId || body.id || '');
    state.appointments = state.appointments.filter((a) => a.id !== appointmentId);
    return { ok: true, state };
  }

  // 20B. ACADEMIC PORTAL MODULES (COURSES, STUDY MATERIALS, ASSIGNMENTS & SUBMISSIONS)
  if (action === 'SAVE_COURSE') {
    if (actor.role !== 'admin' && actor.role !== 'teacher') {
      return { ok: false, statusCode: 403, error: 'Only faculty or SUPER ADMIN can manage courses.' };
    }
    if (!state.courses) state.courses = [];
    const id = String(body.id || '');
    const code = sanitizeText(String(body.code || 'DHBC-101'), 32) || 'DHBC-101';
    const title = sanitizeText(String(body.title || ''), 160);
    const department = sanitizeText(String(body.department || '11th Batch of DHBC'), 120);
    const instructorName = sanitizeText(String(body.instructorName || actor.fullName), 120);
    const semester = sanitizeText(String(body.semester || 'Semester I'), 80);
    const credits = Math.min(12, Math.max(1, Number(body.credits) || 3));
    const schedule = sanitizeText(String(body.schedule || 'Mon & Wed · 09:00 AM'), 120);
    const description = sanitizeText(String(body.description || ''), 2000);
    const progressPercent = Math.min(100, Math.max(0, Number(body.progressPercent) || 0));
    const syllabusUrl = body.syllabusUrl ? sanitizeMediaUrl(body.syllabusUrl, '') : undefined;
    const status = body.status === 'draft' ? 'draft' : 'published';

    if (title.length < 3) {
      return { ok: false, statusCode: 400, error: 'Course title is required (minimum 3 characters).' };
    }

    const existingIdx = state.courses.findIndex((c) => c.id === id);
    const targetId = existingIdx >= 0 ? state.courses[existingIdx].id : makeUniqueId('course');
    const record: CourseRecord = {
      id: targetId,
      code,
      title,
      department,
      instructorName,
      semester,
      credits,
      schedule,
      description,
      syllabusUrl: syllabusUrl || undefined,
      progressPercent,
      status,
      authorId: existingIdx >= 0 ? state.courses[existingIdx].authorId : actor.uid,
      createdAt: existingIdx >= 0 ? state.courses[existingIdx].createdAt : now,
      updatedAt: now,
    };
    if (existingIdx >= 0) {
      state.courses[existingIdx] = record;
    } else {
      state.courses.unshift(record);
    }

    if (status === 'published' && existingIdx < 0) {
      if (!state.notifications) state.notifications = [];
      state.notifications.unshift({
        id: makeUniqueId('notif'),
        recipientId: 'ALL_STUDENTS',
        title: `New Course Published: ${code} · ${title}`,
        message: `${instructorName} published ${title} (${schedule}).`,
        type: 'course',
        read: false,
        readByUids: [],
        relatedId: targetId,
        createdAt: now,
        updatedAt: now,
      });
    }

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'COURSE_SAVED',
        details: `${existingIdx >= 0 ? 'Updated' : 'Published'} course ${code}: "${title}"`,
        targetId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_COURSE') {
    if (actor.role !== 'admin' && actor.role !== 'teacher') {
      return { ok: false, statusCode: 403, error: 'Forbidden.' };
    }
    const courseId = String(body.courseId || body.id || '');
    state.courses = (state.courses || []).filter((c) => c.id !== courseId);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'COURSE_DELETED',
        details: `Deleted course ${courseId}`,
        targetId: courseId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'SAVE_RESOURCE') {
    if (actor.role !== 'admin' && actor.role !== 'teacher') {
      return { ok: false, statusCode: 403, error: 'Only faculty or SUPER ADMIN can publish study materials.' };
    }
    if (!state.resources) state.resources = [];
    const id = String(body.id || '');
    const title = sanitizeText(String(body.title || ''), 180);
    const description = sanitizeText(String(body.description || ''), 2000);
    const subject = sanitizeText(String(body.subject || 'General Studies'), 120);
    const courseId = body.courseId ? sanitizeText(String(body.courseId), 80) : undefined;
    const fileUrl = sanitizeMediaUrl(body.fileUrl, '');
    const fileType = sanitizeText(String(body.fileType || 'PDF Study Guide'), 60);
    const status = body.status === 'draft' ? 'draft' : 'published';

    if (title.length < 3) {
      return { ok: false, statusCode: 400, error: 'Study material title is required.' };
    }

    const existingIdx = state.resources.findIndex((r) => r.id === id);
    const targetId = existingIdx >= 0 ? state.resources[existingIdx].id : makeUniqueId('res');
    const record: StudyResource = {
      id: targetId,
      title,
      description,
      subject,
      courseId,
      fileUrl: fileUrl || '#',
      fileType,
      status,
      authorId: existingIdx >= 0 ? state.resources[existingIdx].authorId : actor.uid,
      createdAt: existingIdx >= 0 ? state.resources[existingIdx].createdAt : now,
      updatedAt: now,
    };
    if (existingIdx >= 0) {
      state.resources[existingIdx] = record;
    } else {
      state.resources.unshift(record);
    }

    if (status === 'published') {
      if (!state.notifications) state.notifications = [];
      state.notifications.unshift({
        id: makeUniqueId('notif'),
        recipientId: 'ALL_STUDENTS',
        title:
          existingIdx >= 0
            ? `Study Material Updated: ${title}`
            : `New Study Material: ${title}`,
        message: `${subject} · ${fileType} is now available in Study Materials.`,
        type: 'resource',
        read: false,
        readByUids: [],
        relatedId: targetId,
        createdAt: now,
        updatedAt: now,
      });
    }

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'RESOURCE_SAVED',
        details: `${existingIdx >= 0 ? 'Updated' : 'Published'} study material "${title}"`,
        targetId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_RESOURCE') {
    if (actor.role !== 'admin' && actor.role !== 'teacher') {
      return { ok: false, statusCode: 403, error: 'Forbidden.' };
    }
    const resourceId = String(body.resourceId || body.id || '');
    state.resources = (state.resources || []).filter((r) => r.id !== resourceId);
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'RESOURCE_DELETED',
        details: `Deleted study material ${resourceId}`,
        targetId: resourceId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'SAVE_ASSIGNMENT') {
    if (actor.role !== 'admin' && actor.role !== 'teacher') {
      return { ok: false, statusCode: 403, error: 'Only faculty or SUPER ADMIN can manage assignments.' };
    }
    if (!state.assignments) state.assignments = [];
    const id = String(body.id || '');
    const title = sanitizeText(String(body.title || ''), 180);
    const subject = sanitizeText(String(body.subject || 'General Studies'), 120);
    const courseId = body.courseId ? sanitizeText(String(body.courseId), 80) : undefined;
    const instructorName = sanitizeText(String(body.instructorName || actor.fullName), 120);
    const description = sanitizeText(String(body.description || ''), 3000);
    const dueDate = sanitizeText(String(body.dueDate || getIndiaDateISO()), 32);
    const maxMarks = Math.min(500, Math.max(5, Number(body.maxMarks) || 100));
    const attachmentUrl = body.attachmentUrl ? sanitizeMediaUrl(body.attachmentUrl, '') : undefined;
    const attachmentName = body.attachmentName ? sanitizeText(String(body.attachmentName), 160) : undefined;
    const status = body.status === 'draft' ? 'draft' : 'published';

    if (title.length < 3 || description.length < 5) {
      return { ok: false, statusCode: 400, error: 'Assignment title and instructions are required.' };
    }

    const existingIdx = state.assignments.findIndex((a) => a.id === id);
    const targetId = existingIdx >= 0 ? state.assignments[existingIdx].id : makeUniqueId('assign');
    const record: AssignmentRecord = {
      id: targetId,
      title,
      courseId,
      subject,
      instructorName,
      description,
      dueDate,
      maxMarks,
      attachmentUrl: attachmentUrl || undefined,
      attachmentName,
      status,
      authorId: existingIdx >= 0 ? state.assignments[existingIdx].authorId : actor.uid,
      createdAt: existingIdx >= 0 ? state.assignments[existingIdx].createdAt : now,
      updatedAt: now,
    };
    if (existingIdx >= 0) {
      state.assignments[existingIdx] = record;
    } else {
      state.assignments.unshift(record);
    }

    if (status === 'published' && existingIdx < 0) {
      if (!state.notifications) state.notifications = [];
      state.notifications.unshift({
        id: makeUniqueId('notif'),
        recipientId: 'ALL_STUDENTS',
        title: `New Assignment: ${title}`,
        message: `${subject} · Due ${dueDate} (${maxMarks} marks).`,
        type: 'assignment',
        read: false,
        readByUids: [],
        relatedId: targetId,
        createdAt: now,
        updatedAt: now,
      });
    }

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'ASSIGNMENT_SAVED',
        details: `${existingIdx >= 0 ? 'Updated' : 'Published'} assignment "${title}" (Due: ${dueDate})`,
        targetId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'DELETE_ASSIGNMENT') {
    if (actor.role !== 'admin' && actor.role !== 'teacher') {
      return { ok: false, statusCode: 403, error: 'Forbidden.' };
    }
    const assignmentId = String(body.assignmentId || body.id || '');
    state.assignments = (state.assignments || []).filter((a) => a.id !== assignmentId);
    state.assignmentSubmissions = (state.assignmentSubmissions || []).filter(
      (s) => s.assignmentId !== assignmentId
    );
    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'ASSIGNMENT_DELETED',
        details: `Deleted assignment ${assignmentId}`,
        targetId: assignmentId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'SUBMIT_ASSIGNMENT') {
    if (!state.assignments) state.assignments = [];
    if (!state.assignmentSubmissions) state.assignmentSubmissions = [];
    const assignmentId = String(body.assignmentId || '');
    const assignment = state.assignments.find((a) => a.id === assignmentId);
    if (!assignment) {
      return { ok: false, statusCode: 404, error: 'Assignment not found.' };
    }
    const submissionText = sanitizeText(String(body.submissionText || ''), 4000);
    const attachmentUrl = body.attachmentUrl ? sanitizeMediaUrl(body.attachmentUrl, '') : undefined;
    const attachmentName = body.attachmentName ? sanitizeText(String(body.attachmentName), 160) : undefined;
    if (submissionText.length < 5 && !attachmentUrl) {
      return { ok: false, statusCode: 400, error: 'Please write your submission response or attach a document.' };
    }

    const existingIdx = state.assignmentSubmissions.findIndex(
      (s) => s.assignmentId === assignmentId && s.studentUid === actor.uid
    );
    const subId = existingIdx >= 0 ? state.assignmentSubmissions[existingIdx].id : makeUniqueId('asub');
    const subRecord: AssignmentSubmissionRecord = {
      id: subId,
      assignmentId,
      studentUid: actor.uid,
      studentName: actor.fullName,
      studentId: actor.studentId,
      submissionText,
      attachmentUrl: attachmentUrl || undefined,
      attachmentName,
      status: 'submitted',
      maxMarks: assignment.maxMarks,
      submittedAt: now,
    };
    if (existingIdx >= 0) {
      state.assignmentSubmissions[existingIdx] = subRecord;
    } else {
      state.assignmentSubmissions.unshift(subRecord);
    }

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'ASSIGNMENT_SUBMITTED',
        details: `Submitted assignment "${assignment.title}"`,
        targetId: subId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  if (action === 'GRADE_ASSIGNMENT') {
    if (actor.role !== 'admin' && actor.role !== 'teacher') {
      return { ok: false, statusCode: 403, error: 'Only faculty or SUPER ADMIN can grade submissions.' };
    }
    if (!state.assignmentSubmissions) state.assignmentSubmissions = [];
    const submissionId = String(body.submissionId || body.id || '');
    const target = state.assignmentSubmissions.find((s) => s.id === submissionId);
    if (!target) {
      return { ok: false, statusCode: 404, error: 'Submission not found.' };
    }
    const maxMarks = target.maxMarks || 100;
    const score = Math.min(maxMarks, Math.max(0, Number(body.score) || 0));
    const feedback = sanitizeText(String(body.feedback || ''), 1500);
    target.score = score;
    target.feedback = feedback;
    target.status = 'graded';
    target.gradedAt = now;
    target.gradedBy = actor.fullName;

    if (!state.notifications) state.notifications = [];
    state.notifications.unshift({
      id: makeUniqueId('notif'),
      recipientId: target.studentUid,
      title: `Assignment Graded (${score}/${maxMarks})`,
      message: feedback || `Your assignment submission was reviewed by ${actor.fullName}.`,
      type: 'assignment',
      read: false,
      readByUids: [],
      relatedId: target.assignmentId,
      createdAt: now,
      updatedAt: now,
    });

    state.activityLogs.unshift(
      createSanitizedActivityLog({
        id: makeUniqueId('log'),
        actorId: actor.uid,
        actorName: actor.fullName,
        actionType: 'ASSIGNMENT_GRADED',
        details: `Graded ${target.studentName}'s assignment (${score}/${maxMarks})`,
        targetId: submissionId,
        createdAt: now,
      })
    );
    return { ok: true, state };
  }

  // 21. RESET APPLICATION DATA (Preserves SUPER ADMIN)
  if (action === 'RESET_APPLICATION_DATA') {
    if (actor.role !== 'admin') {
      return { ok: false, statusCode: 403, error: 'Only SUPER ADMIN can reset application data.' };
    }
    const confirmationPhrase = String(body.confirmationPhrase || '');
    if (confirmationPhrase && confirmationPhrase !== 'CONFIRM_ALNIBRAS_RESET') {
      return {
        ok: false,
        statusCode: 403,
        error: 'Security Gate: RESET_APPLICATION_DATA requires confirmationPhrase="CONFIRM_ALNIBRAS_RESET".',
      };
    }
    const fresh = getInitialPortalState();
    return { ok: true, state: fresh };
  }

  return { ok: false, statusCode: 400, error: `Unknown action: ${action}` };
}
