export type NavLink = { label: string; href: string };
export type Cta = NavLink;
export type Stat = { value: number; suffix?: string; label: string };

export type EmploymentStatus =
  | "Employed"
  | "Seeking"
  | "Further study"
  | "Unknown";
export type GraduateRow = {
  name: string;
  program: string;
  status: EmploymentStatus;
  updated: string;
};

export type PreviewKey = "timeline" | "survey" | "report";
export type Feature = {
  title: string;
  description: string;
  url: string;
  label: string;
  preview: PreviewKey;
};

export type Step = { title: string; description: string };
export type Principle = { title: string; body: string };
export type Role = {
  id: string;
  name: string;
  description: string;
  features: string[];
  cta: string;
  href: string;
  url: string;
  label: string;
  /** Sidebar items of that role's dashboard. */
  navigation: string[];
};
export type FaqItem = { question: string; answer: string };

export type FooterColumn = { title: string; links: NavLink[] };
export type IconComponent = React.ComponentType<{ className?: string }>;
export type SocialLink = { label: string; href: string; icon: IconComponent };
