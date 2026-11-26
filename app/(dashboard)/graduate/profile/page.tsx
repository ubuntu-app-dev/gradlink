import type { Metadata } from "next"
import { Suspense } from "react"
import { ProfileView } from "@/components/graduate/profile-view"
import { PageSkeleton } from "@/components/graduate/page-skeleton"

export const metadata: Metadata = { title: "My profile | GradLink" }

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileView />
    </Suspense>
  )
}
