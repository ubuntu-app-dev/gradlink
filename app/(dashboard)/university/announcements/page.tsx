import type { Metadata } from "next"
import { Suspense } from "react"
import { UniversityAnnouncementsManagementClient } from "@/components/graduate/university-announcements-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import { getUniversityAnnouncementsAction } from "@/lib/university/university-actions"

export const metadata: Metadata = { title: "Announcements | University Coordinator" }

async function AnnouncementsContent() {
  const result = await getUniversityAnnouncementsAction()
  return <UniversityAnnouncementsManagementClient initialData={result} />
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnnouncementsContent />
    </Suspense>
  )
}