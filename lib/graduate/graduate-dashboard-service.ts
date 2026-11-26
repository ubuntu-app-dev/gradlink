import "server-only";
import type { GraduateDashboardData } from "@/types/graduate";
import { readDashboard } from "./graduate-service";

export type DashboardResult =
  | { ok: true; data: GraduateDashboardData }
  | { ok: false; message: string };

/** The dashboard reads from the same store as every other page, so edits show up here straight away. See graduate-service.ts for the real-database notes. */
export async function getGraduateDashboard(): Promise<DashboardResult> {
  return readDashboard();
}
