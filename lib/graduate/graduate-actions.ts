"use server";

import { redirect } from "next/navigation";
import type { ZodError } from "zod";
import { findQuestion } from "@/data/tracer-questionnaire";
import type { GraduateActionResult } from "@/types/graduate";
import { destroySession } from "@/lib/auth/session";
import {
  EMPLOYMENT_QUESTION_IDS,
  validateEmployment,
} from "./employment-mapping";
import {
  addressSchema,
  certificationsSchema,
  employmentInputSchema,
  idSchema,
  passwordChangeSchema,
  personalSchema,
  photoSchema,
  prefsSchema,
  skillsSchema,
  socialSchema,
} from "./graduate-schemas";
import * as service from "./graduate-service";

/* Server actions re-validate everything: the browser's checks are a convenience, never the protection. */

const fail = (error: ZodError): GraduateActionResult => {
  const issue = error.issues[0];
  const key = typeof issue?.path[0] === "string" ? issue.path[0] : undefined;
  return {
    ok: false,
    message: issue?.message ?? "Check the details and try again.",
    errors: key ? { [key]: issue.message } : undefined,
  };
};

export async function savePersonalAction(input: unknown) {
  const p = personalSchema.safeParse(input);
  return p.success ? service.savePersonal(p.data) : fail(p.error);
}
export async function saveAddressAction(input: unknown) {
  const p = addressSchema.safeParse(input);
  return p.success ? service.saveAddress(p.data) : fail(p.error);
}
export async function saveSocialAction(input: unknown) {
  const p = socialSchema.safeParse(input);
  return p.success ? service.saveSocial(p.data) : fail(p.error);
}
export async function saveSkillsAction(input: unknown) {
  const p = skillsSchema.safeParse(input);
  return p.success ? service.saveSkills(p.data) : fail(p.error);
}
export async function saveCertificationsAction(input: unknown) {
  const p = certificationsSchema.safeParse(input);
  return p.success ? service.saveCertifications(p.data) : fail(p.error);
}
export async function savePhotoAction(input: unknown) {
  const p = photoSchema.safeParse(input);
  return p.success ? service.savePhoto(p.data.dataUrl) : fail(p.error);
}
export async function removePhotoAction() {
  return service.savePhoto(null);
}

export async function saveEmploymentAction(
  input: unknown,
): Promise<GraduateActionResult> {
  const p = employmentInputSchema.safeParse(input);
  if (!p.success) return fail(p.error);
  const answers = Object.fromEntries(
    Object.entries(p.data.answers).filter(
      ([k]) =>
        (EMPLOYMENT_QUESTION_IDS as readonly string[]).includes(k) &&
        findQuestion(k),
    ),
  );
  const data = {
    answers,
    employer: p.data.employer,
    dateHired: p.data.dateHired,
  };
  const errors = validateEmployment(data);
  if (Object.keys(errors).length > 0)
    return { ok: false, message: "Some answers need attention.", errors };
  return service.saveEmployment(data);
}

export async function toggleSavedJobAction(input: unknown) {
  const p = idSchema.safeParse(input);
  return p.success ? service.toggleSavedJob(p.data.id) : fail(p.error);
}
export async function toggleEventAction(input: unknown) {
  const p = idSchema.safeParse(input);
  return p.success ? service.toggleEvent(p.data.id) : fail(p.error);
}
export async function markNotificationReadAction(input: unknown) {
  const p = idSchema.safeParse(input);
  return p.success ? service.markNotificationRead(p.data.id) : fail(p.error);
}
export async function markAllNotificationsReadAction() {
  return service.markAllNotificationsRead();
}

export async function savePrefsAction(input: unknown) {
  const p = prefsSchema.safeParse(input);
  return p.success ? service.savePrefs(p.data) : fail(p.error);
}
export async function changePasswordAction(input: unknown) {
  const p = passwordChangeSchema.safeParse(input);
  return p.success
    ? service.changePassword(p.data.currentPassword, p.data.newPassword)
    : fail(p.error);
}

/** Ends this device's session, then goes back to the sign-in page. */
export async function signOutAction() {
  await destroySession();
  redirect("/login");
}
