import type { Metadata } from "next";
import { PendingClaimsView } from "@/components/claims/pending-claims-view";

export const metadata: Metadata = { title: "Pending claims | GradLink" };

export default function PendingClaimsPage() {
  return <PendingClaimsView />;
}
