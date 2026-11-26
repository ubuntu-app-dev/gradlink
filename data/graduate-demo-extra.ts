import type {
  Announcement,
  AppNotification,
  EmploymentRecordView,
  GraduateEvent,
  JobPosting,
  NotificationPrefs,
} from "@/types/graduate";

/* More sample data for the pages behind the sidebar. Everything here is a placeholder. */

const history: EmploymentRecordView[] = [
  {
    id: "h1",
    status: "Employed locally",
    employer: "Sample Tech Inc.",
    position: "Junior developer",
    positionLevel: "Rank and file",
    employmentType: "Regular or permanent",
    sector: "Private sector",
    nature: "Services: Software",
    alignment:
      "Properly employed for my degree earned and competencies possessed",
    dateHired: "2025-06",
    updatedAt: "2026-04-02",
    verification: "self-reported",
    current: true,
  },
  {
    id: "h2",
    status: "Employed locally",
    employer: "Sample Retail Co.",
    position: "Sales associate",
    positionLevel: "Rank and file",
    employmentType: "Contractual",
    sector: "Private sector",
    nature: "Services: Retail",
    alignment: "Dis-aligned to my degree",
    dateHired: "2023-08",
    endedAt: "2025-05",
    updatedAt: "2025-05-20",
    verification: "verified",
    current: false,
  },
  {
    id: "h3",
    status: "Unemployed, never employed",
    endedAt: "2023-07",
    updatedAt: "2023-07-15",
    verification: "self-reported",
    current: false,
  },
];

const announcements: Announcement[] = [
  {
    id: "a3",
    title: "Updated Privacy Notice for graduates",
    source: "University",
    dateLabel: "2 Nov",
    excerpt: "We explain what GradLink collects, why, and how long it is kept.",
  },
  {
    id: "a4",
    title: "Career fair for the Class of 2026",
    source: "Department",
    dateLabel: "28 Oct",
    excerpt:
      "Sample employers will hold short interviews on campus. Bring a printed resume.",
  },
  {
    id: "a5",
    title: "Graduate records update drive",
    source: "University",
    dateLabel: "15 Oct",
    excerpt:
      "Please check that your contact details are current so we can reach you.",
  },
];

const notifications: AppNotification[] = [
  {
    id: "n4",
    message: "Your department posted a new announcement.",
    timeLabel: "3 weeks ago",
    unread: false,
  },
  {
    id: "n5",
    message: "A new job opening matches your program.",
    timeLabel: "1 month ago",
    unread: false,
  },
  {
    id: "n6",
    message: "Reminder: your profile is not complete yet.",
    timeLabel: "1 month ago",
    unread: false,
  },
];

const jobs: JobPosting[] = [
  {
    id: "j4",
    title: "IT Support Specialist",
    company: "Sample Company D",
    location: "Dagupan City",
    industry: "IT",
    applyUrl: "#",
    postedLabel: "2 days ago",
  },
  {
    id: "j5",
    title: "Staff Nurse",
    company: "Sample Hospital E",
    location: "Pangasinan",
    industry: "Healthcare",
    applyUrl: "#",
    postedLabel: "3 days ago",
  },
  {
    id: "j6",
    title: "Medical Technologist",
    company: "Sample Laboratory F",
    location: "Dagupan City",
    industry: "Healthcare",
    applyUrl: "#",
    postedLabel: "1 week ago",
  },
  {
    id: "j7",
    title: "Pharmacy Assistant",
    company: "Sample Pharmacy G",
    location: "Pangasinan",
    industry: "Healthcare",
    applyUrl: "#",
    postedLabel: "1 week ago",
  },
  {
    id: "j8",
    title: "Customer Support Representative",
    company: "Sample BPO H",
    location: "Remote",
    industry: "Business",
    applyUrl: "#",
    postedLabel: "2 weeks ago",
  },
];

const events: GraduateEvent[] = [
  {
    id: "e1",
    title: "Alumni Homecoming",
    dateLabel: "Sat, 12 Dec",
    timeLabel: "3:00 PM",
    venue: "University grounds",
    description: "A reunion for all batches, with a short program and dinner.",
    registered: false,
  },
  {
    id: "e2",
    title: "Resume and Interview Workshop",
    dateLabel: "Fri, 5 Dec",
    timeLabel: "1:00 PM",
    venue: "Online",
    description: "Practical tips from invited employers. Bring your questions.",
    registered: true,
  },
  {
    id: "e3",
    title: "Career Fair 2026",
    dateLabel: "Wed, 17 Dec",
    timeLabel: "9:00 AM",
    venue: "Gymnasium",
    description: "Meet sample employers and leave your resume.",
    registered: false,
  },
  {
    id: "e4",
    title: "Batch 2023 Get-together",
    dateLabel: "Sun, 21 Dec",
    timeLabel: "5:00 PM",
    venue: "To be announced",
    description: "An informal gathering for the Class of 2023.",
    registered: false,
  },
];

const prefs: NotificationPrefs = {
  surveys: true,
  announcements: true,
  jobs: false,
  events: true,
};

export const extra = {
  history,
  announcements,
  notifications,
  jobs,
  events,
  prefs,
};
