import type { UniversityNavItem } from "@/types/graduate";

export const universityNav: UniversityNavItem[] = [
  { label: "Dashboard", href: "/university", icon: "dashboard" },
  { label: "Approvals", href: "/university/approvals", icon: "check" },
  { label: "Departments", href: "/university/departments", icon: "building" },
  { label: "Graduates", href: "/university/graduates", icon: "users" },
  { label: "Employment Reports", href: "/university/employment", icon: "briefcase" },
  { label: "Job Opportunities", href: "/university/jobs", icon: "briefcase" },
  { label: "Announcements", href: "/university/announcements", icon: "megaphone" },
  { label: "Events", href: "/university/events", icon: "calendar" },
  { label: "Analytics", href: "/university/analytics", icon: "bar-chart" },
  { label: "Account Settings", href: "/university/settings", icon: "settings" },
];
