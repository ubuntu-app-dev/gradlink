"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { GraduateNavItem, DepartmentNavItem, NavIconKey } from "@/types/graduate";

import {
  Bell,
  Briefcase,
  CalendarDays,
  ClipboardList,
  History,
  LayoutDashboard,
  Megaphone,
  Settings,
  UserRound,
  Building2,
  Users,
  FileText,
  BarChart2,
  ShieldCheck,
} from "lucide-react";

const iconMap: Record<NavIconKey, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  user: UserRound,
  briefcase: Briefcase,
  history: History,
  clipboard: ClipboardList,
  building: Building2,
  megaphone: Megaphone,
  calendar: CalendarDays,
  bell: Bell,
  settings: Settings,
  users: Users,
  "file-text": FileText,
  "bar-chart": BarChart2,
  check: ShieldCheck,
};

/**
 * The portal's main navigation. `badges` maps an href to a count shown beside it (pending claims, approvals),
 * so coordinators see what's waiting from any page.
 */
export function SidebarNav({
  items,
  onNavigate,
  label = "Main",
  badges,
}: {
  items: (GraduateNavItem | DepartmentNavItem)[];
  onNavigate?: () => void;
  label?: string;
  badges?: Record<string, number>;
}) {
  const pathname = usePathname();
  // The root of each portal (/graduate, /department, /university) is active only on its own page.
  const roots = new Set(items.map((i) => i.href).filter((h) => h.split("/").length === 2));

  const activeHref = items
    .filter((i) => pathname === i.href || (!roots.has(i.href) && pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav aria-label={label} className="space-y-1">
      {items.map(({ label, href, icon }) => {
        const Icon = iconMap[icon];
        const active = href === activeHref;
        const count = badges?.[href] ?? 0;

        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors",
              active
                ? "bg-primary-soft text-primary-soft-foreground"
                : "text-body hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon
              className={cn("size-[18px]", active && "text-primary")}
              aria-hidden="true"
            />
            <span className="flex-1">{label}</span>
            {count > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground tabular-nums">
                {count > 99 ? "99+" : count}
                <span className="sr-only"> waiting</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
