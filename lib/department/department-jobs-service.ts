import "server-only";
import { requireDepartmentCoordinator, type DepartmentCoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { ApprovalStatus } from "@/generated/prisma/client";
import type { JobInput } from "@/lib/posts/schemas";

export type DepartmentJob = {
  id: string;
  title: string;
  company: string;
  location: string;
  industry: string;
  applyUrl: string;
  postedAt: string;
  active: boolean;
  approvalStatus: ApprovalStatus;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  savedCount: number;
};

export type DepartmentJobDetail = DepartmentJob & {
  interestedGraduates: {
    id: string;
    graduateId: string;
    graduateName: string;
    studentNumber: string;
    program: string;
    graduationYear: number;
    contactNumber: string;
    email: string;
    savedAt: string;
  }[];
};

export type JobsManagementResult =
  | { ok: true; data: DepartmentJob[] }
  | { ok: false; message: string };

export type JobDetailResult =
  | { ok: true; data: DepartmentJobDetail }
  | { ok: false; message: string };

export type CreateJobResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

export type UpdateJobResult =
  | { ok: true }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the job postings. Please try again in a moment.";
const NOT_FOUND = "That job posting wasn't found in your department.";

/** Only jobs this coordinator's department posted. University-wide jobs are managed by the university coordinator. */
const own = (me: DepartmentCoordinatorSession, id: string) => ({ id, departmentId: me.departmentId });

function toView(j: {
  id: string; title: string; company: string; location: string; industry: string; applyUrl: string;
  postedAt: Date; active: boolean; approvalStatus: ApprovalStatus; reviewNote: string | null;
  createdAt: Date; updatedAt: Date; _count: { saved: number };
}): DepartmentJob {
  return {
    id: j.id,
    title: j.title,
    company: j.company,
    location: j.location,
    industry: j.industry,
    applyUrl: j.applyUrl,
    postedAt: j.postedAt.toISOString(),
    active: j.active,
    approvalStatus: j.approvalStatus,
    reviewNote: j.reviewNote,
    createdAt: j.createdAt.toISOString(),
    updatedAt: j.updatedAt.toISOString(),
    savedCount: j._count.saved,
  };
}

/** Run a write for the signed-in department coordinator and turn unexpected errors into a friendly message. */
async function change(
  label: string,
  fn: (me: DepartmentCoordinatorSession) => Promise<UpdateJobResult>,
): Promise<UpdateJobResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return await fn(me);
  } catch (error) {
    console.error(`[department] ${label} job failed`, error);
    return { ok: false, message: `Failed to ${label} job posting. Please try again.` };
  }
}

/** Job postings created by the signed-in coordinator's department. */
export async function getDepartmentJobs(): Promise<JobsManagementResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const jobs = await prisma.jobPosting.findMany({
      where: { departmentId: me.departmentId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { saved: true } } },
    });
    return { ok: true, data: jobs.map(toView) };
  } catch (error) {
    console.error("[department] load jobs failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** One of this department's jobs, with the graduates who saved it. */
export async function getDepartmentJobDetail(jobId: string): Promise<JobDetailResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const job = await prisma.jobPosting.findFirst({
      where: own(me, jobId),
      include: {
        _count: { select: { saved: true } },
        saved: {
          include: {
            graduate: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                studentNumber: true,
                program: { select: { name: true } },
                graduationYear: true,
                profile: { select: { contactNumber: true } },
                user: { select: { email: true } },
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!job) return { ok: false, message: NOT_FOUND };

    return {
      ok: true,
      data: {
        ...toView(job),
        interestedGraduates: job.saved.map((s) => ({
          id: `${s.graduateId}-${s.jobId}`,
          graduateId: s.graduateId,
          graduateName: `${s.graduate.firstName} ${s.graduate.lastName}`,
          studentNumber: s.graduate.studentNumber,
          program: s.graduate.program?.name ?? "",
          graduationYear: s.graduate.graduationYear,
          contactNumber: s.graduate.profile?.contactNumber ?? "",
          email: s.graduate.user?.email ?? "",
          savedAt: s.createdAt.toISOString(),
        })),
      },
    };
  } catch (error) {
    console.error("[department] load job detail failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** New department jobs wait for the university coordinator's approval before graduates see them. */
export async function createDepartmentJob(input: JobInput): Promise<CreateJobResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const department = await prisma.department.findUnique({
      where: { id: me.departmentId },
      select: { universityId: true },
    });
    const job = await prisma.jobPosting.create({
      data: {
        ...input,
        departmentId: me.departmentId,
        universityId: department?.universityId ?? null,
        createdById: me.userId,
        approvalStatus: "PENDING",
      },
    });
    await prisma.auditLog.create({
      data: { actorId: me.userId, action: "job.submitted", entity: "JobPosting", entityId: job.id },
    });
    return { ok: true, id: job.id };
  } catch (error) {
    console.error("[department] create job failed", error);
    return { ok: false, message: "Failed to create job posting. Please try again." };
  }
}

/** Editing the content sends the job back for approval, so an approved post can't be changed into something else. */
export async function updateDepartmentJob(id: string, data: Partial<JobInput>): Promise<UpdateJobResult> {
  return change("update", async (me) => {
    const { count } = await prisma.jobPosting.updateMany({
      where: own(me, id),
      data: { ...data, approvalStatus: "PENDING", reviewedById: null, reviewedAt: null, reviewNote: null },
    });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}

/** Hide a job from graduates. */
export async function archiveDepartmentJob(id: string): Promise<UpdateJobResult> {
  return change("archive", async (me) => {
    const { count } = await prisma.jobPosting.updateMany({ where: own(me, id), data: { active: false } });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}

/** Show an archived job again. It still only reaches graduates once approved. */
export async function restoreDepartmentJob(id: string): Promise<UpdateJobResult> {
  return change("restore", async (me) => {
    const { count } = await prisma.jobPosting.updateMany({ where: own(me, id), data: { active: true } });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}

export async function deleteDepartmentJob(id: string): Promise<UpdateJobResult> {
  return change("delete", async (me) => {
    const { count } = await prisma.jobPosting.deleteMany({ where: own(me, id) });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}
