import "server-only";
import { requireDepartmentCoordinator, type CoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { shortDate, surveyStatusLabel } from "@/lib/surveys/survey-status";

export type DepartmentSurveyAssignment = {
  id: string;
  graduateId: string;
  graduateName: string;
  studentNumber: string;
  program: string;
  graduationYear: number;
  surveyId: string;
  surveyTitle: string;
  status: "Not Started" | "In Progress" | "Submitted" | "Closed";
  dueLabel: string;
  progress?: number;
  assignedAt: string;
  submittedAt: string | null;
};

export type SurveysManagementResult =
  | { ok: true; data: DepartmentSurveyAssignment[] }
  | { ok: false; message: string };

export type SurveysStatsResult =
  | { ok: true; data: { total: number; notStarted: number; inProgress: number; submitted: number; closed: number } }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the surveys. Please try again in a moment.";

async function load(fn: (me: CoordinatorSession) => Promise<DepartmentSurveyAssignment[]>): Promise<SurveysManagementResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[department] load surveys failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

async function loadStats(fn: (me: CoordinatorSession) => Promise<{ total: number; notStarted: number; inProgress: number; submitted: number; closed: number }>): Promise<SurveysStatsResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[department] load surveys stats failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** Get all survey assignments for graduates in the signed-in department coordinator's department. */
export async function getDepartmentSurveys(): Promise<SurveysManagementResult> {
  return load(async (me) => {
    const departmentId = me.departmentId;
    if (!departmentId) {
      return [];
    }

    const now = new Date();
    const rows = await prisma.surveyAssignment.findMany({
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
        survey: true,
      },
      orderBy: { survey: { closesAt: "desc" } },
    });

    return rows.map((a) => {
      const status = surveyStatusLabel(a.status, a.survey.closesAt, now);
      const dueLabel =
        status === "Submitted"
          ? `Submitted ${a.submittedAt ? shortDate(a.submittedAt) : ""}`.trim()
          : status === "Closed"
            ? `Closed ${shortDate(a.survey.closesAt)}`
            : `Closes ${shortDate(a.survey.closesAt)}`;

      return {
        id: a.id,
        graduateId: a.graduateId,
        graduateName: `${a.graduate.firstName} ${a.graduate.lastName}`,
        studentNumber: a.graduate.studentNumber,
        program: a.graduate.program.name,
        graduationYear: a.graduate.graduationYear,
        surveyId: a.survey.id,
        surveyTitle: a.survey.title,
        status,
        dueLabel,
        progress: status === "In Progress" ? a.progressPercent : undefined,
        assignedAt: a.survey.opensAt.toISOString(),
        submittedAt: a.submittedAt?.toISOString() ?? null,
      };
    });
  });
}

/** Get summary stats for surveys in the department. */
export async function getDepartmentSurveysStats(): Promise<SurveysStatsResult> {
  return loadStats(async (me) => {
    const departmentId = me.departmentId;
    if (!departmentId) {
      return { total: 0, notStarted: 0, inProgress: 0, submitted: 0, closed: 0 };
    }

    const now = new Date();
    const rows = await prisma.surveyAssignment.findMany({
      where: {
        graduate: { departmentId },
      },
      include: {
        survey: true,
      },
    });

    let notStarted = 0;
    let inProgress = 0;
    let submitted = 0;
    let closed = 0;

    for (const a of rows) {
      const status = surveyStatusLabel(a.status, a.survey.closesAt, now);
      if (status === "Not Started") notStarted++;
      else if (status === "In Progress") inProgress++;
      else if (status === "Submitted") submitted++;
      else if (status === "Closed") closed++;
    }

    return {
      total: rows.length,
      notStarted,
      inProgress,
      submitted,
      closed,
    };
  });
}