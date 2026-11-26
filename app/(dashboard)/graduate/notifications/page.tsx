import type { Metadata } from "next"
import { Suspense } from "react"
import { NotificationsView } from "@/components/graduate/activity-views"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Notifications | GradLink" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NotificationsView />
    </Suspense>
  )
}
