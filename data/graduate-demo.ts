import type { GraduateDashboardData } from "@/types/graduate";

/* Sample data for previewing the dashboard. Names, employers and jobs are placeholders. */
export const demoDashboard: GraduateDashboardData = {
  profile: {
    fullName: "Maria Santos",
    email: "maria.santos@example.com",
    contactNumber: "0917 000 0000",
    program: "BS Information Tech",
    major: "Web and Mobile Development",
    graduationYear: 2023,
    socialLinks: ["linkedin.com/in/maria-sample"],
    skills: ["React", "SQL"],
    certifications: [],
    employment: {
      status: "Employed locally",
      employer: "Sample Tech Inc.",
      position: "Junior developer",
      updatedAt: "2026-04-02",
      verification: "self-reported",
    },
  },
  surveys: [
    {
      id: "s1",
      title: "Graduate Tracer Survey 2026",
      dueLabel: "Closes 30 Nov",
      status: "In Progress",
      progress: 60,
    },
    {
      id: "s2",
      title: "Curriculum Feedback",
      dueLabel: "Closes 15 Dec",
      status: "Not Started",
    },
    {
      id: "s3",
      title: "Graduate Tracer Survey 2025",
      dueLabel: "Closed 31 Dec 2025",
      status: "Submitted",
    },
  ],
  announcements: [
    {
      id: "a1",
      title: "Alumni Homecoming registration is open",
      source: "University",
      dateLabel: "12 Nov",
      excerpt: "Reserve your seat before the end of the month.",
    },
    {
      id: "a2",
      title: "Tracer survey reminder",
      source: "Department",
      dateLabel: "8 Nov",
      excerpt:
        "Your department needs your response to complete this year's report.",
    },
  ],
  notifications: [
    {
      id: "n1",
      message: "Your tracer survey is 60% complete. Finish it before 30 Nov.",
      timeLabel: "2 hours ago",
      unread: true,
    },
    {
      id: "n2",
      message: "Please confirm your employment information is still correct.",
      timeLabel: "Yesterday",
      unread: true,
    },
    {
      id: "n3",
      message: "Welcome to GradLink. Your account is now active.",
      timeLabel: "2 weeks ago",
      unread: false,
    },
  ],
  jobs: [
    {
      id: "j1",
      title: "Junior Web Developer",
      company: "Sample Company A",
      location: "Dagupan City",
      industry: "IT",
      applyUrl: "#",
    },
    {
      id: "j2",
      title: "Systems Support Associate",
      company: "Sample Company B",
      location: "Remote",
      industry: "IT",
      applyUrl: "#",
    },
    {
      id: "j3",
      title: "Data Entry Analyst",
      company: "Sample Company C",
      location: "Pangasinan",
      industry: "Business",
      applyUrl: "#",
    },
  ],
};
