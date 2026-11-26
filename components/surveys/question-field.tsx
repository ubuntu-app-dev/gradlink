"use client";

import { TextAreaField } from "@/components/auth/text-area-field";
import { TextField, inputClassName } from "@/components/auth/text-field";
import { cn } from "@/lib/utils";
import type {
  BoardExamAnswer,
  ChoiceAnswer,
  ChoiceOption,
  Question,
} from "@/types/survey";

type Props = {
  question: Question;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
};

const wrap =
  "min-w-0 rounded-2xl outline-none motion-safe:animate-rise [animation-duration:0.4s]";
const optionBox =
  "flex cursor-pointer items-start gap-3 rounded-xl border bg-white px-4 py-3 transition-colors hover:border-primary/50 has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-4 has-focus-visible:ring-primary/15";

/** Renders any question of the questionnaire. Visibility and validation live in lib/surveys/survey-logic.ts. */
export function QuestionField({ question: q, value, error, onChange }: Props) {
  const label = `${q.number}. ${q.label}`;

  if (q.kind === "text" || q.kind === "number") {
    return (
      <div id={`q-${q.id}`} tabIndex={-1} className={wrap}>
        <TextField
          label={q.optional ? `${label} (optional)` : label}
          hint={q.hint}
          placeholder={q.placeholder}
          inputMode={q.kind === "number" ? "numeric" : undefined}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          error={error}
        />
      </div>
    );
  }

  if (q.kind === "longtext") {
    return (
      <div id={`q-${q.id}`} tabIndex={-1} className={wrap}>
        <TextAreaField
          label={q.optional ? `${label} (optional)` : label}
          hint={q.hint}
          maxLength={2000}
          rows={5}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          error={error}
        />
      </div>
    );
  }

  return (
    <fieldset
      id={`q-${q.id}`}
      tabIndex={-1}
      aria-describedby={error ? `q-${q.id}-error` : undefined}
      className={cn(wrap, "space-y-3 border-0 p-0")}
    >
      <legend className="mb-1 text-sm font-medium">
        {label}
        {q.optional && (
          <span className="font-normal text-muted-foreground"> (optional)</span>
        )}
      </legend>
      {q.hint && <p className="text-sm text-muted-foreground">{q.hint}</p>}
      {q.kind === "choice" && (
        <Choice
          id={q.id}
          options={q.options}
          value={value as ChoiceAnswer | undefined}
          onChange={onChange}
        />
      )}
      {q.kind === "matrix" && (
        <Matrix
          question={q}
          value={(value ?? {}) as Record<string, string>}
          onChange={onChange}
        />
      )}
      {q.kind === "board-exam" && (
        <BoardExam
          value={(value ?? {}) as BoardExamAnswer}
          onChange={onChange}
        />
      )}
      {error && (
        <p
          id={`q-${q.id}-error`}
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}
    </fieldset>
  );
}

function Choice({
  id,
  options,
  value,
  onChange,
}: {
  id: string;
  options: ChoiceOption[];
  value?: ChoiceAnswer;
  onChange: (v: unknown) => void;
}) {
  const groups = options.reduce<{ name?: string; items: ChoiceOption[] }[]>(
    (acc, o) => {
      const last = acc[acc.length - 1];
      if (last && last.name === o.group) last.items.push(o);
      else acc.push({ name: o.group, items: [o] });
      return acc;
    },
    [],
  );

  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.name ?? "all"} className="space-y-2">
          {g.name && (
            <p className="text-sm font-semibold text-muted-foreground">
              {g.name}
            </p>
          )}
          {g.items.map((o) => {
            const selected = value?.value === o.value;
            return (
              <div key={o.value}>
                <label className={optionBox}>
                  <input
                    type="radio"
                    name={id}
                    value={o.value}
                    checked={selected}
                    onChange={() => onChange({ value: o.value })}
                    className="mt-1 size-4 shrink-0 accent-primary"
                  />
                  <span>{o.label}</span>
                </label>
                {selected && o.detail && (
                  <input
                    type="text"
                    aria-label={`${o.label}: ${o.detail.label}`}
                    placeholder={o.detail.label}
                    maxLength={100}
                    value={value?.detail ?? ""}
                    onChange={(e) =>
                      onChange({ value: o.value, detail: e.target.value })
                    }
                    className={cn(
                      inputClassName,
                      "mt-2 h-11 motion-safe:animate-rise [animation-duration:0.3s]",
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Matrix({
  question: q,
  value,
  onChange,
}: {
  question: Extract<Question, { kind: "matrix" }>;
  value: Record<string, string>;
  onChange: (v: unknown) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-muted px-4 py-3 text-sm text-body">
        {q.scale.map((s) => `${s.value} = ${s.label}`).join("  ·  ")}
      </p>
      {q.rows.map((r) => (
        <fieldset
          key={r.id}
          className="space-y-2.5 rounded-xl border bg-white p-4"
        >
          <legend className="px-1 text-sm font-medium">
            <span className="text-muted-foreground">{r.id}.</span> {r.label}
          </legend>
          <div
            className="grid gap-2"
            style={{
              gridTemplateColumns: `repeat(${q.scale.length}, minmax(0, 1fr))`,
            }}
          >
            {q.scale.map((s) => (
              <label
                key={s.value}
                className="grid cursor-pointer place-items-center rounded-lg border py-2.5 text-sm font-medium transition-colors hover:border-primary/50 has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-4 has-focus-visible:ring-primary/20"
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={`${q.id}-${r.id}`}
                  value={s.value}
                  checked={value[r.id] === s.value}
                  onChange={() => onChange({ ...value, [r.id]: s.value })}
                  aria-label={`${s.value}: ${s.label}`}
                />
                {s.value}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

function BoardExam({
  value,
  onChange,
}: {
  value: BoardExamAnswer;
  onChange: (v: unknown) => void;
}) {
  return (
    <div className="space-y-4">
      <label className="flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={!!value.notApplicable}
          onChange={(e) =>
            onChange(e.target.checked ? { notApplicable: true } : {})
          }
          className="size-5 accent-primary"
        />
        My program has no board exam
      </label>
      {!value.notApplicable && (
        <div className="space-y-4 motion-safe:animate-rise [animation-duration:0.3s]">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Date you passed</span>
            <input
              type="date"
              value={value.datePassed ?? ""}
              onChange={(e) =>
                onChange({ ...value, datePassed: e.target.value })
              }
              className={inputClassName}
            />
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["first-timer", "First timer"],
                ["retaker", "Retaker"],
              ] as const
            ).map(([v, l]) => (
              <label key={v} className={optionBox}>
                <input
                  type="radio"
                  name="board-attempt"
                  value={v}
                  checked={value.attempt === v}
                  onChange={() => onChange({ ...value, attempt: v })}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                {l}
              </label>
            ))}
          </div>
          {value.attempt === "retaker" && (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">
                How many times did you take the board?
              </span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={value.times ?? ""}
                onChange={(e) => onChange({ ...value, times: e.target.value })}
                className={inputClassName}
              />
            </label>
          )}
        </div>
      )}
    </div>
  );
}
