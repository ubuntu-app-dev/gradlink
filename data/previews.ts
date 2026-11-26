import type { GraduateRow } from "@/types/landing"

/* All preview content is sample data. */

export const dashboardPreview = {
  url: "gradlink.lyceum.edu.ph/cohorts/2026",
  label: "Illustrative GradLink dashboard: Class of 2026 employment status with a status bar and a table of graduates",
  cohort: "Class of 2026",
  subtitle: "Employment status, six months after graduation",
  nav: ["Cohorts", "Graduates", "Surveys", "Employers", "Reports"],
  kpis: [
    { label: "Employed", value: "68%" },
    { label: "Further study", value: "9%" },
    { label: "Not yet reached", value: "11%" },
  ],
  distribution: [
    { percent: 68, className: "bg-primary" },
    { percent: 12, className: "bg-primary-tint" },
    { percent: 9, className: "bg-primary-faint" },
    { percent: 11, className: "bg-border" },
  ],
  rows: [
    { name: "Maria Santos", program: "BS Information Tech", status: "Employed", updated: "2 Nov" },
    { name: "Jon Reyes", program: "BS Nursing", status: "Seeking", updated: "30 Oct" },
    { name: "Ana Cruz", program: "BS Pharmacy", status: "Further study", updated: "28 Oct" },
    { name: "Paolo Lim", program: "BS Midwifery", status: "Unknown", updated: "12 Sep" },
  ] satisfies GraduateRow[],
  chips: { verified: "Verified by department", survey: "Survey 64% submitted" },
}

export const surveyPreview = {
  title: "Tracer survey, Class of 2026",
  subtitle: "Assigned to 3 programs",
  progress: [
    { label: "Submitted", percent: 64, className: "bg-primary" },
    { label: "In progress", percent: 21, className: "bg-primary-tint" },
    { label: "Not started", percent: 15, className: "bg-border" },
  ],
}

export const timelinePreview = [
  { title: "Graduated", detail: "BS Information Tech, Mar 2026", highlight: false },
  { title: "Survey submitted", detail: "Tracer survey, Apr 2026", highlight: false },
  { title: "Employed", detail: "Junior developer, self-reported, Jun 2026", highlight: true },
  { title: "Verified", detail: "Confirmed by department, Oct 2026", highlight: true },
]

export const reportPreview = {
  title: "Employment outcomes",
  formats: "PDF · Excel · CSV",
  rows: [
    { program: "BS Information Tech", rate: 91 },
    { program: "BS Nursing", rate: 88 },
    { program: "BS Pharmacy", rate: 84 },
    { program: "BS Midwifery", rate: 79 },
  ],
}
