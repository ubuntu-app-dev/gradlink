import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/graduate/page-skeleton";
import { PendingClaimsView } from "@/components/claims/pending-claims-view";

export const metadata: Metadata = { title: "Pending claims | Department Coordinator | GradLink" };

export default function PendingClaimsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PendingClaimsView />
    </Suspense>
  );
}
