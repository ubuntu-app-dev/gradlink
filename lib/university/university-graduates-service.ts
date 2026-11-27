import "server-only";
import { requireUniversityCoordinator } from "@/lib/auth/session";
import { listGraduates, type GraduateRow, type GraduatesPage } from "@/lib/coordinator/graduates-list";
import type { GraduateQuery } from "@/lib/coordinator/list-query";

/** @deprecated kept as an alias: use GraduateRow. */
export type UniversityGraduate = GraduateRow;

export type GraduatesResult = { ok: true; data: GraduatesPage } | { ok: false; message: string };

/** One page of graduate records across the whole university. */
export async function getUniversityGraduates(query: GraduateQuery): Promise<GraduatesResult> {
  await requireUniversityCoordinator();
  try {
    return { ok: true, data: await listGraduates({}, query) };
  } catch (error) {
    console.error("[university] load graduates failed", error);
    return { ok: false, message: "We couldn't load the graduates. Please try again in a moment." };
  }
}
