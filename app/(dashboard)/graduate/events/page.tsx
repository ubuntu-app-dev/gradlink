import type { Metadata } from "next"
import { Suspense } from "react"
import { EventsView } from "@/components/graduate/activity-views"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Alumni events | GradLink" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventsView />
    </Suspense>
  )
}
