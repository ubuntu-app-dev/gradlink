"use server";

import { changeCoordinatorPassword, getDepartmentSettings } from "@/lib/department/department-settings-service";
import { getDepartmentAnnouncements, createDepartmentAnnouncement, archiveDepartmentAnnouncement, updateDepartmentAnnouncement, restoreDepartmentAnnouncement } from "@/lib/department/department-announcements-service";
import { getDepartmentEvents, createDepartmentEvent, updateDepartmentEvent, deleteDepartmentEvent, exportEventParticipants, getDepartmentEventDetail } from "@/lib/department/department-events-service";
import { getDepartmentJobs, createDepartmentJob, updateDepartmentJob, archiveDepartmentJob, restoreDepartmentJob, deleteDepartmentJob, getDepartmentJobDetail } from "@/lib/department/department-jobs-service";
import type { ChangePasswordResult, SettingsResult } from "@/lib/department/department-settings-service";
import type { AnnouncementsManagementResult, CreateAnnouncementResult, UpdateAnnouncementResult } from "@/lib/department/department-announcements-service";
import type { EventsManagementResult, EventDetailResult, CreateEventResult, UpdateEventResult } from "@/lib/department/department-events-service";
import type { JobsManagementResult, JobDetailResult, CreateJobResult, UpdateJobResult } from "@/lib/department/department-jobs-service";
import { passwordChangeSchema } from "@/lib/graduate/graduate-schemas";
import { announcementInputSchema, announcementUpdateSchema, firstIssue, idSchema, jobInputSchema, jobUpdateSchema } from "@/lib/posts/schemas";

const BAD_ID = { ok: false as const, message: "That item wasn't found." };

/** Get department coordinator settings. */
export async function getDepartmentSettingsAction(): Promise<SettingsResult> {
  return getDepartmentSettings();
}

/** Change password for department coordinator. */
export async function changeCoordinatorPasswordAction(
  input: { currentPassword: string; newPassword: string; confirmPassword: string }
): Promise<ChangePasswordResult> {
  const parsed = passwordChangeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the highlighted fields.",
      errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]).reverse()),
    };
  }
  return changeCoordinatorPassword(parsed.data.currentPassword, parsed.data.newPassword);
}

/** Get department announcements. */
export async function getDepartmentAnnouncementsAction(): Promise<AnnouncementsManagementResult> {
  return getDepartmentAnnouncements();
}

/** Submit a department announcement for the university coordinator's approval. publishedAt null = save as draft. */
export async function createDepartmentAnnouncementAction(input: {
  title: string;
  body: string;
  publishedAt: string | null;
}): Promise<CreateAnnouncementResult> {
  const parsed = announcementInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const { title, body, publishedAt } = parsed.data;
  return createDepartmentAnnouncement({ title, body, publishedAt: publishedAt ? new Date(publishedAt) : null });
}

/** Edit a department announcement. publishedAt: ISO string = publish at that time, null = back to draft, omitted = unchanged. */
export async function updateDepartmentAnnouncementAction(
  id: string,
  data: { title?: string; body?: string; publishedAt?: string | null },
): Promise<UpdateAnnouncementResult> {
  const parsedId = idSchema.safeParse(id);
  const parsed = announcementUpdateSchema.safeParse(data);
  if (!parsedId.success) return BAD_ID;
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  const { publishedAt, ...rest } = parsed.data;
  return updateDepartmentAnnouncement(parsedId.data, {
    ...rest,
    ...(publishedAt !== undefined && { publishedAt: publishedAt ? new Date(publishedAt) : null }),
  });
}

/** Archive a department announcement (it can be restored). */
export async function archiveDepartmentAnnouncementAction(id: string): Promise<UpdateAnnouncementResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? archiveDepartmentAnnouncement(parsed.data) : BAD_ID;
}

/** Restore an archived announcement. */
export async function restoreDepartmentAnnouncementAction(id: string): Promise<UpdateAnnouncementResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? restoreDepartmentAnnouncement(parsed.data) : BAD_ID;
}

/** Get department events. */
export async function getDepartmentEventsAction(): Promise<EventsManagementResult> {
  return getDepartmentEvents();
}

/** Get department event detail with registrations. */
export async function getDepartmentEventDetailAction(eventId: string): Promise<EventDetailResult> {
  return getDepartmentEventDetail(eventId);
}

/** Create a department event. */
export async function createDepartmentEventAction(
  title: string,
  description: string,
  venue: string,
  startsAt: Date,
): Promise<CreateEventResult> {
  return createDepartmentEvent(title, description, venue, startsAt);
}

/** Update a department event. */
export async function updateDepartmentEventAction(
  id: string,
  data: { title?: string; description?: string; venue?: string; startsAt?: Date },
): Promise<UpdateEventResult> {
  return updateDepartmentEvent(id, data);
}

/** Delete a department event. */
export async function deleteDepartmentEventAction(
  id: string,
): Promise<UpdateEventResult> {
  return deleteDepartmentEvent(id);
}

/** Export event participants as CSV. */
export async function exportEventParticipantsAction(
  eventId: string,
): Promise<{ ok: true; csv: string } | { ok: false; message: string }> {
  return exportEventParticipants(eventId);
}

/** Get department job postings. */
export async function getDepartmentJobsAction(): Promise<JobsManagementResult> {
  return getDepartmentJobs();
}

/** Get one of this department's jobs, with the graduates who saved it. */
export async function getDepartmentJobDetailAction(jobId: string): Promise<JobDetailResult> {
  const parsed = idSchema.safeParse(jobId);
  return parsed.success ? getDepartmentJobDetail(parsed.data) : BAD_ID;
}

/** Submit a job posting for the university coordinator's approval. */
export async function createDepartmentJobAction(input: {
  title: string;
  company: string;
  location: string;
  industry: string;
  applyUrl: string;
}): Promise<CreateJobResult> {
  const parsed = jobInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  return createDepartmentJob(parsed.data);
}

/** Edit a job posting. It goes back to the university coordinator for approval. */
export async function updateDepartmentJobAction(
  id: string,
  data: { title?: string; company?: string; location?: string; industry?: string; applyUrl?: string },
): Promise<UpdateJobResult> {
  const parsedId = idSchema.safeParse(id);
  const parsed = jobUpdateSchema.safeParse(data);
  if (!parsedId.success) return BAD_ID;
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };
  return updateDepartmentJob(parsedId.data, parsed.data);
}

/** Archive a department job posting. */
export async function archiveDepartmentJobAction(id: string): Promise<UpdateJobResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? archiveDepartmentJob(parsed.data) : BAD_ID;
}

/** Restore a department job posting. */
export async function restoreDepartmentJobAction(id: string): Promise<UpdateJobResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? restoreDepartmentJob(parsed.data) : BAD_ID;
}

/** Delete a department job posting. */
export async function deleteDepartmentJobAction(id: string): Promise<UpdateJobResult> {
  const parsed = idSchema.safeParse(id);
  return parsed.success ? deleteDepartmentJob(parsed.data) : BAD_ID;
}
