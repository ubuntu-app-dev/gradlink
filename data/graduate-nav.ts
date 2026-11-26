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
} from "lucide-react";
import type { GraduateNavItem } from "@/types/graduate";

export const graduateNav: GraduateNavItem[] = [
  { label: "My Dashboard", href: "/graduate", icon: "dashboard" },
  { label: "My Profile", href: "/graduate/profile", icon: "user" },
  {
    label: "Employment Information",
    href: "/graduate/employment",
    icon: "briefcase",
  },
  {
    label: "Employment History",
    href: "/graduate/employment/history",
    icon: "history",
  },
  { label: "Tracer Surveys", href: "/graduate/surveys", icon: "clipboard" },
  { label: "Job Opportunities", href: "/graduate/jobs", icon: "building" },
  {
    label: "Announcements",
    href: "/graduate/announcements",
    icon: "megaphone",
  },
  { label: "Alumni Events", href: "/graduate/events", icon: "calendar" },
  { label: "Notifications", href: "/graduate/notifications", icon: "bell" },
  { label: "Account Settings", href: "/graduate/settings", icon: "settings" },
];
