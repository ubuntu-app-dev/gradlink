import type { Feature } from "@/types/landing"

export const featuresSection = {
  title: "One place for every graduate's outcome",
  items: [
    {
      title: "Graduates keep their own record current",
      description:
        "Graduates verify their account against your preloaded records, then update their employment status, employer and job history themselves. Every change keeps its date.",
      url: "gradlink.app/me/employment",
      label: "Graduate employment history panel",
      preview: "timeline",
    },
    {
      title: "Tracer surveys from template to response rate",
      description:
        "Build a survey or start from a template, assign it to graduation batches or programs, and watch completion by department. Graduates can save progress and come back.",
      url: "gradlink.app/surveys",
      label: "Survey progress panel",
      preview: "survey",
    },
    {
      title: "Reports for accreditation and program review",
      description:
        "Department coordinators see their own numbers. The university coordinator compares every department. Export to PDF, Excel or CSV.",
      url: "gradlink.app/reports",
      label: "Employment outcomes report panel",
      preview: "report",
    },
  ] satisfies Feature[],
}
