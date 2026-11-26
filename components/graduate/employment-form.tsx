"use client";

import { useState } from "react";
import Link from "next/link";
import { TextField } from "@/components/auth/text-field";
import { QuestionField } from "@/components/surveys/question-field";
import { findQuestion } from "@/data/tracer-questionnaire";
import { saveEmploymentAction } from "@/lib/graduate/graduate-actions";
import {
  isEmployedValue,
  validateEmployment,
} from "@/lib/graduate/employment-mapping";
import { isVisible } from "@/lib/surveys/survey-logic";
import type { Answers, ChoiceAnswer } from "@/types/survey";
import { SaveBar, useSave } from "./save-controls";

/** Same questions and wording as items 10 and 15 to 20 of the tracer study, so the two never disagree. */
export function EmploymentForm() {
  const [answers, setAnswers] = useState<Answers>({});
  const [employer, setEmployer] = useState("");
  const [dateHired, setDateHired] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { state, run } = useSave();

  const status = (answers.q10 as ChoiceAnswer | undefined)?.value ?? "";
  const employed = isEmployedValue(status);

  const clear = (key: string) =>
    setErrors((e) => {
      if (!e[key]) return e;
      const rest = { ...e };
      delete rest[key];
      return rest;
    });
  const setAnswer = (id: string, value: unknown) => {
    setAnswers((a) => ({ ...a, [id]: value }));
    clear(id);
  };

  const question = (id: string) => {
    const q = findQuestion(id);
    return q && isVisible(q, answers) ? (
      <QuestionField
        key={id}
        question={q}
        value={answers[id]}
        error={errors[id]}
        onChange={(v) => setAnswer(id, v)}
      />
    ) : null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = { answers, employer, dateHired };
    const errs = validateEmployment(input);
    const first = Object.keys(errs)[0];
    if (first) {
      setErrors(errs);
      setTimeout(() => {
        const el =
          document.getElementById(`q-${first}`) ??
          document.getElementById(first);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus({ preventScroll: true });
      }, 60);
      return;
    }
    setErrors({});
    const ok = await run(async () => {
      const res = await saveEmploymentAction(input);
      if (!res.ok && res.errors) setErrors(res.errors);
      return res;
    }, "Saved. Your dashboard now shows this.");
    if (ok) {
      setAnswers({});
      setEmployer("");
      setDateHired("");
    }
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-8">
      {question("q10")}
      {employed && (
        <div className="space-y-5 motion-safe:animate-rise [animation-duration:0.4s]">
          <TextField
            id="employer"
            label={
              status === "self-employed"
                ? "Business name (optional)"
                : "Employer"
            }
            value={employer}
            onChange={(e) => {
              setEmployer(e.target.value);
              clear("employer");
            }}
            error={errors.employer}
            maxLength={100}
          />
          <TextField
            id="dateHired"
            label="Month you started"
            type="month"
            value={dateHired}
            onChange={(e) => {
              setDateHired(e.target.value);
              clear("dateHired");
            }}
            error={errors.dateHired}
          />
        </div>
      )}
      {question("q16")}
      {question("q17")}
      {question("q18")}
      {question("q15")}
      {question("q20")}
      <div>
        <SaveBar state={state} label="Save employment information" />
        {state.status === "saved" && (
          <p className="mt-3 text-sm">
            <Link
              href="/graduate/employment/history"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              View your employment history
            </Link>
          </p>
        )}
      </div>
    </form>
  );
}
