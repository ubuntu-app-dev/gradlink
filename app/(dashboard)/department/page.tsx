import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/graduate/page-skeleton";
import { DepartmentDashboard } from "@/components/graduate/department-dashboard";

export const metadata: Metadata = { title: "Dashboard | Department Coordinator | GradLink" };

export default function DepartmentDashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DepartmentDashboard />
    </Suspense>
  );
}