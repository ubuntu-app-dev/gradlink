import type { Metadata } from "next";
import { Suspense } from "react";
import { SurveysView } from "@/components/graduate/activity-views";
import { PageSkeleton } from "@/components/graduate/page-skeleton";

export const metadata: Metadata = { title: "Tracer surveys | GradLink" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SurveysView />
    </Suspense>
  );
}
