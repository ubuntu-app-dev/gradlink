import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { cn } from "@/lib/utils";
import type {
  Announcement,
  AppNotification,
  JobPosting,
} from "@/types/graduate";

const card = "rounded-2xl border bg-white p-6";

export function NotificationsCard({
  notifications,
}: {
  notifications: AppNotification[];
}) {
  const unread = notifications.filter((n) => n.unread).length;
  return (
    <Reveal delay={100} className={card}>
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-medium tracking-tight">Notifications</h2>
        {unread > 0 && (
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
            {unread} new
          </span>
        )}
      </div>
      <ul className="m-0 list-none space-y-4 p-0">
        {notifications.map((n) => (
          <li key={n.id} className="flex gap-3 text-sm">
            <span
              aria-hidden="true"
              className={cn(
                "mt-1.5 size-2 shrink-0 rounded-full",
                n.unread ? "bg-primary" : "bg-border",
              )}
            />
            <div>
              <p className={cn(n.unread ? "font-medium" : "text-body")}>
                {n.unread && <span className="sr-only">Unread: </span>}
                {n.message}
              </p>
              <p className="mt-0.5 text-muted-foreground">{n.timeLabel}</p>
            </div>
          </li>
        ))}
      </ul>
      <Link
        href="/graduate/notifications"
        className="mt-5 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        See all notifications
      </Link>
    </Reveal>
  );
}

export function AnnouncementsCard({
  announcements,
}: {
  announcements: Announcement[];
}) {
  return (
    <Reveal delay={150} className={card}>
      <h2 className="mb-4 text-lg font-medium tracking-tight">Announcements</h2>
      <ul className="m-0 list-none divide-y p-0">
        {announcements.map((a) => (
          <li key={a.id} className="py-4 first:pt-0 last:pb-0">
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">
              {a.source} · {a.dateLabel}
            </p>
            <p className="mt-1 font-medium">{a.title}</p>
            <p className="mt-1 text-sm text-body">{a.excerpt}</p>
          </li>
        ))}
      </ul>
      <Link
        href="/graduate/announcements"
        className="mt-5 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        All announcements
      </Link>
    </Reveal>
  );
}

export function JobsCard({ jobs }: { jobs: JobPosting[] }) {
  return (
    <Reveal className={cn(card, "sm:p-8")}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-medium tracking-tight">
          Career opportunities
        </h2>
        <Link
          href="/graduate/jobs"
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Browse all jobs
        </Link>
      </div>
      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
        {jobs.map((j, i) => (
          <li key={j.id}>
            <Reveal delay={i * 120} className="h-full">
              <a
                href={j.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col rounded-xl bg-muted p-5 transition-colors hover:bg-primary-soft"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="font-medium">{j.title}</span>
                  <ArrowUpRight
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-1 text-sm text-body">{j.company}</span>
                <span className="mt-3 text-sm text-muted-foreground">
                  {j.location} · {j.industry}
                </span>
                <span className="sr-only">
                  Opens the employer&apos;s application page in a new tab
                </span>
              </a>
            </Reveal>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
