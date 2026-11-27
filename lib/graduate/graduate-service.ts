import "server-only";
import bcrypt from "bcryptjs";
import type { Prisma } from "@/generated/prisma/client";
import {
  createSession,
  requireGraduate,
  type GraduateSession,
} from "@/lib/auth/session";
import { formatAgo } from "@/lib/format/relative-time";
import { prisma } from "@/lib/prisma";
import {
  eventDate,
  eventTime,
  shortDate,
  surveyStatusLabel,
} from "@/lib/surveys/survey-status";
import type {
  Announcement,
  AppNotification,
  GraduateActionResult,
  GraduateDashboardData,
  GraduateEvent,
  GraduateProfile,
  JobPosting,
  NotificationPrefs,
  SurveyAssignment,
} from "@/types/graduate";
import {
  employmentColumns,
  recordToView,
  type EmploymentInput,
} from "./employment-mapping";
import type {
  addressSchema,
  certificationsSchema,
  personalSchema,
  skillsSchema,
  socialSchema,
} from "./graduate-schemas";
import type { z } from "zod";

/**
 * Every read and write behind the graduate sidebar, against PostgreSQL through Prisma.
 *
 * The rule that keeps one graduate out of another's data: every function starts with requireGraduate(), which returns the
 * ids from the signed-in session, and every query filters by THOSE ids. Nothing here accepts a graduate id from the browser.
 * Where an id does come from the browser (a job, an event, a notification), it is only used together with the session's own
 * ids, or to look up shared data such as a job posting.
 */

const LOAD_FAILED =
  "We couldn't load this right now. Please try again in a moment.";
const SAVE_FAILED = "We couldn't save that. Please try again in a moment.";
const DEFAULT_PREFS: NotificationPrefs = {
  surveys: true,
  announcements: true,
  jobs: false,
  events: true,
};

export type Read<T> = { ok: true; data: T } | { ok: false; message: string };
type Me = GraduateSession;

/** requireGraduate() sits OUTSIDE the try, so its redirect to /login is never swallowed. */
async function load<T>(fn: (me: Me) => Promise<T>): Promise<Read<T>> {
  const me = await requireGraduate();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[graduate] load failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

async function change(
  fn: (me: Me) => Promise<GraduateActionResult>,
): Promise<GraduateActionResult> {
  const me = await requireGraduate();
  try {
    return await fn(me);
  } catch (error) {
    console.error("[graduate] save failed", error);
    return { ok: false, message: SAVE_FAILED };
  }
}

const audit = (me: Me, action: string, entity: string, entityId?: string) =>
  prisma.auditLog.create({
    data: { actorId: me.userId, action, entity, entityId },
  });
const note = (me: Me, message: string) =>
  prisma.notification.create({ data: { userId: me.userId, message } });
const excerpt = (text: string) =>
  text.length > 160 ? `${text.slice(0, 157)}…` : text;

/* ───────── building blocks (each takes the session's ids) ───────── */

async function profileFor(me: Me): Promise<GraduateProfile> {
  const g = await prisma.graduate.findUniqueOrThrow({
    where: { id: me.graduateId },
    include: {
      program: true,
      profile: true,
      user: { select: { email: true } },
      employmentRecords: {
        where: { isCurrent: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });
  const current = g.employmentRecords[0]
    ? recordToView(g.employmentRecords[0])
    : null;
  return {
    fullName: `${g.firstName} ${g.lastName}`,
    email: g.user?.email ?? me.email,
    contactNumber: g.profile?.contactNumber ?? undefined,
    program: g.program.name,
    major: g.major ?? undefined,
    graduationYear: g.graduationYear,
    address: g.profile?.address ?? undefined,
    city: g.profile?.city ?? undefined,
    province: g.profile?.province ?? undefined,
    photoUrl: g.profile?.photoDataUrl ?? undefined,
    socialLinks: g.profile?.socialLinks ?? [],
    skills: g.profile?.skills ?? [],
    certifications: g.profile?.certifications ?? [],
    employment: current
      ? {
          status: current.status,
          employer: current.employer,
          position: current.position,
          updatedAt: current.updatedAt,
          verification: current.verification,
        }
      : null,
  };
}

async function surveysFor(me: Me): Promise<SurveyAssignment[]> {
  const now = new Date();
  const rows = await prisma.surveyAssignment.findMany({
    where: { graduateId: me.graduateId },
    include: { survey: true },
    orderBy: { survey: { closesAt: "desc" } },
  });
  return rows.map((a) => {
    const status = surveyStatusLabel(a.status, a.survey.closesAt, now);
    const dueLabel =
      status === "Submitted"
        ? `Submitted ${a.submittedAt ? shortDate(a.submittedAt) : ""}`.trim()
        : status === "Closed"
          ? `Closed ${shortDate(a.survey.closesAt)}`
          : `Closes ${shortDate(a.survey.closesAt)}`;
    // The id in the link is the ASSIGNMENT id; the survey page checks that it belongs to the signed-in graduate.
    return {
      id: a.id,
      title: a.survey.title,
      dueLabel,
      status,
      progress: status === "In Progress" ? a.progressPercent : undefined,
    };
  });
}

async function announcementsFor(me: Me, take: number): Promise<Announcement[]> {
  // Only what has been approved, is published (not a draft or scheduled for later) and isn't archived.
  const rows = await prisma.announcement.findMany({
    where: {
      approvalStatus: "APPROVED",
      archivedAt: null,
      publishedAt: { lte: new Date() },
      OR: [
        { scope: "UNIVERSITY" },
        { scope: "DEPARTMENT", departmentId: me.departmentId },
      ],
    },
    orderBy: { publishedAt: "desc" },
    take,
  });
  return rows.map((a) => ({
    id: a.id,
    title: a.title,
    source: a.scope === "UNIVERSITY" ? "University" : "Department",
    dateLabel: a.publishedAt ? shortDate(a.publishedAt) : "Draft",
    excerpt: excerpt(a.body),
  }));
}

async function notificationsFor(
  me: Me,
  take: number,
): Promise<AppNotification[]> {
  const now = Date.now();
  const rows = await prisma.notification.findMany({
    where: { userId: me.userId },
    orderBy: { createdAt: "desc" },
    take,
  });
  return rows.map((n) => ({
    id: n.id,
    message: n.message,
    timeLabel: formatAgo(n.createdAt.toISOString(), now),
    unread: n.readAt === null,
  }));
}

/** University-wide jobs, plus this graduate's own department's, once the university coordinator approved them. */
const visibleJob = (me: Me) => ({
  approvalStatus: "APPROVED" as const,
  OR: [{ departmentId: null }, { departmentId: me.departmentId }],
});
/** University-wide events plus this graduate's own department's. */
const visibleEvent = (me: Me) => ({ OR: [{ departmentId: null }, { departmentId: me.departmentId }] });

async function jobsFor(me: Me, take: number): Promise<JobPosting[]> {
  const now = Date.now();
  const [jobs, saved] = await Promise.all([
    prisma.jobPosting.findMany({
      where: { active: true, ...visibleJob(me) },
      orderBy: { postedAt: "desc" },
      take,
    }),
    prisma.savedJob.findMany({
      where: { graduateId: me.graduateId },
      select: { jobId: true },
    }),
  ]);
  const savedIds = new Set(saved.map((s) => s.jobId));
  return jobs.map((j) => ({
    id: j.id,
    title: j.title,
    company: j.company,
    location: j.location,
    industry: j.industry,
    applyUrl: j.applyUrl,
    postedLabel: formatAgo(j.postedAt.toISOString(), now),
    saved: savedIds.has(j.id),
  }));
}

/* ───────── reads ───────── */

export const readProfile = () => load(profileFor);
export const readSurveys = () => load(surveysFor);
export const readAnnouncements = () => load((me) => announcementsFor(me, 50));
export const readNotifications = () => load((me) => notificationsFor(me, 50));
export const readJobs = () => load((me) => jobsFor(me, 100));
export const readUnreadCount = () =>
  load((me) =>
    prisma.notification.count({ where: { userId: me.userId, readAt: null } }),
  );

export const readEmployment = () =>
  load(async (me) => {
    const rows = await prisma.employmentRecord.findMany({
      where: { graduateId: me.graduateId },
      orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }],
    });
    return rows.map(recordToView);
  });

export const readEvents = () =>
  load(async (me): Promise<GraduateEvent[]> => {
    const [events, mine] = await Promise.all([
      prisma.alumniEvent.findMany({
        where: { startsAt: { gte: new Date() }, ...visibleEvent(me) },
        orderBy: { startsAt: "asc" },
        take: 50,
      }),
      prisma.eventRegistration.findMany({
        where: { graduateId: me.graduateId },
        select: { eventId: true },
      }),
    ]);
    const registered = new Set(mine.map((r) => r.eventId));
    return events.map((e) => ({
      id: e.id,
      title: e.title,
      dateLabel: eventDate(e.startsAt),
      timeLabel: eventTime(e.startsAt),
      venue: e.venue,
      description: e.description,
      registered: registered.has(e.id),
    }));
  });

async function prefsFor(me: Me): Promise<NotificationPrefs> {
  const p = await prisma.notificationPreference.findUnique({
    where: { userId: me.userId },
  });
  return p
    ? {
        surveys: p.surveys,
        announcements: p.announcements,
        jobs: p.jobs,
        events: p.events,
      }
    : DEFAULT_PREFS;
}
export const readSettings = () =>
  load(async (me) => ({ email: me.email, prefs: await prefsFor(me) }));

export const readDashboard = () =>
  load<GraduateDashboardData>(async (me) => {
    const [profile, surveys, announcements, notifications, jobs] =
      await Promise.all([
        profileFor(me),
        surveysFor(me),
        announcementsFor(me, 2),
        notificationsFor(me, 4),
        jobsFor(me, 3),
      ]);
    return { profile, surveys, announcements, notifications, jobs };
  });

/* ───────── profile ───────── */

const saveProfile = (data: Prisma.GraduateProfileUncheckedUpdateInput) =>
  change(async (me) => {
    await prisma.graduateProfile.upsert({
      where: { graduateId: me.graduateId },
      create: {
        ...(data as Prisma.GraduateProfileUncheckedCreateInput),
        graduateId: me.graduateId,
      },
      update: data,
    });
    return { ok: true };
  });

export const savePersonal = (v: z.infer<typeof personalSchema>) =>
  saveProfile({ contactNumber: v.contactNumber });
export const saveAddress = (v: z.infer<typeof addressSchema>) =>
  saveProfile({ address: v.address, city: v.city, province: v.province });
export const saveSocial = (v: z.infer<typeof socialSchema>) =>
  saveProfile({ socialLinks: v.links });
export const saveSkills = (v: z.infer<typeof skillsSchema>) =>
  saveProfile({ skills: v.skills });
export const saveCertifications = (v: z.infer<typeof certificationsSchema>) =>
  saveProfile({ certifications: v.certifications });
export const savePhoto = (dataUrl: string | null) =>
  saveProfile({ photoDataUrl: dataUrl });

/* ───────── employment ───────── */

/** The old current record becomes history, and the new one becomes current, in one transaction. */
export const saveEmployment = (input: EmploymentInput) =>
  change(async (me) => {
    const { answers, ...columns } = employmentColumns(input);
    await prisma.$transaction([
      prisma.employmentRecord.updateMany({
        where: { graduateId: me.graduateId, isCurrent: true },
        data: { isCurrent: false, endedAt: new Date() },
      }),
      prisma.employmentRecord.create({
        data: {
          graduateId: me.graduateId,
          ...columns,
          answers: answers as unknown as Prisma.InputJsonObject,
          isCurrent: true,
        },
      }),
      note(me, "Your employment information was updated."),
      audit(me, "employment.updated", "Graduate", me.graduateId),
    ]);
    return { ok: true };
  });

/* ───────── jobs, events, notifications ───────── */

export const toggleSavedJob = (jobId: string) =>
  change(async (me) => {
    const job = await prisma.jobPosting.findFirst({
      where: { id: jobId, active: true, ...visibleJob(me) },
      select: { id: true },
    });
    if (!job) return { ok: false, message: "That job is no longer listed." };
    const key = { graduateId_jobId: { graduateId: me.graduateId, jobId } };
    if (await prisma.savedJob.findUnique({ where: key }))
      await prisma.savedJob.delete({ where: key });
    else
      await prisma.savedJob.create({
        data: { graduateId: me.graduateId, jobId },
      });
    return { ok: true };
  });

export const toggleEvent = (eventId: string) =>
  change(async (me) => {
    const event = await prisma.alumniEvent.findFirst({
      where: { id: eventId, startsAt: { gte: new Date() }, ...visibleEvent(me) },
      select: { id: true },
    });
    if (!event)
      return {
        ok: false,
        message: "That event is no longer open for registration.",
      };
    const key = { graduateId_eventId: { graduateId: me.graduateId, eventId } };
    if (await prisma.eventRegistration.findUnique({ where: key })) {
      await prisma.eventRegistration.delete({ where: key });
      return { ok: true, message: "Registration cancelled." };
    }
    await prisma.eventRegistration.create({
      data: { graduateId: me.graduateId, eventId },
    });
    return { ok: true, message: "You're registered." };
  });

/** Filtering by userId means a graduate can only ever mark their own notifications. */
export const markNotificationRead = (id: string) =>
  change(
    async (me) => (
      await prisma.notification.updateMany({
        where: { id, userId: me.userId, readAt: null },
        data: { readAt: new Date() },
      }),
      { ok: true }
    ),
  );
export const markAllNotificationsRead = () =>
  change(
    async (me) => (
      await prisma.notification.updateMany({
        where: { userId: me.userId, readAt: null },
        data: { readAt: new Date() },
      }),
      { ok: true }
    ),
  );

/* ───────── settings ───────── */

export const savePrefs = (prefs: NotificationPrefs) =>
  change(async (me) => {
    await prisma.notificationPreference.upsert({
      where: { userId: me.userId },
      create: { userId: me.userId, ...prefs },
      update: prefs,
    });
    return { ok: true };
  });

export const changePassword = (current: string, next: string) =>
  change(async (me) => {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: me.userId },
      select: { passwordHash: true },
    });
    if (!(await bcrypt.compare(current, user.passwordHash))) {
      return {
        ok: false,
        message: "That isn't your current password.",
        errors: { currentPassword: "That isn't your current password." },
      };
    }
    // Raising sessionVersion signs out every other device; the new session below keeps this one signed in.
    const updated = await prisma.user.update({
      where: { id: me.userId },
      data: {
        passwordHash: await bcrypt.hash(next, 12),
        sessionVersion: { increment: 1 },
      },
      select: { id: true, role: true, sessionVersion: true },
    });
    await prisma.$transaction([
      note(
        me,
        "Your password was changed. If this wasn't you, contact your department coordinator.",
      ),
      audit(me, "password.changed", "User", me.userId),
    ]);
    await createSession(updated);
    return {
      ok: true,
      message: "Password changed. Other devices were signed out.",
    };
  });
