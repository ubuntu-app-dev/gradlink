export type NavIconKey =
  | "dashboard"
  | "check"
  | "user"
  | "briefcase"
  | "history"
  | "clipboard"
  | "building"
  | "megaphone"
  | "calendar"
  | "bell"
  | "settings"
  | "users"
  | "file-text"
  | "bar-chart";

export type GraduateNavItem = {
  label: string;
  href: string;
  icon: NavIconKey;
};

export type DepartmentNavItem = {
  label: string;
  href: string;
  icon: NavIconKey;
};

export type UniversityNavItem = {
  label: string;
  href: string;
  icon: NavIconKey;
};

/** The statuses of item 10 of the tracer questionnaire. No record at all means "unknown", which is not unemployment. */
export type GraduateEmploymentStatus =
  | "Employed locally"
  | "Employed abroad"
  | "Self-employed"
  | "Unemployed, never employed"
  | "Unemployed, previously employed";

export type EmploymentSnapshot = {
  status: GraduateEmploymentStatus;
  employer?: string;
  position?: string;
  /** ISO date of the last update, used to flag outdated information. */
  updatedAt: string;
  verification: "self-reported" | "verified";
};

export type GraduateProfile = {
  fullName: string;
  email: string;
  contactNumber?: string;
  /** From the registrar's record. The graduate cannot edit these. */
  program: string;
  major?: string;
  graduationYear: number;
  address?: string;
  city?: string;
  province?: string;
  photoUrl?: string;
  socialLinks: string[];
  skills: string[];
  certifications: string[];
  employment: EmploymentSnapshot | null;
};

export type SurveyStatus =
  | "Not Started"
  | "In Progress"
  | "Submitted"
  | "Closed";
export type SurveyAssignment = {
  id: string;
  title: string;
  dueLabel: string;
  status: SurveyStatus;
  progress?: number;
};

export type Announcement = {
  id: string;
  title: string;
  source: "University" | "Department";
  dateLabel: string;
  excerpt: string;
};
export type AppNotification = {
  id: string;
  message: string;
  timeLabel: string;
  unread: boolean;
};
export type JobPosting = {
  id: string;
  title: string;
  company: string;
  location: string;
  industry: string;
  applyUrl: string;
  postedLabel?: string;
  saved?: boolean;
};

export type GraduateDashboardData = {
  profile: GraduateProfile;
  surveys: SurveyAssignment[];
  announcements: Announcement[];
  notifications: AppNotification[];
  jobs: JobPosting[];
};

/** One job or status in the graduate's employment history. The current one has current = true. */
export type EmploymentRecordView = {
  id: string;
  status: GraduateEmploymentStatus;
  employer?: string;
  position?: string;
  positionLevel?: string;
  employmentType?: string;
  sector?: string;
  nature?: string;
  alignment?: string;
  /** YYYY-MM */
  dateHired?: string;
  /** YYYY-MM, set when a newer record replaces this one. */
  endedAt?: string;
  updatedAt: string;
  verification: "self-reported" | "verified";
  current: boolean;
};

export type GraduateEvent = {
  id: string;
  title: string;
  dateLabel: string;
  timeLabel: string;
  venue: string;
  description: string;
  registered: boolean;
};
export type NotificationPrefs = {
  surveys: boolean;
  announcements: boolean;
  jobs: boolean;
  events: boolean;
};

export type GraduateActionResult =
  | { ok: true; message?: string }
  | { ok: false; message: string; errors?: Record<string, string> };

/** Everything the demo store keeps for the one demo graduate. */
export type DepartmentDashboardStats = {
  pendingClaims: number;
  activeGraduates: number;
  totalGraduates: number;
  submittedSurveys: number;
  totalSurveys: number;
  responseRate: number;
  /** This department's jobs and announcements waiting for the university coordinator. */
  postsAwaitingApproval: number;
  /** …and the ones sent back with a reason. */
  postsRejected: number;
};

export type DepartmentDashboardData = {
  departmentName: string;
  stats: DepartmentDashboardStats;
  waitingClaims: { id: string; fullName: string; program: string; graduationYear: number; submittedAt: string }[];
  recentAnnouncements: Announcement[];
};

export type GraduateState = {
  profile: GraduateProfile;
  history: EmploymentRecordView[];
  surveys: SurveyAssignment[];
  announcements: Announcement[];
  notifications: AppNotification[];
  jobs: JobPosting[];
  events: GraduateEvent[];
  prefs: NotificationPrefs;
};
