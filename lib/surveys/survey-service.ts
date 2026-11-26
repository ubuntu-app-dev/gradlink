import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { tracerQuestionnaire } from "@/data/tracer-questionnaire";
import {
  employmentColumns,
  pickEmploymentAnswers,
} from "@/lib/graduate/employment-mapping";
import { readProfile } from "@/lib/graduate/graduate-service";
import { requireGraduate, type GraduateSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type {
  Answers,
  ChoiceAnswer,
  SurveyLoadResult,
  SurveySaveResult,
  SurveySubmitResult,
} from "@/types/survey";
import { requiredProgress, validateAll } from "./survey-logic";
import { surveyStatusLabel } from "./survey-status";

/**
 * The tracer survey, saved in PostgreSQL. The id in the URL is a SurveyAssignment id, and every query also filters by the
 * signed-in graduate's id, so changing the number in the URL can never open someone else's survey.
 *
 * Saving a draft: SurveyResponse.answers (JSON) and the assignment's progress.
 * Submitting: the answers are validated again here, the assignment becomes SUBMITTED, and the graduate's current employment
 * record is brought in line with items 10 to 20 (see applyToEmployment).
 */

const FAILED =
  "We couldn't reach the survey right now. Please try again in a moment.";
const owned = (me: GraduateSession, id: string) =>
  prisma.surveyAssignment.findFirst({
    where: { id, graduateId: me.graduateId },
    include: { survey: true, response: true },
  });
const asJson = (a: Answers) => a as unknown as Prisma.InputJsonObject;

/** The reason this assignment can't be changed, or null when it is open. */
function blocked(
  a: NonNullable<Awaited<ReturnType<typeof owned>>>,
  now: Date,
): string | null {
  const status = surveyStatusLabel(a.status, a.survey.closesAt, now);
  if (status === "Submitted")
    return "You already submitted this survey. Thank you!";
  if (status === "Closed") return "This survey is closed.";
  if (a.survey.opensAt > now) return "This survey hasn't opened yet.";
  return null;
}

export async function loadTracerSurvey(
  assignmentId: string,
): Promise<SurveyLoadResult> {
  const me = await requireGraduate();
  try {
    const a = await owned(me, assignmentId);
    if (!a) return { ok: false, message: "We couldn't find that survey." };
    const reason = blocked(a, new Date());
    if (reason) return { ok: false, message: reason };
    const profile = await readProfile();
    if (!profile.ok) return profile;
    const p = profile.data;
    return {
      ok: true,
      data: {
        title: a.survey.title,
        closesLabel: `Closes ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Manila" }).format(a.survey.closesAt)}`,
        prefill: {
          fullName: p.fullName,
          program: p.program,
          graduationYear: p.graduationYear,
          address:
            [p.address, p.city, p.province].filter(Boolean).join(", ") ||
            undefined,
        },
        answers: (a.response?.answers ?? {}) as Answers,
      },
    };
  } catch (error) {
    console.error("[survey] load failed", error);
    return { ok: false, message: FAILED };
  }
}

export async function saveTracerProgress(
  assignmentId: string,
  answers: Answers,
): Promise<SurveySaveResult> {
  const me = await requireGraduate();
  try {
    const a = await owned(me, assignmentId);
    if (!a) return { ok: false, message: "We couldn't find that survey." };
    const reason = blocked(a, new Date());
    if (reason) return { ok: false, message: reason };
    await prisma.$transaction([
      prisma.surveyResponse.upsert({
        where: { assignmentId: a.id },
        create: { assignmentId: a.id, answers: asJson(answers) },
        update: { answers: asJson(answers) },
      }),
      prisma.surveyAssignment.update({
        where: { id: a.id },
        data: {
          status: "IN_PROGRESS",
          progressPercent: requiredProgress(tracerQuestionnaire, answers),
        },
      }),
    ]);
    return { ok: true };
  } catch (error) {
    console.error("[survey] save failed", error);
    return { ok: false, message: FAILED };
  }
}

export async function submitTracerSurvey(
  assignmentId: string,
  answers: Answers,
): Promise<SurveySubmitResult> {
  const me = await requireGraduate();
  try {
    const a = await owned(me, assignmentId);
    if (!a) return { ok: false, message: "We couldn't find that survey." };
    const now = new Date();
    const reason = blocked(a, now);
    if (reason) return { ok: false, message: reason };

    const errors = validateAll(tracerQuestionnaire, answers);
    if (Object.keys(errors).length > 0)
      return { ok: false, message: "Some answers need attention.", errors };

    await prisma.$transaction(async (tx) => {
      await tx.surveyResponse.upsert({
        where: { assignmentId: a.id },
        create: {
          assignmentId: a.id,
          answers: asJson(answers),
          submittedAt: now,
        },
        update: { answers: asJson(answers), submittedAt: now },
      });
      await tx.surveyAssignment.update({
        where: { id: a.id },
        data: { status: "SUBMITTED", progressPercent: 100, submittedAt: now },
      });
      await applyToEmployment(tx, me, answers, now);
      await tx.notification.create({
        data: {
          userId: me.userId,
          message: `Thank you for completing "${a.survey.title}".`,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: me.userId,
          action: "survey.submitted",
          entity: "SurveyAssignment",
          entityId: a.id,
        },
      });
    });
    return { ok: true };
  } catch (error) {
    console.error("[survey] submit failed", error);
    return { ok: false, message: FAILED };
  }
}

/**
 * Items 10 to 20 describe the graduate's employment, so the survey keeps the employment record in step with it.
 *  - Same status as the current record: fill in what the survey adds (position level, sector, time to first job, ...) and
 *    keep the employer and start date the graduate typed on the Employment page.
 *  - Different status, or no record yet: the old record becomes history and a new one starts.
 * Either way the information is the graduate's own, so it is marked self-reported, even if a coordinator had verified the old.
 * The survey doesn't ask for an employer name, so a record that starts here has none.
 */
async function applyToEmployment(
  tx: Prisma.TransactionClient,
  me: GraduateSession,
  answers: Answers,
  now: Date,
) {
  if (!(answers.q10 as ChoiceAnswer | undefined)?.value) return;
  const { answers: employment, ...columns } = employmentColumns({
    answers,
    employer: "",
    dateHired: "",
  });
  const survey = {
    timeToFirstJob: (answers.q11 as ChoiceAnswer | undefined)?.value ?? null,
    incomeRange: (answers.q19 as ChoiceAnswer | undefined)?.value ?? null,
  };
  const current = await tx.employmentRecord.findFirst({
    where: { graduateId: me.graduateId, isCurrent: true },
    orderBy: { createdAt: "desc" },
  });

  if (current && current.status === columns.status) {
    const {
      employer: _employer,
      dateHired: _dateHired,
      ...fromSurvey
    } = columns;
    const merged = {
      ...((current.answers ?? {}) as Answers),
      ...pickEmploymentAnswers(employment),
    };
    await tx.employmentRecord.update({
      where: { id: current.id },
      data: {
        ...fromSurvey,
        position: columns.position ?? current.position,
        ...survey,
        answers: asJson(merged),
        verification: "SELF_REPORTED",
        verifiedAt: null,
      },
    });
    return;
  }
  if (current)
    await tx.employmentRecord.update({
      where: { id: current.id },
      data: { isCurrent: false, endedAt: now },
    });
  await tx.employmentRecord.create({
    data: {
      graduateId: me.graduateId,
      ...columns,
      ...survey,
      answers: asJson(employment),
      isCurrent: true,
    },
  });
}
