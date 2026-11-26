import type { Metadata } from "next";
import { Suspense } from "react";
import { TracerSurveyView } from "@/components/surveys/tracer-survey-view";

export const metadata: Metadata = { title: "Tracer survey | GradLink" };

export default function TracerSurveyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          aria-label="Loading the survey"
          className="mx-auto h-96 max-w-2xl animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"
        />
      }
    >
      <TracerSurveyView params={params} />
    </Suspense>
  );
}
