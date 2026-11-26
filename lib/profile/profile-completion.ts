import type { GraduateProfile } from "@/types/graduate";

/** An employment record older than this is flagged as possibly outdated. */
export const EMPLOYMENT_STALE_MONTHS = 6;

export type ProfileSection = {
  id: string;
  label: string;
  /** Share of the 100% this section is worth. */
  weight: number;
  /** 0 to 1: how much of the section is filled in. */
  ratio: number;
  done: boolean;
  /** Percentage points still to gain here. */
  gain: number;
  /** Filled in by the registrar, so the graduate cannot change it. */
  locked?: boolean;
  href: string;
};

export type ProfileCompletion = {
  percent: number;
  sections: ProfileSection[];
  next: ProfileSection | null;
};

const has = (v?: string) => Boolean(v?.trim());
const share = (...checks: boolean[]) =>
  checks.filter(Boolean).length / checks.length;
const enough = (count: number, needed: number) =>
  Math.min(count, needed) / needed;

/** Weights add up to 100. Pure function: easy to test and safe to run anywhere. */
export function computeProfileCompletion(
  p: GraduateProfile,
): ProfileCompletion {
  const raw: Omit<ProfileSection, "done" | "gain">[] = [
    {
      id: "personal",
      label: "Personal information",
      weight: 20,
      ratio: share(has(p.fullName), has(p.contactNumber), has(p.email)),
      href: "/graduate/profile#personal",
    },
    {
      id: "academic",
      label: "Academic background",
      weight: 15,
      ratio: 1,
      locked: true,
      href: "/graduate/profile#academic",
    },
    {
      id: "address",
      label: "Address",
      weight: 15,
      ratio: share(has(p.address), has(p.city), has(p.province)),
      href: "/graduate/profile#address",
    },
    {
      id: "photo",
      label: "Profile picture",
      weight: 10,
      ratio: has(p.photoUrl) ? 1 : 0,
      href: "/graduate/profile#photo",
    },
    {
      id: "social",
      label: "Social links",
      weight: 10,
      ratio: enough(p.socialLinks.length, 1),
      href: "/graduate/profile#social",
    },
    {
      id: "skills",
      label: "Skills (add at least 3)",
      weight: 10,
      ratio: enough(p.skills.length, 3),
      href: "/graduate/profile#skills",
    },
    {
      id: "certifications",
      label: "Certifications",
      weight: 5,
      ratio: enough(p.certifications.length, 1),
      href: "/graduate/profile#certifications",
    },
    {
      id: "employment",
      label: "Employment information",
      weight: 15,
      ratio: p.employment ? 1 : 0,
      href: "/graduate/employment",
    },
  ];
  const sections: ProfileSection[] = raw.map((s) => ({
    ...s,
    done: s.ratio >= 1,
    gain: Math.round(s.weight * (1 - s.ratio)),
  }));
  const percent = Math.round(
    sections.reduce((sum, s) => sum + s.weight * s.ratio, 0),
  );
  const next =
    sections.filter((s) => !s.done).sort((a, b) => b.gain - a.gain)[0] ?? null;
  return { percent, sections, next };
}
