import "server-only";
import { requireDepartmentCoordinator } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { shortDate, surveyStatusLabel } from "@/lib/surveys/survey-status";
import { surveyWhere, window, type Page, type SurveyQuery } from "@/lib/coordinator/list-query";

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

export type SurveyStats = { total: number; notStarted: number; inProgress: number; submitted: number; closed: number };

export type SurveysManagementResult =
  | { ok: true; data: Page<DepartmentSurveyAssignment> & { stats: SurveyStats } }
  | { ok: false; message: string };

/** One page of survey assignments in the coordinator's department, plus totals for the whole department. */
export async function getDepartmentSurveys(query: SurveyQuery): Promise<SurveysManagementResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const now = new Date();
    const scope = { graduate: { departmentId: me.departmentId } };
    const count = (status?: SurveyQuery["status"]) =>
      prisma.surveyAssignment.count({ where: surveyWhere(scope, { ...query, q: undefined, status }, now) });

    const where = surveyWhere(scope, query, now);
    const [total, all, submitted, inProgress, notStarted, closed] = await Promise.all([
      prisma.surveyAssignment.count({ where }),
      count(),
      count("submitted"),
      count("in-progress"),
      count("not-started"),
      count("closed"),
    ]);
    const { page, pageCount, skip, take } = window(total, query.page, query.size);

    const rows = await prisma.surveyAssignment.findMany({
      where,
      skip,
      take,
      orderBy: [{ survey: { closesAt: "desc" } }, { graduate: { lastName: "asc" } }],
      include: {
        graduate: {
          select: { firstName: true, lastName: true, studentNumber: true, graduationYear: true, program: { select: { name: true } } },
        },
        survey: true,
      },
    });

    return {
      ok: true,
      data: {
        rows: rows.map((a) => {
          const status = surveyStatusLabel(a.status, a.survey.closesAt, now);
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
            dueLabel:
              status === "Submitted"
                ? `Submitted ${a.submittedAt ? shortDate(a.submittedAt) : ""}`.trim()
                : status === "Closed"
                  ? `Closed ${shortDate(a.survey.closesAt)}`
                  : `Closes ${shortDate(a.survey.closesAt)}`,
            progress: status === "In Progress" ? a.progressPercent : undefined,
            assignedAt: a.survey.opensAt.toISOString(),
            submittedAt: a.submittedAt?.toISOString() ?? null,
          };
        }),
        total,
        page,
        pageSize: query.size,
        pageCount,
        stats: { total: all, submitted, inProgress, notStarted, closed },
      },
    };
  } catch (error) {
    console.error("[department] load surveys failed", error);
    return { ok: false, message: "We couldn't load the surveys. Please try again in a moment." };
  }
}
