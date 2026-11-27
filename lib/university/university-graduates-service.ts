import "server-only";
import { requireUniversityCoordinator } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { ClaimStatus } from "@/generated/prisma/enums";

export type UniversityGraduate = {
  id: string;
  studentNumber: string;
  fullName: string;
  department: string;
  program: string;
  major: string | null;
  graduationYear: number;
  claimStatus: ClaimStatus;
  /** The graduate's sign-in email once they have an account; otherwise the registrar's email on file. */
  email: string | null;
  contactNumber: string | null;
};

export type GraduatesResult =
  | { ok: true; data: UniversityGraduate[] }
  | { ok: false; message: string };

/** Every graduate record across the university, imported or claimed. */
export async function getUniversityGraduates(): Promise<GraduatesResult> {
  await requireUniversityCoordinator();
  try {
    const graduates = await prisma.graduate.findMany({
      select: {
        id: true,
        studentNumber: true,
        firstName: true,
        lastName: true,
        major: true,
        graduationYear: true,
        claimStatus: true,
        recordEmail: true,
        recordPhone: true,
        program: { select: { name: true } },
        department: { select: { name: true } },
        user: { select: { email: true } },
        profile: { select: { contactNumber: true } },
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    });
    return {
      ok: true,
      data: graduates.map((g) => ({
        id: g.id,
        studentNumber: g.studentNumber,
        fullName: `${g.firstName} ${g.lastName}`,
        department: g.department.name,
        program: g.program.name,
        major: g.major,
        graduationYear: g.graduationYear,
        claimStatus: g.claimStatus,
        email: g.user?.email ?? g.recordEmail,
        contactNumber: g.profile?.contactNumber ?? g.recordPhone,
      })),
    };
  } catch (error) {
    console.error("[university] load graduates failed", error);
    return { ok: false, message: "We couldn't load the graduates. Please try again in a moment." };
  }
}
