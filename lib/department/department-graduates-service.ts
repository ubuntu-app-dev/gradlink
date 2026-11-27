import "server-only";
import { requireDepartmentCoordinator } from "@/lib/auth/session";
import { listGraduates, type GraduatesPage } from "@/lib/coordinator/graduates-list";
import type { GraduateQuery } from "@/lib/coordinator/list-query";

export type DepartmentGraduatesResult = { ok: true; data: GraduatesPage } | { ok: false; message: string };

/** One page of graduate records in the signed-in coordinator's department. The department filter is ignored. */
export async function getDepartmentGraduates(query: GraduateQuery): Promise<DepartmentGraduatesResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return { ok: true, data: await listGraduates({ departmentId: me.departmentId }, { ...query, department: undefined }) };
  } catch (error) {
    console.error("[department] load graduates failed", error);
    return { ok: false, message: "We couldn't load the graduates. Please try again in a moment." };
  }
}
