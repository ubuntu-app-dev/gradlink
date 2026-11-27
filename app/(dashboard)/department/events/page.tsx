import { Suspense } from "react";
import { EventsManagementClient } from "@/components/graduate/department-events-view";
import { PageSkeleton } from "@/components/graduate/page-skeleton";
import { getDepartmentEventsAction } from "@/lib/department/department-actions";

async function EventsContent() {
  const result = await getDepartmentEventsAction();
  return <EventsManagementClient initialData={result} />;
}

export default function DepartmentEventsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventsContent />
    </Suspense>
  );
}