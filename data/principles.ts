import type { Principle } from "@/types/landing"

export const principlesSection = {
  eyebrow: "How GradLink counts",
  featured: {
    lead: "Unknown is not unemployed.",
    body: "A graduate with no recent update stays marked unknown. GradLink never counts missing information as unemployment, so every rate L-NU reports reflects what is actually known.",
  },
  others: [
    { title: "Self-reported and verified stay separate", body: "Every employment record shows who reported it, when, and whether a department has confirmed it." },
    { title: "Every office sees its own records", body: "Department coordinators work with their assigned department. The university coordinator sees all of them, and important changes are logged." },
  ] satisfies Principle[],
}
