import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/graduate/dashboard-skeleton";
import { GraduateDashboard } from "@/components/graduate/graduate-dashboard";

export const metadata: Metadata = { title: "My dashboard | GradLink" };

export default function GraduateDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <GraduateDashboard />
    </Suspense>
  );
}
