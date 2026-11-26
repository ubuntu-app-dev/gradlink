import Link from "next/link";
import { AlertTriangle, BadgeCheck, Briefcase } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { formatAgo, monthsSince } from "@/lib/format/relative-time";
import { EMPLOYMENT_STALE_MONTHS } from "@/lib/profile/profile-completion";
import { cn } from "@/lib/utils";
import type { EmploymentSnapshot } from "@/types/graduate";

const link =
  "inline-flex h-11 items-center rounded-full border border-foreground/70 px-5 text-sm font-medium transition-colors hover:bg-muted";

/** `now` comes from the caller, so this stays a pure render of what it is given. */
export function EmploymentCard({
  employment,
  now,
}: {
  employment: EmploymentSnapshot | null;
  now: number;
}) {
  if (!employment) {
    return (
      <Reveal delay={100} className="rounded-2xl border bg-white p-6 sm:p-8">
        <h2 className="mb-2 text-xl font-medium tracking-tight">
          Employment status
        </h2>
        <p className="mb-5 text-body">
          You haven&apos;t told us where you are now. It takes a minute, and
          it&apos;s the most useful thing you can add.
        </p>
        <Link
          href="/graduate/employment"
          className={cn(
            link,
            "border-transparent bg-primary text-primary-foreground hover:bg-primary/90",
          )}
        >
          Add employment status
        </Link>
      </Reveal>
    );
  }

  const stale =
    monthsSince(employment.updatedAt, now) >= EMPLOYMENT_STALE_MONTHS;
  const positive = !employment.status.startsWith("Unemployed");

  return (
    <Reveal delay={100} className="rounded-2xl border bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-xl font-medium tracking-tight">
          Employment status
        </h2>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-sm font-medium",
            positive
              ? "bg-primary text-primary-foreground"
              : "bg-primary-soft text-primary-soft-foreground",
          )}
        >
          {employment.status}
        </span>
      </div>

      {(employment.position || employment.employer) && (
        <p className="mt-4 flex items-center gap-3 text-lg">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
            <Briefcase className="size-5" aria-hidden="true" />
          </span>
          <span>
            <b className="font-semibold">{employment.position}</b>
            {employment.employer && (
              <span className="text-body"> at {employment.employer}</span>
            )}
          </span>
        </p>
      )}

      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <BadgeCheck
            className={cn(
              "size-4",
              employment.verification === "verified"
                ? "text-primary"
                : "text-muted-foreground/60",
            )}
            aria-hidden="true"
          />
          {employment.verification === "verified"
            ? "Verified by your department"
            : "Self-reported"}
        </span>
        <span>Updated {formatAgo(employment.updatedAt, now)}</span>
      </p>

      {stale && (
        <p
          role="status"
          className="mt-5 flex gap-3 rounded-xl bg-primary-soft p-4 text-sm text-primary-soft-foreground"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          This was last updated over {EMPLOYMENT_STALE_MONTHS} months ago. Is it
          still correct?
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href="/graduate/employment"
          className={cn(
            link,
            stale &&
              "border-transparent bg-primary text-primary-foreground hover:bg-primary/90",
          )}
        >
          {stale ? "Review and update" : "Update employment"}
        </Link>
        <Link href="/graduate/employment/history" className={link}>
          View history
        </Link>
      </div>
    </Reveal>
  );
}
