import type { Metadata } from "next";
import { Suspense } from "react";
import { EventsManager } from "@/components/coordinator/events-manager";
import { PageSkeleton } from "@/components/graduate/page-skeleton";
import { getUniversityEventsAction } from "@/lib/university/university-actions";

export const metadata: Metadata = { title: "Alumni events | University Coordinator" };

async function EventsContent() {
  return <EventsManager role="university" initialData={await getUniversityEventsAction()} />;
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventsContent />
    </Suspense>
  );
}
