import type { Metadata } from "next"
import { Suspense } from "react"
import { SettingsView } from "@/components/graduate/settings-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "Account settings | GradLink" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsView />
    </Suspense>
  )
}
