"use server";

import { z } from "zod";
import { tracerQuestionnaire } from "@/data/tracer-questionnaire";
import type { SurveySaveResult, SurveySubmitResult } from "@/types/survey";
import { sanitizeAnswers } from "./survey-logic";
import * as service from "./survey-service";

/* Server actions re-check everything: the browser's checks are a convenience, never the protection. */

const input = z.object({
  surveyId: z.string().min(1).max(100),
  answers: z.record(z.string(), z.unknown()),
});
const MAX_BYTES = 30_000;
const bad = {
  ok: false as const,
  message: "We couldn't read your answers. Please try again.",
};

export async function saveTracerProgressAction(
  raw: unknown,
): Promise<SurveySaveResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success || JSON.stringify(parsed.data.answers).length > MAX_BYTES)
    return bad;
  return service.saveTracerProgress(
    parsed.data.surveyId,
    sanitizeAnswers(tracerQuestionnaire, parsed.data.answers),
  );
}

export async function submitTracerSurveyAction(
  raw: unknown,
): Promise<SurveySubmitResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success || JSON.stringify(parsed.data.answers).length > MAX_BYTES)
    return bad;
  return service.submitTracerSurvey(
    parsed.data.surveyId,
    sanitizeAnswers(tracerQuestionnaire, parsed.data.answers),
  );
}
