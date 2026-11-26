import { connection } from "next/server";
import { loadTracerSurvey } from "@/lib/surveys/survey-service";
import { TracerSurveyForm } from "./tracer-survey-form";

/**
 * Loads one graduate's survey, then hands it to the form. Per-person and request-time, so it opts out of prerendering
 * with connection() and the route wraps it in <Suspense>. The questionnaire itself is imported by the form, not passed as
 * props, because it contains functions (the skip rules).
 */
export async function TracerSurveyView({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await connection();
  const result = await loadTracerSurvey(id);

  if (!result.ok)
    return (
      <p role="status" className="rounded-2xl bg-muted p-6 text-body">
        {result.message}
      </p>
    );

  const { title, closesLabel, prefill, answers } = result.data;
  return (
    <TracerSurveyForm
      surveyId={id}
      title={title}
      closesLabel={closesLabel}
      prefill={prefill}
      initialAnswers={answers}
    />
  );
}
