import "server-only";
import { requireUniversityCoordinator } from "@/lib/auth/session";
import { listEmployment, type EmploymentPage } from "@/lib/coordinator/employment-list";
import type { EmploymentQuery } from "@/lib/coordinator/list-query";

export type { EmploymentRecordView } from "@/lib/coordinator/employment-list";

export type EmploymentReportsResult = { ok: true; data: EmploymentPage } | { ok: false; message: string };

/** One page of employment records for the signed-in coordinator's scope. */
export async function getUniversityEmploymentReports(query: EmploymentQuery): Promise<EmploymentReportsResult> {
  await requireUniversityCoordinator();
  try {
    return { ok: true, data: await listEmployment({}, query) };
  } catch (error) {
    console.error("[university] load employment reports failed", error);
    return { ok: false, message: "We couldn't load the employment reports. Please try again in a moment." };
  }
}
