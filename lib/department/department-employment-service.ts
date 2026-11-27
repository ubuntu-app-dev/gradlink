import "server-only";
import { requireDepartmentCoordinator, type CoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export type EmploymentRecordView = {
  id: string;
  graduateId: string;
  graduateName: string;
  studentNumber: string;
  program: string;
  graduationYear: number;
  status: string;
  employer: string | null;
  position: string | null;
  industry: string | undefined;
  employmentType: string | null;
  startDate: string;
  endedAt: string | undefined;
  isCurrent: boolean;
  verification: string;
  verifiedBy: string | undefined;
  verifiedAt: string | undefined;
  updatedAt: string;
  createdAt: string;
};

export type EmploymentReportsResult =
  | { ok: true; data: EmploymentRecordView[] }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the employment reports. Please try again in a moment.";

async function load(fn: (me: CoordinatorSession) => Promise<EmploymentRecordView[]>): Promise<EmploymentReportsResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[department] load employment reports failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** Get all employment records for graduates in the signed-in department coordinator's department. */
export async function getDepartmentEmploymentReports(): Promise<EmploymentReportsResult> {
  return load(async (me) => {
    const departmentId = me.departmentId;
    if (!departmentId) {
      return [];
    }

    const records = await prisma.employmentRecord.findMany({
      where: {
        graduate: { departmentId },
      },
      include: {
        graduate: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            studentNumber: true,
            program: { select: { name: true } },
            graduationYear: true,
          },
        },
      },
      orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }],
    });

    return records.map((r) => ({
      id: r.id,
      graduateId: r.graduateId,
      graduateName: `${r.graduate.firstName} ${r.graduate.lastName}`,
      studentNumber: r.graduate.studentNumber,
      program: r.graduate.program.name,
      graduationYear: r.graduate.graduationYear,
      status: r.status,
      employer: r.employer,
      position: r.position,
      industry: r.industry ?? undefined,
      employmentType: r.employmentType,
      startDate: r.dateHired ? r.dateHired.toISOString() : new Date().toISOString(),
      endedAt: r.endedAt?.toISOString() ?? undefined,
      isCurrent: r.isCurrent,
      verification: r.verification,
      verifiedBy: undefined,
      verifiedAt: r.verifiedAt?.toISOString() ?? undefined,
      updatedAt: r.updatedAt.toISOString(),
      createdAt: r.createdAt.toISOString(),
    }));
  });
}