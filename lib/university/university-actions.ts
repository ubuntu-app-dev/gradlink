"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUniversitySettings, changeCoordinatorPassword } from "@/lib/university/university-settings-service";
import { getUniversityAnnouncements, createUniversityAnnouncement, archiveUniversityAnnouncement, updateUniversityAnnouncement, restoreUniversityAnnouncement } from "@/lib/university/university-announcements-service";
import { getUniversityEvents, createUniversityEvent, updateUniversityEvent, deleteUniversityEvent, exportEventParticipants, getUniversityEventDetail } from "@/lib/university/university-events-service";
import { getUniversityJobs, createUniversityJob, updateUniversityJob, archiveUniversityJob, restoreUniversityJob, deleteUniversityJob, getUniversityJobDetail } from "@/lib/university/university-jobs-service";
import { getUniversityAnalytics } from "@/lib/university/university-analytics-service";
import { getUniversityEmploymentReports } from "@/lib/university/university-employment-service";
import { getUniversityGraduates } from "@/lib/university/university-graduates-service";
import { getUniversityDepartments } from "@/lib/university/university-departments-service";
import { getApprovals, decideApproval } from "@/lib/university/university-approvals-service";
import { getDepartmentCoordinators, createDepartmentCoordinator, setDepartmentCoordinatorActive, moveDepartmentCoordinator, resetDepartmentCoordinatorPassword, createDepartment } from "@/lib/university/university-coordinators-service";
import { previewGraduateImport, commitGraduateImport } from "@/lib/university/university-import-service";
import type { SettingsResult, ChangePasswordResult } from "@/lib/university/university-settings-service";
import type { AnnouncementsManagementResult, CreateAnnouncementResult, UpdateAnnouncementResult } from "@/lib/university/university-announcements-service";
import type { EventsManagementResult, EventDetailResult, CreateEventResult, UpdateEventResult } from "@/lib/university/university-events-service";
import type { JobsManagementResult, JobDetailResult, CreateJobResult, UpdateJobResult } from "@/lib/university/university-jobs-service";
import type { UniversityAnalyticsResult } from "@/lib/university/university-analytics-service";
import type { EmploymentReportsResult } from "@/lib/university/university-employment-service";
import type { GraduatesResult } from "@/lib/university/university-graduates-service";
import type { UniversityDepartmentsResult } from "@/lib/university/university-departments-service";
import type { ApprovalsResult, DecideResult } from "@/lib/university/university-approvals-service";
import type { CoordinatorsResult, IssuedPasswordResult, SimpleResult } from "@/lib/university/university-coordinators-service";
import type { PreviewResult, CommitResult } from "@/lib/university/university-import-service";
import { passwordChangeSchema } from "@/lib/graduate/graduate-schemas";
import { employmentQuerySchema, graduateQuerySchema, parseQuery, type SearchParams } from "@/lib/coordinator/list-query";
import { announcementInputSchema, announcementUpdateSchema, firstIssue, idSchema, jobInputSchema, jobUpdateSchema, reviewDecisionSchema } from "@/lib/posts/schemas";

/*
 * Everything the university coordinator's screens can call. Each action checks its input here; each service checks
 * that the caller is the university coordinator. Never trust what the browser sends.
 */

const BAD_ID = { ok: false as const, message: "That item wasn't found." };
const bad = (error: z.ZodError) => ({ ok: false as const, message: firstIssue(error) });

const eventInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().min(1, "Description is required").max(5000),
  venue: z.string().trim().min(1, "Venue is required").max(200),
  startsAt: z.coerce.date({ message: "Choose a valid date and time" }),
});
const csvSchema = z.string().min(1, "The file is empty.").max(3 * 1024 * 1024, "The file is larger than 2 MB.");

/* ───────── settings ───────── */

export async function getUniversitySettingsAction(): Promise<SettingsResult> {
  return getUniversitySettings();
}

export async function changeCoordinatorPasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ChangePasswordResult> {
  const parsed = passwordChangeSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      message: firstIssue(parsed.error),
      errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]).reverse()),
    };
  return changeCoordinatorPassword(parsed.data.currentPassword, parsed.data.newPassword);
}

/* ───────── reports ───────── */

export async function getUniversityAnalyticsAction(): Promise<UniversityAnalyticsResult> {
  return getUniversityAnalytics();
}

export async function getUniversityEmploymentReportsAction(params: SearchParams = {}): Promise<EmploymentReportsResult> {
  return getUniversityEmploymentReports(parseQuery(employmentQuerySchema, params));
}

/* ───────── announcements ───────── */

export async function getUniversityAnnouncementsAction(): Promise<AnnouncementsManagementResult> {
  return getUniversityAnnouncements();
}

/** publishedAt: ISO time to publish (now or later), or null to save as a draft. */
export async function createUniversityAnnouncementAction(input: {
  title: string;
  body: string;
  publishedAt: string | null;
}): Promise<CreateAnnouncementResult> {
  const parsed = announcementInputSchema.safeParse(input);
  if (!parsed.success) return bad(parsed.error);
  const { title, body, publishedAt } = parsed.data;
  return createUniversityAnnouncement({ title, body, publishedAt: publishedAt ? new Date(publishedAt) : null });
}

/** publishedAt: ISO string = publish then, null = back to draft, omitted = unchanged. */
export async function updateUniversityAnnouncementAction(
  id: string,
  data: { title?: string; body?: string; publishedAt?: string | null },
): Promise<UpdateAnnouncementResult> {
  const parsedId = idSchema.safeParse(id);
  const parsed = announcementUpdateSchema.safeParse(data);
  if (!parsedId.success) return BAD_ID;
  if (!parsed.success) return bad(parsed.error);
  const { publishedAt, ...rest } = parsed.data;
  return updateUniversityAnnouncement(parsedId.data, {
    ...rest,
    ...(publishedAt !== undefined && { publishedAt: publishedAt ? new Date(publishedAt) : null }),
  });
}

export async function archiveUniversityAnnouncementAction(id: string): Promise<UpdateAnnouncementResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? archiveUniversityAnnouncement(parsed.data) : BAD_ID;
}

export async function restoreUniversityAnnouncementAction(id: string): Promise<UpdateAnnouncementResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? restoreUniversityAnnouncement(parsed.data) : BAD_ID;
}

/* ───────── events ───────── */

export async function getUniversityEventsAction(): Promise<EventsManagementResult> {
  return getUniversityEvents();
}

export async function getUniversityEventDetailAction(eventId: string): Promise<EventDetailResult> {
  const parsed = idSchema.safeParse(eventId);
  return parsed.success ? getUniversityEventDetail(parsed.data) : BAD_ID;
}

export async function createUniversityEventAction(
  title: string,
  description: string,
  venue: string,
  startsAt: Date,
): Promise<CreateEventResult> {
  const parsed = eventInputSchema.safeParse({ title, description, venue, startsAt });
  if (!parsed.success) return bad(parsed.error);
  const d = parsed.data;
  return createUniversityEvent(d.title, d.description, d.venue, d.startsAt);
}

export async function updateUniversityEventAction(
  id: string,
  data: { title?: string; description?: string; venue?: string; startsAt?: Date },
): Promise<UpdateEventResult> {
  const parsedId = idSchema.safeParse(id);
  const parsed = eventInputSchema.partial().safeParse(data);
  if (!parsedId.success) return BAD_ID;
  if (!parsed.success) return bad(parsed.error);
  return updateUniversityEvent(parsedId.data, parsed.data);
}

export async function deleteUniversityEventAction(id: string): Promise<UpdateEventResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? deleteUniversityEvent(parsed.data) : BAD_ID;
}

export async function exportEventParticipantsAction(
  eventId: string,
): Promise<{ ok: true; csv: string } | { ok: false; message: string }> {
  const parsed = idSchema.safeParse(eventId);
  return parsed.success ? exportEventParticipants(parsed.data) : BAD_ID;
}

/* ───────── jobs ───────── */

export async function getUniversityJobsAction(): Promise<JobsManagementResult> {
  return getUniversityJobs();
}

export async function getUniversityJobDetailAction(jobId: string): Promise<JobDetailResult> {
  const parsed = idSchema.safeParse(jobId);
  return parsed.success ? getUniversityJobDetail(parsed.data) : BAD_ID;
}

export async function createUniversityJobAction(input: {
  title: string;
  company: string;
  location: string;
  industry: string;
  applyUrl: string;
}): Promise<CreateJobResult> {
  const parsed = jobInputSchema.safeParse(input);
  return parsed.success ? createUniversityJob(parsed.data) : bad(parsed.error);
}

export async function updateUniversityJobAction(
  id: string,
  data: { title?: string; company?: string; location?: string; industry?: string; applyUrl?: string },
): Promise<UpdateJobResult> {
  const parsedId = idSchema.safeParse(id);
  const parsed = jobUpdateSchema.safeParse(data);
  if (!parsedId.success) return BAD_ID;
  if (!parsed.success) return bad(parsed.error);
  return updateUniversityJob(parsedId.data, parsed.data);
}

export async function archiveUniversityJobAction(id: string): Promise<UpdateJobResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? archiveUniversityJob(parsed.data) : BAD_ID;
}

export async function restoreUniversityJobAction(id: string): Promise<UpdateJobResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? restoreUniversityJob(parsed.data) : BAD_ID;
}

export async function deleteUniversityJobAction(id: string): Promise<UpdateJobResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? deleteUniversityJob(parsed.data) : BAD_ID;
}

/* ───────── approvals (department jobs and announcements) ───────── */

export async function getApprovalsAction(): Promise<ApprovalsResult> {
  return getApprovals();
}

export async function decideApprovalAction(input: {
  id: string;
  kind: "job" | "announcement";
  decision: "approve" | "reject";
  note?: string;
}): Promise<DecideResult> {
  const parsed = reviewDecisionSchema.safeParse(input);
  if (!parsed.success) return bad(parsed.error);
  const result = await decideApproval(parsed.data);
  if (result.ok) revalidatePath("/university", "layout");
  return result;
}

/* ───────── departments and their coordinators ───────── */

export async function getUniversityDepartmentsAction(): Promise<UniversityDepartmentsResult> {
  return getUniversityDepartments();
}

export async function createDepartmentAction(name: string): Promise<SimpleResult> {
  const parsed = z.string().trim().min(2, "Enter the department's name").max(150).safeParse(name);
  return parsed.success ? createDepartment(parsed.data) : bad(parsed.error);
}

export async function getDepartmentCoordinatorsAction(): Promise<CoordinatorsResult> {
  return getDepartmentCoordinators();
}

export async function createDepartmentCoordinatorAction(input: {
  email: string;
  departmentId: string;
}): Promise<IssuedPasswordResult> {
  const parsed = z
    .object({ email: z.email("Enter a valid email address").max(254), departmentId: idSchema })
    .safeParse({ ...input, email: input?.email?.trim() });
  return parsed.success ? createDepartmentCoordinator(parsed.data) : bad(parsed.error);
}

export async function setDepartmentCoordinatorActiveAction(id: string, active: boolean): Promise<SimpleResult> {
  const parsed = z.object({ id: idSchema, active: z.boolean() }).safeParse({ id, active });
  return parsed.success ? setDepartmentCoordinatorActive(parsed.data.id, parsed.data.active) : BAD_ID;
}

export async function moveDepartmentCoordinatorAction(id: string, departmentId: string): Promise<SimpleResult> {
  const parsed = z.object({ id: idSchema, departmentId: idSchema }).safeParse({ id, departmentId });
  return parsed.success ? moveDepartmentCoordinator(parsed.data.id, parsed.data.departmentId) : BAD_ID;
}

export async function resetDepartmentCoordinatorPasswordAction(id: string): Promise<IssuedPasswordResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? resetDepartmentCoordinatorPassword(parsed.data) : BAD_ID;
}

/* ───────── graduates and the registrar import ───────── */

export async function getUniversityGraduatesAction(params: SearchParams = {}): Promise<GraduatesResult> {
  return getUniversityGraduates(parseQuery(graduateQuerySchema, params));
}

export async function previewGraduateImportAction(csv: string): Promise<PreviewResult> {
  const parsed = csvSchema.safeParse(csv);
  return parsed.success ? previewGraduateImport(parsed.data) : bad(parsed.error);
}

export async function commitGraduateImportAction(csv: string): Promise<CommitResult> {
  const parsed = csvSchema.safeParse(csv);
  if (!parsed.success) return bad(parsed.error);
  const result = await commitGraduateImport(parsed.data);
  if (result.ok) revalidatePath("/university", "layout");
  return result;
}
