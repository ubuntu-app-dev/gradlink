import type { Metadata } from "next"
import { Suspense } from "react"
import { AnnouncementsView } from "@/components/graduate/activity-views"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Announcements | GradLink" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnnouncementsView />
    </Suspense>
  )
}
