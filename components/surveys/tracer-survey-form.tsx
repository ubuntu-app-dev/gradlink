"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Save } from "lucide-react";
import { FormAlert } from "@/components/auth/form-alert";
import { RegisterStepper } from "@/components/auth/register-stepper";
import { SubmitButton } from "@/components/auth/submit-button";
import { tracerQuestionnaire as qn } from "@/data/tracer-questionnaire";
import {
  saveTracerProgressAction,
  submitTracerSurveyAction,
} from "@/lib/surveys/survey-action";
import {
  isVisible,
  requiredProgress,
  validateAll,
  validateSection,
} from "@/lib/surveys/survey-logic";
import type { Answers, SurveyPrefill } from "@/types/survey";
import { QuestionField } from "./question-field";

type Props = {
  surveyId: string;
  title: string;
  closesLabel: string;
  prefill: SurveyPrefill;
  initialAnswers: Answers;
};

const last = qn.sections.length - 1;
const secondary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-foreground/70 px-6 font-medium transition-colors hover:bg-muted";

export function TracerSurveyForm({
  surveyId,
  title,
  closesLabel,
  prefill,
  initialAnswers,
}: Props) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const section = qn.sections[step];
  const progress = requiredProgress(qn, answers);

  const focusQuestion = (id: string) =>
    setTimeout(() => {
      const el = document.getElementById(`q-${id}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    }, 80);

  const setAnswer = (id: string, value: unknown) => {
    setAnswers((a) => ({ ...a, [id]: value }));
    setNotice(null);
    setErrors((e) => {
      if (!e[id]) return e;
      const rest = { ...e };
      delete rest[id];
      return rest;
    });
  };

  const showErrors = (errs: Record<string, string>) => {
    const firstId = Object.keys(errs)[0];
    setErrors(errs);
    const at = qn.sections.findIndex((s) =>
      s.questions.some((q) => errs[q.id]),
    );
    if (at >= 0) setStep(at);
    focusQuestion(firstId);
  };

  const next = () => {
    setFormError(null);
    const errs = validateSection(section, answers);
    if (Object.keys(errs).length > 0) return showErrors(errs);
    setErrors({});
    saveTracerProgressAction({ surveyId, answers }).catch(() => {}); // quiet autosave between sections
    setStep(step + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveForLater = async () => {
    setBusy(true);
    const res = await saveTracerProgressAction({ surveyId, answers });
    setBusy(false);
    setNotice(
      res.ok ? "Progress saved. You can come back any time." : res.message,
    );
  };

  const submit = async () => {
    setFormError(null);
    const errs = validateAll(qn, answers);
    if (Object.keys(errs).length > 0) return showErrors(errs);
    setBusy(true);
    const res = await submitTracerSurveyAction({ surveyId, answers });
    setBusy(false);
    if (res.ok) return setDone(true);
    if (res.errors && Object.keys(res.errors).length > 0)
      return showErrors(res.errors);
    setFormError(res.message);
  };

  if (done) {
    return (
      <div
        role="status"
        className="mx-auto max-w-xl space-y-5 rounded-2xl bg-primary-soft p-8 motion-safe:animate-rise"
      >
        <span className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h1 className="text-3xl font-medium tracking-tight">Thank you</h1>
        <p className="text-body">
          Your tracer survey was submitted. It helps L-NU understand where its
          graduates are and how to improve its programs.
        </p>
        <Link href="/graduate" className={`${secondary} bg-white`}>
          Back to my dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-8 motion-safe:animate-rise">
        <p className="mb-1 text-sm font-semibold tracking-wide text-primary uppercase">
          Tracer survey · {closesLabel}
        </p>
        <h1 className="text-3xl font-medium tracking-tight md:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-body">{qn.intro}</p>
        <div className="mt-5 flex items-center gap-3">
          <div
            className="h-2 flex-1 rounded-full bg-muted"
            role="progressbar"
            aria-label="Survey progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-sm font-medium tabular-nums">{progress}%</span>
        </div>
      </header>

      <RegisterStepper steps={qn.sections.map((s) => s.title)} current={step} />
      {formError && (
        <div className="mb-5">
          <FormAlert>{formError}</FormAlert>
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          if (step < last) next();
          else void submit();
        }}
      >
        <div
          key={step}
          className="space-y-8 motion-safe:animate-rise [animation-duration:0.5s]"
        >
          <div>
            <h2 className="text-2xl font-medium tracking-tight">
              {section.title}
            </h2>
            {section.description && (
              <p className="mt-1 text-body">{section.description}</p>
            )}
          </div>

          {step === 0 && (
            <dl className="divide-y rounded-xl bg-muted px-5 text-sm">
              <p className="py-3 text-muted-foreground">
                From your university record, so you don&apos;t need to type
                them.
              </p>
              {(
                [
                  ["Name", prefill.fullName],
                  ["Degree earned", prefill.program],
                  ["Year graduated", String(prefill.graduationYear)],
                  ["Current address", prefill.address ?? "Not added yet"],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
              <p className="py-3">
                <Link
                  href="/graduate/profile"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Something not right? Update your profile
                </Link>
              </p>
            </dl>
          )}

          {section.questions
            .filter((q) => isVisible(q, answers))
            .map((q) => (
              <QuestionField
                key={q.id}
                question={q}
                value={answers[q.id]}
                error={errors[q.id]}
                onChange={(v) => setAnswer(q.id, v)}
              />
            ))}
        </div>

        {notice && (
          <p
            role="status"
            className="mt-6 text-sm text-primary-soft-foreground"
          >
            {notice}
          </p>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={() => {
                setStep(step - 1);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              disabled={busy}
              className={secondary}
            >
              Back
            </button>
          )}
          <button
            type="button"
            onClick={saveForLater}
            disabled={busy}
            className="inline-flex h-12 items-center gap-2 px-2 text-sm font-medium text-primary underline-offset-4 hover:underline disabled:opacity-60"
          >
            <Save className="size-4" aria-hidden="true" /> Save and finish later
          </button>
          <div className="ml-auto min-w-40 flex-1 sm:flex-none">
            <SubmitButton
              pending={busy}
              pendingLabel={step < last ? "Saving…" : "Submitting…"}
            >
              {step < last ? "Continue" : "Submit survey"}
            </SubmitButton>
          </div>
        </div>
      </form>
    </div>
  );
}
