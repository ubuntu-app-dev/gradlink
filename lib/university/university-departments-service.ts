import "server-only";
import { requireUniversityCoordinator } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export type UniversityDepartment = {
  id: string;
  name: string;
  active: boolean;
  programCount: number;
  graduateCount: number;
  coordinatorCount: number;
};

export type UniversityDepartmentsResult =
  | { ok: true; data: UniversityDepartment[] }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the departments. Please try again in a moment.";

async function load(fn: () => Promise<UniversityDepartment[]>): Promise<UniversityDepartmentsResult> {
  await requireUniversityCoordinator();
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    console.error("[university] load departments failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** Get all departments across the university. */
export async function getUniversityDepartments(): Promise<UniversityDepartmentsResult> {
  return load(async () => {
    // Counts only: loading every graduate row just to count them gets slow with a real registry.
    const departments = await prisma.department.findMany({
      include: {
        _count: {
          select: {
            programs: true,
            graduates: true,
            coordinators: { where: { role: "DEPARTMENT_COORDINATOR", status: "ACTIVE" } },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return departments.map((d) => ({
      id: d.id,
      name: d.name,
      active: d.active,
      programCount: d._count.programs,
      graduateCount: d._count.graduates,
      coordinatorCount: d._count.coordinators,
    }));
  });
}