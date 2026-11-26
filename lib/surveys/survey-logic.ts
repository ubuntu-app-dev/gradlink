import type {
  Answers,
  BoardExamAnswer,
  ChoiceAnswer,
  Question,
  Questionnaire,
  Section,
} from "@/types/survey";

export const isVisible = (q: Question, a: Answers) =>
  q.showIf ? q.showIf(a) : true;

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Returns an error message, or null when the answer is fine. Hidden questions are never validated. */
export function validateQuestion(q: Question, v: unknown): string | null {
  const required = !q.optional;
  switch (q.kind) {
    case "text": {
      const s = text(v);
      if (!s) return required ? "This question needs an answer" : null;
      return s.length > 200 ? "Keep it under 200 characters" : null;
    }
    case "longtext": {
      const s = text(v);
      if (!s) return required ? "This question needs an answer" : null;
      return s.length > 2000 ? "Keep it under 2,000 characters" : null;
    }
    case "number": {
      const s = text(v);
      if (!s) return required ? "This question needs an answer" : null;
      if (!/^\d+$/.test(s)) return "Enter a whole number";
      const n = Number(s);
      if ((q.min != null && n < q.min) || (q.max != null && n > q.max))
        return `Enter a number from ${q.min ?? 0} to ${q.max ?? 999}`;
      return null;
    }
    case "choice": {
      const c = v as ChoiceAnswer | undefined;
      if (!c?.value) return required ? "Choose one" : null;
      const option = q.options.find((o) => o.value === c.value);
      if (!option) return "Choose one of the options";
      if (option.detail?.required && !text(c.detail))
        return `${option.detail.label}, please`;
      if (text(c.detail).length > 100) return "Keep it under 100 characters";
      return null;
    }
    case "matrix": {
      const m = (v ?? {}) as Record<string, string>;
      const missing = q.rows.filter(
        (r) => !q.scale.some((s) => s.value === m[r.id]),
      ).length;
      return missing > 0 ? `Rate every item (${missing} left)` : null;
    }
    case "board-exam": {
      const b = (v ?? {}) as BoardExamAnswer;
      if (b.notApplicable) return null;
      if (!b.datePassed || !/^\d{4}-\d{2}-\d{2}$/.test(b.datePassed))
        return "Add the date you passed, or tick that there is no board exam";
      const t = Date.parse(b.datePassed);
      if (Number.isNaN(t) || new Date(t).getFullYear() < 1969 || t > Date.now())
        return "Enter a valid date";
      if (!b.attempt) return "Say whether you were a first timer or a retaker";
      if (
        b.attempt === "retaker" &&
        (!/^\d+$/.test(text(b.times)) || Number(b.times) < 2)
      )
        return "Enter how many times you took the board (2 or more)";
      return null;
    }
  }
}

export function validateSection(
  section: Section,
  a: Answers,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const q of section.questions) {
    if (!isVisible(q, a)) continue;
    const message = validateQuestion(q, a[q.id]);
    if (message) errors[q.id] = message;
  }
  return errors;
}

export function validateAll(
  qn: Questionnaire,
  a: Answers,
): Record<string, string> {
  return qn.sections.reduce<Record<string, string>>(
    (all, s) => ({ ...all, ...validateSection(s, a) }),
    {},
  );
}

/** Share of the required questions that apply to this graduate and are already answered. */
export function requiredProgress(qn: Questionnaire, a: Answers): number {
  const required = qn.sections
    .flatMap((s) => s.questions)
    .filter((q) => !q.optional && isVisible(q, a));
  if (required.length === 0) return 100;
  const done = required.filter(
    (q) => validateQuestion(q, a[q.id]) === null,
  ).length;
  return Math.round((done / required.length) * 100);
}

/** Drops anything that is not a known question id, so the browser cannot store arbitrary keys. */
export function sanitizeAnswers(qn: Questionnaire, a: Answers): Answers {
  const ids = new Set(qn.sections.flatMap((s) => s.questions.map((q) => q.id)));
  return Object.fromEntries(Object.entries(a).filter(([key]) => ids.has(key)));
}
