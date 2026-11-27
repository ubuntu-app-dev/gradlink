import { Suspense } from "react";
import { UniversityEventsManagementClient } from "@/components/graduate/university-events-view";
import { PageSkeleton } from "@/components/graduate/page-skeleton";
import { getUniversityEventsAction } from "@/lib/university/university-actions";

async function EventsContent() {
  const result = await getUniversityEventsAction();
  return <UniversityEventsManagementClient initialData={result} />;
}

export default function UniversityEventsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventsContent />
    </Suspense>
  );
}