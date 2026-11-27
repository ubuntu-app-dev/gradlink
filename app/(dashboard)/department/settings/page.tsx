import type { Metadata } from "next"
import { Suspense } from "react"
import { SettingsView } from "@/components/graduate/department-settings-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Settings | Department Coordinator" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsView />
    </Suspense>
  )
}