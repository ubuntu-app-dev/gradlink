import { siteConfig } from "@/config/site";

export type AuthPanelKey = "login" | "register" | "staff";

/** Copy for the burgundy panel beside each form. */
export const authPanels: Record<
  AuthPanelKey,
  { eyebrow: string; headline: string; points: string[] }
> = {
  login: {
    eyebrow: "Graduate portal",
    headline: `Welcome back, ${siteConfig.short} graduate.`,
    points: [
      "Keep your employment status current",
      "Answer tracer surveys at your own pace",
      "See announcements and job opportunities",
    ],
  },
  register: {
    eyebrow: "Graduate registration",
    headline: `Claim your ${siteConfig.short} graduate record.`,
    points: [
      "Your record is already here, added by the university",
      "We confirm it's really you, by a code or by your coordinator",
      "Consent first, and access only by role",
    ],
  },
  staff: {
    eyebrow: "Coordinator access",
    headline: "Coordinator sign in.",
    points: [
      "Department coordinators: your department's graduates, surveys and reports",
      "University coordinator: every department, analytics and audit logs",
      "Accounts are created by the university coordinator",
    ],
  },
};
