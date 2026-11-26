export type ChoiceAnswer = { value: string; detail?: string };
export type BoardExamAnswer = {
  notApplicable?: boolean;
  datePassed?: string;
  attempt?: "first-timer" | "retaker";
  times?: string;
};
export type MatrixAnswer = Record<string, string>;
/** Answers keyed by question id. Each question kind stores its own shape (see the kinds below). */
export type Answers = Record<string, unknown>;

export type ChoiceOption = {
  value: string;
  label: string;
  /** Options with the same group are shown under one heading, in order. */
  group?: string;
  /** A text box that opens when this option is picked ("please specify"). */
  detail?: { label: string; required?: boolean };
};

type QuestionBase = {
  id: string;
  /** The number printed on the paper questionnaire, so staff can compare the two. */
  number: number;
  label: string;
  hint?: string;
  optional?: boolean;
  /** Questions that do not apply to this graduate are hidden and not required. */
  showIf?: (answers: Answers) => boolean;
};

export type Question = QuestionBase &
  (
    | { kind: "text"; placeholder?: string }
    | { kind: "number"; min?: number; max?: number; placeholder?: string }
    | { kind: "longtext" }
    | { kind: "choice"; options: ChoiceOption[] }
    | { kind: "board-exam" }
    | {
        kind: "matrix";
        scale: { value: string; label: string }[];
        rows: { id: string; label: string }[];
      }
  );

export type Section = {
  id: string;
  title: string;
  description?: string;
  questions: Question[];
};
export type Questionnaire = {
  id: string;
  title: string;
  intro: string;
  sections: Section[];
};

/** Items the university already knows. They are shown, never asked again. */
export type SurveyPrefill = {
  fullName: string;
  program: string;
  graduationYear: number;
  address?: string;
};

export type SurveyLoadResult =
  | {
      ok: true;
      data: {
        title: string;
        closesLabel: string;
        prefill: SurveyPrefill;
        answers: Answers;
      };
    }
  | { ok: false; message: string };
export type SurveySaveResult = { ok: true } | { ok: false; message: string };
export type SurveySubmitResult =
  | { ok: true }
  | { ok: false; message: string; errors?: Record<string, string> };
