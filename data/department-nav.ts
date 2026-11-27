import type { DepartmentNavItem } from "@/types/graduate";

export const departmentNav: DepartmentNavItem[] = [
  { label: "Dashboard", href: "/department", icon: "dashboard" },
  { label: "Graduates", href: "/department/graduates", icon: "users" },
  { label: "Pending Claims", href: "/department/claims", icon: "file-text" },
  { label: "Employment Reports", href: "/department/employment", icon: "briefcase" },
  { label: "Tracer Surveys", href: "/department/surveys", icon: "clipboard" },
  { label: "Alumni Events", href: "/department/events", icon: "calendar" },
  { label: "Job Opportunities", href: "/department/jobs", icon: "briefcase" },
  { label: "Announcements", href: "/department/announcements", icon: "megaphone" },
  { label: "Analytics", href: "/department/analytics", icon: "bar-chart" },
  { label: "Account Settings", href: "/department/settings", icon: "settings" },
];