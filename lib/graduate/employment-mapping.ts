import { findQuestion } from "@/data/tracer-questionnaire";
import { isVisible, validateQuestion } from "@/lib/surveys/survey-logic";
import type {
  EmploymentRecordView,
  GraduateEmploymentStatus,
} from "@/types/graduate";
import type { Answers, ChoiceAnswer } from "@/types/survey";

/** The employment form reuses the tracer questionnaire's own questions, so wording and options never drift. */
export const EMPLOYMENT_QUESTION_IDS = [
  "q10",
  "q16",
  "q17",
  "q18",
  "q15",
  "q20",
] as const;

const STATUS: Record<string, GraduateEmploymentStatus> = {
  "employed-local": "Employed locally",
  "employed-abroad": "Employed abroad",
  "self-employed": "Self-employed",
  "unemployed-never": "Unemployed, never employed",
  "unemployed-previously": "Unemployed, previously employed",
};
export const isEmployedValue = (v: string) =>
  ["employed-local", "employed-abroad", "self-employed"].includes(v);

export type EmploymentInput = {
  answers: Answers;
  employer: string;
  dateHired: string;
};

const choice = (a: Answers, id: string) => a[id] as ChoiceAnswer | undefined;
const optionLabel = (id: string, c?: ChoiceAnswer) => {
  const q = findQuestion(id);
  return q && q.kind === "choice" && c
    ? q.options.find((o) => o.value === c.value)?.label
    : undefined;
};

export function validateEmployment({
  answers,
  employer,
  dateHired,
}: EmploymentInput): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const id of EMPLOYMENT_QUESTION_IDS) {
    const q = findQuestion(id);
    if (!q || !isVisible(q, answers)) continue;
    const message = validateQuestion(q, answers[id]);
    if (message) errors[id] = message;
  }
  const status = choice(answers, "q10")?.value ?? "";
  if (isEmployedValue(status)) {
    if (status !== "self-employed" && !employer.trim())
      errors.employer = "Enter your employer's name";
    else if (employer.trim().length > 100)
      errors.employer = "Keep it under 100 characters";
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(dateHired))
      errors.dateHired = "Add the month you started";
    else if (
      Number(dateHired.slice(0, 4)) < 1969 ||
      Date.parse(`${dateHired}-01`) > Date.now()
    )
      errors.dateHired = "Enter a month that has already happened";
  }
  return errors;
}

export function toEmploymentRecord(
  input: EmploymentInput,
  id: string,
  nowIso: string,
): EmploymentRecordView {
  const { answers } = input;
  const status = STATUS[choice(answers, "q10")?.value ?? ""];
  const base: EmploymentRecordView = {
    id,
    status,
    updatedAt: nowIso,
    verification: "self-reported",
    current: true,
  };
  if (!isEmployedValue(choice(answers, "q10")?.value ?? "")) return base;

  const level = choice(answers, "q16");
  const nature = choice(answers, "q15");
  const type = choice(answers, "q17");
  return {
    ...base,
    employer: input.employer.trim() || undefined,
    position: level?.detail?.trim() || optionLabel("q16", level),
    positionLevel: optionLabel("q16", level),
    employmentType: type?.detail?.trim()
      ? `Other: ${type.detail.trim()}`
      : optionLabel("q17", type),
    sector: optionLabel("q18", choice(answers, "q18")),
    nature: nature
      ? `${optionLabel("q15", nature)}: ${nature.detail?.trim() ?? ""}`
      : undefined,
    alignment: optionLabel("q20", choice(answers, "q20")),
    dateHired: input.dateHired,
  };
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
/** "2025-06" becomes "Jun 2025". Pure string work, so it is safe anywhere. */
export const monthLabel = (ym?: string) =>
  ym && /^\d{4}-\d{2}$/.test(ym)
    ? `${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`
    : "";

/* ───────── database mapping ───────── */

const STATUS_ENUM = {
  "employed-local": "EMPLOYED_LOCAL",
  "employed-abroad": "EMPLOYED_ABROAD",
  "self-employed": "SELF_EMPLOYED",
  "unemployed-never": "UNEMPLOYED_NEVER_EMPLOYED",
  "unemployed-previously": "UNEMPLOYED_PREVIOUSLY_EMPLOYED",
} as const;
export type StatusEnum = (typeof STATUS_ENUM)[keyof typeof STATUS_ENUM];
const Q10_BY_ENUM = Object.fromEntries(
  Object.entries(STATUS_ENUM).map(([q, e]) => [e, q]),
) as Record<StatusEnum, string>;

/** Keeps only the employment answers, so nothing else the browser sends is stored on the record. */
export const pickEmploymentAnswers = (answers: Answers): Answers =>
  Object.fromEntries(
    Object.entries(answers).filter(([k]) =>
      (EMPLOYMENT_QUESTION_IDS as readonly string[]).includes(k),
    ),
  );

/** The columns of an EmploymentRecord for these answers. Codes go in the columns (for reports); the answers are kept too (for labels). */
export function employmentColumns(input: EmploymentInput) {
  const answers = pickEmploymentAnswers(input.answers);
  const q10 = choice(answers, "q10")?.value ?? "";
  const employed = isEmployedValue(q10);
  const level = choice(answers, "q16");
  const alignment = choice(answers, "q20")?.value;
  return {
    status: STATUS_ENUM[q10 as keyof typeof STATUS_ENUM],
    employer: employed ? input.employer.trim() || null : null,
    position: employed ? level?.detail?.trim() || null : null,
    positionLevel: employed ? (level?.value ?? null) : null,
    employmentType: employed ? (choice(answers, "q17")?.value ?? null) : null,
    industry: employed ? (choice(answers, "q15")?.value ?? null) : null,
    sector: employed ? (choice(answers, "q18")?.value ?? null) : null,
    degreeAlignment: employed ? (alignment ?? null) : null,
    relatedToDegree: employed && alignment ? alignment !== "dis-aligned" : null,
    dateHired:
      employed && /^\d{4}-\d{2}$/.test(input.dateHired)
        ? new Date(`${input.dateHired}-01T00:00:00.000Z`)
        : null,
    answers,
  };
}

type RecordRow = {
  id: string;
  status: StatusEnum;
  employer: string | null;
  dateHired: Date | null;
  endedAt: Date | null;
  answers: unknown;
  updatedAt: Date;
  verification: "SELF_REPORTED" | "VERIFIED";
  isCurrent: boolean;
};

/** A database row as the pages show it. */
export function recordToView(r: RecordRow): EmploymentRecordView {
  const month = (d: Date | null) =>
    d ? d.toISOString().slice(0, 7) : undefined;
  const stored = (
    r.answers && typeof r.answers === "object" ? r.answers : {}
  ) as Answers;
  const answers: Answers = {
    ...stored,
    q10: stored.q10 ?? { value: Q10_BY_ENUM[r.status] },
  };
  const view = toEmploymentRecord(
    {
      answers,
      employer: r.employer ?? "",
      dateHired: month(r.dateHired) ?? "",
    },
    r.id,
    r.updatedAt.toISOString(),
  );
  return {
    ...view,
    dateHired: month(r.dateHired),
    endedAt: month(r.endedAt),
    verification: r.verification === "VERIFIED" ? "verified" : "self-reported",
    current: r.isCurrent,
  };
}
