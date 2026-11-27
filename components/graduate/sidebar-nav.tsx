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

export function SidebarNav({
  items,
  onNavigate,
}: {
  items: (GraduateNavItem | DepartmentNavItem)[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  const activeHref = items
    .filter(
      (i) =>
        pathname === i.href ||
        (i.href !== "/graduate" && pathname.startsWith(`${i.href}/`)),
    )
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav aria-label="Graduate" className="space-y-1">
      {items.map(({ label, href, icon }) => {
        const Icon = iconMap[icon];
        const active = href === activeHref;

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
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
