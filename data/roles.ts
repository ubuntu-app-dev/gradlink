import type { Role } from "@/types/landing"

export const rolesSection = {
  title: "A dashboard for each role",
  note: "Each role only sees the records its permissions allow.",
  roles: [
    {
      id: "graduate",
      name: "Graduates",
      description: "A self-service portal where graduates keep their own record current.",
      features: ["Update employment status and history", "Answer tracer surveys and save progress", "See announcements and job opportunities"],
      cta: "Graduate sign in",
      href: "/login",
      url: "gradlink.lyceum.edu.ph/me",
      label: "Illustrative graduate dashboard navigation",
      navigation: ["My Dashboard", "My Profile", "Employment Information", "Employment History", "Tracer Surveys", "Job Opportunities", "Announcements", "Alumni Events"],
    },
    {
      id: "department",
      name: "Department coordinators",
      description: "Everything for the graduates of one assigned department.",
      features: ["Manage graduate records and imports", "Create tracer surveys and monitor responses", "Department reports in PDF, Excel and CSV"],
      cta: "Coordinator sign in",
      href: "/login",
      url: "gradlink.lyceum.edu.ph/department",
      label: "Illustrative department coordinator dashboard navigation",
      navigation: ["Dashboard", "Graduate Management", "Employment Monitoring", "Tracer Surveys", "Reports and Analytics", "Alumni Management", "Announcements"],
    },
    {
      id: "university",
      name: "University coordinator",
      description: "Oversight of every department, survey and report across L-NU.",
      features: ["University-wide dashboard and analytics", "Manage departments, programs and coordinators", "Consolidated reports and audit logs"],
      cta: "Administrator sign in",
      href: "/login",
      url: "gradlink.lyceum.edu.ph/university",
      label: "Illustrative university coordinator dashboard navigation",
      navigation: ["University Dashboard", "Department Management", "Program Management", "Graduate Management", "University Tracer Surveys", "University Analytics", "Consolidated Reports", "Audit Logs", "System Settings"],
    },
  ] satisfies Role[],
}
