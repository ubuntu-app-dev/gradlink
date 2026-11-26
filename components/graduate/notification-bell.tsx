import Link from "next/link";
import { Bell } from "lucide-react";
import { connection } from "next/server";
import { buttonVariants } from "@/components/ui/button";
import { readUnreadCount } from "@/lib/graduate/graduate-service";
import { cn } from "@/lib/utils";

export function BellLink({ count }: { count: number }) {
  return (
    <Link
      href="/graduate/notifications"
      className={cn(
        buttonVariants({ variant: "outline", size: "icon" }),
        "relative rounded-full",
      )}
    >
      <Bell aria-hidden="true" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground"
        >
          {count}
        </span>
      )}
      <span className="sr-only">
        Notifications{count > 0 ? `, ${count} unread` : ""}
      </span>
    </Link>
  );
}

/** Reads the unread count per request, so the shell around it can stay static. */
export async function NotificationBell() {
  await connection();
  const result = await readUnreadCount();
  return <BellLink count={result.ok ? result.data : 0} />;
}
