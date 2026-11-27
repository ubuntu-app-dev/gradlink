import "server-only";
import { requireUniversityCoordinator, type UniversityCoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { ApprovalStatus } from "@/generated/prisma/enums";
import type { JobInput } from "@/lib/posts/schemas";

export type UniversityJob = {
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
  /** null = posted by the university for every graduate. */
  departmentName: string | null;
  createdAt: string;
  updatedAt: string;
  savedCount: number;
};

export type UniversityJobDetail = UniversityJob & {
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
  | { ok: true; data: UniversityJob[] }
  | { ok: false; message: string };

export type JobDetailResult =
  | { ok: true; data: UniversityJobDetail }
  | { ok: false; message: string };

export type CreateJobResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

export type UpdateJobResult =
  | { ok: true }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the job postings. Please try again in a moment.";
const NOT_FOUND = "Job posting not found.";

const include = {
  _count: { select: { saved: true } },
  department: { select: { name: true } },
} as const;

function toView(j: {
  id: string; title: string; company: string; location: string; industry: string; applyUrl: string;
  postedAt: Date; active: boolean; approvalStatus: ApprovalStatus; reviewNote: string | null;
  createdAt: Date; updatedAt: Date; _count: { saved: number }; department: { name: string } | null;
}): UniversityJob {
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
    departmentName: j.department?.name ?? null,
    createdAt: j.createdAt.toISOString(),
    updatedAt: j.updatedAt.toISOString(),
    savedCount: j._count.saved,
  };
}

async function change(
  label: string,
  fn: (me: UniversityCoordinatorSession) => Promise<UpdateJobResult>,
): Promise<UpdateJobResult> {
  const me = await requireUniversityCoordinator();
  try {
    return await fn(me);
  } catch (error) {
    console.error(`[university] ${label} job failed`, error);
    return { ok: false, message: `Failed to ${label} job posting. Please try again.` };
  }
}

/** Every job posting: the university's own and the departments' (with their approval state). */
export async function getUniversityJobs(): Promise<JobsManagementResult> {
  await requireUniversityCoordinator();
  try {
    const jobs = await prisma.jobPosting.findMany({ orderBy: { createdAt: "desc" }, include });
    return { ok: true, data: jobs.map(toView) };
  } catch (error) {
    console.error("[university] load jobs failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** One job with the graduates who saved it. */
export async function getUniversityJobDetail(jobId: string): Promise<JobDetailResult> {
  await requireUniversityCoordinator();
  try {
    const job = await prisma.jobPosting.findUnique({
      where: { id: jobId },
      include: {
        ...include,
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
    console.error("[university] load job detail failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** A university-wide job. The university coordinator is the approver, so it is approved straight away. */
export async function createUniversityJob(input: JobInput): Promise<CreateJobResult> {
  const me = await requireUniversityCoordinator();
  try {
    const university = await prisma.university.findFirst({ where: { active: true }, select: { id: true } });
    const job = await prisma.jobPosting.create({
      data: {
        ...input,
        universityId: university?.id ?? null,
        createdById: me.userId,
        approvalStatus: "APPROVED",
        reviewedById: me.userId,
        reviewedAt: new Date(),
      },
    });
    return { ok: true, id: job.id };
  } catch (error) {
    console.error("[university] create job failed", error);
    return { ok: false, message: "Failed to create job posting. Please try again." };
  }
}

export async function updateUniversityJob(id: string, data: Partial<JobInput>): Promise<UpdateJobResult> {
  return change("update", async () => {
    const { count } = await prisma.jobPosting.updateMany({ where: { id }, data });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}

export async function archiveUniversityJob(id: string): Promise<UpdateJobResult> {
  return change("archive", async () => {
    const { count } = await prisma.jobPosting.updateMany({ where: { id }, data: { active: false } });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}

export async function restoreUniversityJob(id: string): Promise<UpdateJobResult> {
  return change("restore", async () => {
    const { count } = await prisma.jobPosting.updateMany({ where: { id }, data: { active: true } });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}

export async function deleteUniversityJob(id: string): Promise<UpdateJobResult> {
  return change("delete", async (me) => {
    const { count } = await prisma.jobPosting.deleteMany({ where: { id } });
    if (count)
      await prisma.auditLog.create({
        data: { actorId: me.userId, action: "job.deleted", entity: "JobPosting", entityId: id },
      });
    return count ? { ok: true } : { ok: false, message: NOT_FOUND };
  });
}
