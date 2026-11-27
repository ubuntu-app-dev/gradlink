import type { Metadata } from "next"
import { Suspense } from "react"
import { AnnouncementsManager } from "@/components/coordinator/announcements-manager"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import { getUniversityAnnouncementsAction } from "@/lib/university/university-actions"

export const metadata: Metadata = { title: "Announcements | University Coordinator" }

async function AnnouncementsContent() {
  return <AnnouncementsManager role="university" initialData={await getUniversityAnnouncementsAction()} />
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnnouncementsContent />
    </Suspense>
  )
}
