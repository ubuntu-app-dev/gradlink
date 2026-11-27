import "server-only";
import { requireDepartmentCoordinator, type CoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { GraduateProfile } from "@/types/graduate";

export type GraduatesResult =
  | { ok: true; data: GraduateProfile[] }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the graduates. Please try again in a moment.";

async function load(fn: (me: CoordinatorSession) => Promise<GraduateProfile[]>): Promise<GraduatesResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[department] load graduates failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** Get all graduates for the signed-in department coordinator's department. */
export async function getDepartmentGraduates(): Promise<GraduatesResult> {
  return load(async (me) => {
    const departmentId = me.departmentId;
    if (!departmentId) {
      return [];
    }

    const graduates = await prisma.graduate.findMany({
      where: { departmentId },
      include: {
        profile: true,
        program: true,
        user: { select: { status: true } },
      },
      orderBy: { lastName: "asc" },
    });

    return graduates.map((g) => ({
      fullName: `${g.firstName} ${g.lastName}`,
      email: g.user?.status === "ACTIVE" ? g.profile?.contactNumber ?? "" : "",
      contactNumber: g.profile?.contactNumber ?? undefined,
      program: g.program?.name ?? "",
      major: g.major ?? undefined,
      graduationYear: g.graduationYear,
      address: g.profile?.address ?? undefined,
      city: g.profile?.city ?? undefined,
      province: g.profile?.province ?? undefined,
      photoUrl: g.profile?.photoDataUrl ?? undefined,
      socialLinks: g.profile?.socialLinks ?? [],
      skills: g.profile?.skills ?? [],
      certifications: g.profile?.certifications ?? [],
      employment: null,
    }));
  });
}