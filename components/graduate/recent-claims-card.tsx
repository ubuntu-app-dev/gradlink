import Link from "next/link";
import { Reveal } from "@/components/shared/reveal";
import type { Announcement } from "@/types/graduate";

const card = "rounded-2xl border bg-white p-6";

export function RecentClaimsCard({ departmentId }: { departmentId: string }) {
  // TODO: Fetch real pending claims from the database
  // For now, this is a placeholder showing the structure
  return (
    <Reveal className={card}>
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-medium tracking-tight">Pending Claims</h2>
        <Link
          href="/department/claims"
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          View all
        </Link>
      </div>
      <div className="space-y-4">
        <p className="text-center py-8 text-muted-foreground">
          No pending claims at the moment.
        </p>
      </div>
    </Reveal>
  );
}