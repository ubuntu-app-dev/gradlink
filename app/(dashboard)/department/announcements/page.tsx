import type { Metadata } from "next"
import { Suspense } from "react"
import { AnnouncementsManagementClient } from "@/components/graduate/department-announcements-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import { getDepartmentAnnouncementsAction } from "@/lib/department/department-actions"

export const metadata: Metadata = { title: "Announcements | Department Coordinator" }

async function AnnouncementsContent() {
  const result = await getDepartmentAnnouncementsAction()
  return <AnnouncementsManagementClient initialData={result} />
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnnouncementsContent />
    </Suspense>
  )
}