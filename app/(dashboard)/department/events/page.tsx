import type { Metadata } from "next";
import { Suspense } from "react";
import { EventsManager } from "@/components/coordinator/events-manager";
import { PageSkeleton } from "@/components/graduate/page-skeleton";
import { getDepartmentEventsAction } from "@/lib/department/department-actions";

export const metadata: Metadata = { title: "Alumni events | Department Coordinator" };

async function EventsContent() {
  return <EventsManager role="department" initialData={await getDepartmentEventsAction()} />;
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventsContent />
    </Suspense>
  );
}
