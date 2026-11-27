import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/graduate/page-skeleton";
import { UniversityDashboard } from "@/components/graduate/university-dashboard";

export const metadata: Metadata = { title: "Dashboard | University Coordinator | GradLink" };

export default function UniversityDashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UniversityDashboard />
    </Suspense>
  );
}