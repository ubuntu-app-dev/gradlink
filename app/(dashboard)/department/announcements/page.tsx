import type { Metadata } from "next"
import { Suspense } from "react"
import { AnnouncementsManager } from "@/components/coordinator/announcements-manager"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import { getDepartmentAnnouncementsAction } from "@/lib/department/department-actions"

export const metadata: Metadata = { title: "Announcements | Department Coordinator" }

async function AnnouncementsContent() {
  return <AnnouncementsManager role="department" initialData={await getDepartmentAnnouncementsAction()} />
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnnouncementsContent />
    </Suspense>
  )
}
