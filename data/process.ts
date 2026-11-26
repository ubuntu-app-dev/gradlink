import type { Step } from "@/types/landing"

export const processSection = {
  title: "From graduation list to outcome report in three steps",
  steps: [
    { title: "Import graduate records", description: "The university coordinator uploads historical records, organized by department, program and graduation year." },
    { title: "Graduates verify and update", description: "Graduates register with their student number, link to their record and report their employment. Department coordinators follow along." },
    { title: "Survey, review, report", description: "Run tracer surveys, check which records are out of date, then generate department and university reports." },
  ] satisfies Step[],
}
