import type { Metadata } from "next"
import { Suspense } from "react"
import { UniversitySettingsView } from "@/components/graduate/university-settings-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"
import { getUniversitySettingsAction } from "@/lib/university/university-actions"

export const metadata: Metadata = { title: "Account Settings | University Coordinator" }

async function SettingsContent() {
  const result = await getUniversitySettingsAction()
  return <UniversitySettingsView initialData={result} />
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsContent />
    </Suspense>
  )
}