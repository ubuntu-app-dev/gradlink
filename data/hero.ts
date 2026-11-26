import { siteConfig } from "@/config/site"
import type { Cta, Stat } from "@/types/landing"

export const hero = {
  eyebrow: siteConfig.institution,
  title: `Know where every ${siteConfig.short} graduate lands.`,
  description: `${siteConfig.name} keeps graduate records, tracer surveys and employment monitoring in one place, from the registrar's masterlist to every department's reports.`,
  primaryCta: { label: "Sign in", href: "/login" } satisfies Cta,
  secondaryCta: { label: "Graduate registration", href: "/register" } satisfies Cta,
  caption: "For graduates, department alumni coordinators and the university alumni coordinator.",
  previewNote: "Illustration with sample data. Names and figures are placeholders.",
} as const

export const heroStats: Stat[] = [
  { value: 3, label: "role-based dashboards" },
  { value: 6, label: "employment statuses tracked" },
  { value: 12, label: "department report types" },
]
