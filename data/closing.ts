import { siteConfig } from "@/config/site"
import type { Cta } from "@/types/landing"

export const closing = {
  title: `Where are ${siteConfig.short}'s graduates now? Find out in ${siteConfig.name}.`,
  motto: siteConfig.motto,
  primaryCta: { label: "Sign in", href: "/login" } satisfies Cta,
  secondaryCta: { label: "Graduate registration", href: "/register" } satisfies Cta,
}
