/**
 * Creates three dummy graduates (with accounts you can sign in to) and the sample data around them:
 * departments, programs, tracer surveys, announcements, jobs, events and notifications.
 *
 *   npx prisma db seed
 *
 * Safe to run again: it resets these three graduates (profile, employment, surveys, saved jobs, event registrations,
 * notifications) to the state below, so it's also the way to start a test over. It never touches other users.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import type { Prisma } from "../generated/prisma/client";
import { tracerQuestionnaire } from "../data/tracer-questionnaire";
import { employmentColumns } from "../lib/graduate/employment-mapping";
import { requiredProgress, validateAll } from "../lib/surveys/survey-logic";
import { ROSTER_PER_DEPARTMENT, seedRoster } from "./seed-roster";

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString)
  throw new Error("Set DIRECT_URL or DATABASE_URL in .env.local first.");
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const PASSWORD = "Demo1234";
const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY);
const ahead = (days: number) => new Date(Date.now() + days * DAY);
/** `days` from now at `hour` o'clock Philippine time. */
const at = (days: number, hour: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour - 8, 0, 0, 0);
  return d;
};
const json = (v: unknown) => v as Prisma.InputJsonObject;

// A small cropped JPEG, the same kind the profile page stores.
const PHOTO =
  "data:image/jpeg;base64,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";

const choice = (value: string, detail?: string) => ({
  value,
  ...(detail ? { detail } : {}),
});
const rate = (ids: string, value: string) =>
  Object.fromEntries(ids.split("").map((id) => [id, value]));

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);

  /* ── the university, its departments and programs ── */
  const university = await prisma.university.upsert({
    where: { name: "Lyceum-Northwestern University" },
    create: { name: "Lyceum-Northwestern University" },
    update: {},
  });
  const dept = (name: string) =>
    prisma.department.upsert({
      where: { name },
      create: { name, universityId: university.id },
      update: { universityId: university.id },
    });
  const prog = (departmentId: string, name: string) =>
    prisma.program.upsert({
      where: { departmentId_name: { departmentId, name } },
      create: { departmentId, name },
      update: {},
    });
  const [cics, nursing, pharmacy] = await Promise.all([
    dept("College of Information and Computing Studies"),
    dept("College of Nursing"),
    dept("College of Pharmacy"),
  ]);
  const [bsit, bsn, bsp] = await Promise.all([
    prog(cics.id, "BS Information Technology"),
    prog(nursing.id, "BS Nursing"),
    prog(pharmacy.id, "BS Pharmacy"),
  ]);

  /* ── the three graduates ── */
  const people = [
    {
      key: "maria",
      email: "maria.santos@gradlink.test",
      firstName: "Maria",
      lastName: "Santos",
      studentNumber: "2023-0001",
      graduationYear: 2023,
      major: "Web and Mobile Development",
      dept: cics,
      program: bsit,
    },
    {
      key: "jon",
      email: "jon.reyes@gradlink.test",
      firstName: "Jon",
      lastName: "Reyes",
      studentNumber: "2024-0002",
      graduationYear: 2024,
      major: null,
      dept: nursing,
      program: bsn,
    },
    {
      key: "ana",
      email: "ana.cruz@gradlink.test",
      firstName: "Ana",
      lastName: "Cruz",
      studentNumber: "2022-0003",
      graduationYear: 2022,
      major: "Clinical Pharmacy",
      dept: pharmacy,
      program: bsp,
    },
  ];
  const grads: Record<string, { userId: string; graduateId: string }> = {};

  /* ── department coordinators ── */
  const coordinators = [
    {
      key: "coord_cics",
      email: "coord.cics@gradlink.test",
      firstName: "CICS",
      lastName: "Coordinator",
      dept: cics,
    },
    {
      key: "coord_nursing",
      email: "coord.nursing@gradlink.test",
      firstName: "Nursing",
      lastName: "Coordinator",
      dept: nursing,
    },
    {
      key: "coord_pharmacy",
      email: "coord.pharmacy@gradlink.test",
      firstName: "Pharmacy",
      lastName: "Coordinator",
      dept: pharmacy,
    },
  ];

  const coordUsers: Record<string, string> = {};
  for (const c of coordinators) {
    const user = await prisma.user.upsert({
      where: { email: c.email },
      create: {
        email: c.email,
        passwordHash,
        role: "DEPARTMENT_COORDINATOR",
        status: "ACTIVE",
        emailVerifiedAt: ago(60),
        consentedAt: ago(60),
        consentVersion: "2026-11",
        departmentId: c.dept.id,
      },
      update: {
        passwordHash,
        role: "DEPARTMENT_COORDINATOR",
        status: "ACTIVE",
        sessionVersion: 0,
        departmentId: c.dept.id,
      },
    });
    coordUsers[c.key] = user.id;
  }

  /* ── university coordinator (single) ── */
  const uniCoord = await prisma.user.upsert({
    where: { email: "coord.university@gradlink.test" },
    create: {
      email: "coord.university@gradlink.test",
      passwordHash,
      role: "UNIVERSITY_COORDINATOR",
      status: "ACTIVE",
      emailVerifiedAt: ago(60),
      consentedAt: ago(60),
      consentVersion: "2026-11",
    },
    update: {
      passwordHash,
      role: "UNIVERSITY_COORDINATOR",
      status: "ACTIVE",
      sessionVersion: 0,
    },
  });

  for (const p of people) {
    const user = await prisma.user.upsert({
      where: { email: p.email },
      create: {
        email: p.email,
        passwordHash,
        role: "GRADUATE",
        status: "ACTIVE",
        emailVerifiedAt: ago(60),
        consentedAt: ago(60),
        consentVersion: "2026-11",
      },
      update: {
        passwordHash,
        role: "GRADUATE",
        status: "ACTIVE",
        sessionVersion: 0,
      },
    });
    const claim = {
      claimStatus: "CLAIMED",
      claimMethod: "CODE_EMAIL",
      claimedAt: ago(60),
      userId: user.id,
    } as const;
    const base = {
      firstName: p.firstName,
      lastName: p.lastName,
      graduationYear: p.graduationYear,
      major: p.major,
      programId: p.program.id,
      departmentId: p.dept.id,
      recordEmail: p.email,
    };
    const graduate = await prisma.graduate.upsert({
      where: { studentNumber: p.studentNumber },
      create: { studentNumber: p.studentNumber, ...base, ...claim },
      update: { ...base, ...claim },
    });
    grads[p.key] = { userId: user.id, graduateId: graduate.id };
  }
  const ids = Object.values(grads).map((g) => g.graduateId);
  const userIds = Object.values(grads).map((g) => g.userId);

  /* ── profiles: Maria ~67%, Jon low, Ana 100% ── */
  const profiles = {
    maria: {
      contactNumber: "0917 000 0001",
      address: null,
      city: null,
      province: null,
      photoDataUrl: null,
      socialLinks: ["https://linkedin.com/in/maria-santos-sample"],
      skills: ["React", "SQL"],
      certifications: [] as string[],
    },
    jon: {
      contactNumber: null,
      address: null,
      city: null,
      province: null,
      photoDataUrl: null,
      socialLinks: [] as string[],
      skills: [] as string[],
      certifications: [] as string[],
    },
    ana: {
      contactNumber: "0917 000 0003",
      address: "12 Sample Street",
      city: "Dagupan City",
      province: "Pangasinan",
      photoDataUrl: PHOTO,
      socialLinks: [
        "https://linkedin.com/in/ana-cruz-sample",
        "https://facebook.com/ana.cruz.sample",
      ],
      skills: [
        "Dispensing",
        "Inventory control",
        "Patient counselling",
        "Excel",
      ],
      certifications: [
        "PRC licensed pharmacist, 2022",
        "Basic Life Support, 2024",
      ],
    },
  } as const;
  for (const key of Object.keys(profiles) as (keyof typeof profiles)[]) {
    const { graduateId } = grads[key];
    const p = profiles[key];
    const data = {
      ...p,
      socialLinks: [...p.socialLinks],
      skills: [...p.skills],
      certifications: [...p.certifications],
    };
    await prisma.graduateProfile.upsert({
      where: { graduateId },
      create: { graduateId, ...data },
      update: data,
    });
  }

  /* ── employment: Maria (stale, self-reported, with history), Jon (none = unknown), Ana (verified) ── */
  await prisma.employmentRecord.deleteMany({
    where: { graduateId: { in: ids } },
  });
  const record = (
    graduateId: string,
    o: {
      answers: Record<string, unknown>;
      employer: string;
      dateHired: string;
      current: boolean;
      endedAt?: Date;
      verified?: boolean;
      createdAt: Date;
      updatedAt: Date;
    },
  ) => {
    const { answers, ...columns } = employmentColumns({
      answers: o.answers,
      employer: o.employer,
      dateHired: o.dateHired,
    });
    return prisma.employmentRecord.create({
      data: {
        graduateId,
        ...columns,
        answers: json(answers),
        isCurrent: o.current,
        endedAt: o.endedAt,
        verification: o.verified ? "VERIFIED" : "SELF_REPORTED",
        verifiedAt: o.verified ? ago(30) : null,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
      },
    });
  };
  await record(grads.maria.graduateId, {
    answers: {
      q10: choice("employed-local"),
      q16: choice("rank-and-file", "Sales associate"),
      q17: choice("contractual"),
      q18: choice("private"),
      q15: choice("services", "Retail"),
      q20: choice("dis-aligned"),
    },
    employer: "Sample Retail Co.",
    dateHired: "2023-08",
    current: false,
    endedAt: new Date("2025-05-31T00:00:00Z"),
    verified: true,
    createdAt: ago(700),
    updatedAt: ago(540),
  });
  await record(grads.maria.graduateId, {
    answers: {
      q10: choice("employed-local"),
      q16: choice("rank-and-file", "Junior developer"),
      q17: choice("regular"),
      q18: choice("private"),
      q15: choice("services", "Software"),
      q20: choice("properly-employed"),
    },
    employer: "Sample Tech Inc.",
    dateHired: "2025-06",
    current: true,
    createdAt: ago(240),
    updatedAt: ago(235), // over 6 months old, so the dashboard asks her to confirm it
  });
  await record(grads.ana.graduateId, {
    answers: {
      q10: choice("employed-local"),
      q16: choice("supervisory", "Staff pharmacist"),
      q17: choice("regular"),
      q18: choice("private"),
      q15: choice("services", "Healthcare"),
      q20: choice("properly-employed"),
    },
    employer: "Sample Pharmacy Group",
    dateHired: "2023-01",
    current: true,
    verified: true,
    createdAt: ago(300),
    updatedAt: ago(40),
  });

  /* ── surveys ── */
  const survey = (id: string, title: string, opensAt: Date, closesAt: Date) =>
    prisma.survey.upsert({
      where: { id },
      create: { id, title, opensAt, closesAt },
      update: { title, opensAt, closesAt },
    });
  const s2026 = await survey(
    "seed-survey-2026",
    "Graduate Tracer Survey 2026",
    ago(30),
    ahead(14),
  );
  const s2025 = await survey(
    "seed-survey-2025",
    "Graduate Tracer Survey 2025",
    ago(400),
    ago(300),
  );

  await prisma.surveyResponse.deleteMany({
    where: { assignment: { graduateId: { in: ids } } },
  });
  const assign = (
    surveyId: string,
    graduateId: string,
    status: "NOT_STARTED" | "IN_PROGRESS" | "SUBMITTED",
    progressPercent: number,
    submittedAt: Date | null,
  ) =>
    prisma.surveyAssignment.upsert({
      where: { surveyId_graduateId: { surveyId, graduateId } },
      create: { surveyId, graduateId, status, progressPercent, submittedAt },
      update: { status, progressPercent, submittedAt },
    });

  const partial = {
    q2: "25",
    q3: choice("female"),
    q5: choice("single"),
    q8: { notApplicable: true },
    q9: choice("higher-program"),
  };
  const full = {
    ...{
      q2: "27",
      q3: choice("female"),
      q5: choice("single"),
      q8: { datePassed: "2022-11-20", attempt: "first-timer" },
      q9: choice("parents"),
    },
    q10: choice("employed-local"),
    q11: choice("6m"),
    q13: "5",
    q14: "2 years and 10 months",
    q15: choice("services", "Healthcare"),
    q16: choice("supervisory", "Staff pharmacist"),
    q17: choice("regular"),
    q18: choice("private"),
    q19: choice("20000-24999"),
    q20: choice("properly-employed"),
    q21: rate("abcdef", "4"),
    q22: rate("abcdefghijkl", "3"),
    q23: "More hands-on laboratory hours and an earlier start on licensure review.",
  };
  const problems = validateAll(tracerQuestionnaire, full);
  if (Object.keys(problems).length > 0)
    throw new Error(
      `The sample survey answers are invalid: ${JSON.stringify(problems)}`,
    );

  const mariaAssignment = await assign(
    s2026.id,
    grads.maria.graduateId,
    "IN_PROGRESS",
    requiredProgress(tracerQuestionnaire, partial),
    null,
  );
  await prisma.surveyResponse.create({
    data: { assignmentId: mariaAssignment.id, answers: json(partial) },
  });
  await assign(s2025.id, grads.maria.graduateId, "SUBMITTED", 100, ago(320));
  await assign(s2026.id, grads.jon.graduateId, "NOT_STARTED", 0, null);
  await assign(s2025.id, grads.jon.graduateId, "NOT_STARTED", 0, null); // closed and never answered
  const anaAssignment = await assign(
    s2026.id,
    grads.ana.graduateId,
    "SUBMITTED",
    100,
    ago(5),
  );
  await prisma.surveyResponse.create({
    data: {
      assignmentId: anaAssignment.id,
      answers: json(full),
      submittedAt: ago(5),
    },
  });

  /* ── announcements ── */
  const announcements = [
    {
      id: "seed-ann-1",
      title: "Alumni Homecoming registration is open",
      body: "Reserve your seat before the end of the month. Every batch is invited, and your guests are welcome.",
      scope: "UNIVERSITY",
      departmentId: null,
      publishedAt: ago(2),
    },
    {
      id: "seed-ann-2",
      title: "Updated Privacy Notice for graduates",
      body: "We explain what GradLink collects, why, and how long it is kept. Please read it the next time you sign in.",
      scope: "UNIVERSITY",
      departmentId: null,
      publishedAt: ago(9),
    },
    {
      id: "seed-ann-3",
      title: "Graduate records update drive",
      body: "Please check that your contact details are current so the university can reach you about events and surveys.",
      scope: "UNIVERSITY",
      departmentId: null,
      publishedAt: ago(20),
    },
    {
      id: "seed-ann-4",
      title: "IT career fair for the Class of 2026",
      body: "Sample employers will hold short interviews on campus. Bring a printed resume and your portfolio link.",
      scope: "DEPARTMENT",
      departmentId: cics.id,
      publishedAt: ago(4),
    },
    {
      id: "seed-ann-5",
      title: "Nursing licensure review schedule",
      body: "Review sessions for the next licensure exam begin next month. Register with your department.",
      scope: "DEPARTMENT",
      departmentId: nursing.id,
      publishedAt: ago(6),
    },
  ] as const;
  for (const a of announcements)
    await prisma.announcement.upsert({
      where: { id: a.id },
      create: { ...a },
      update: { ...a },
    });

  /* ── jobs ── */
  const jobs = [
    {
      id: "seed-job-1",
      title: "Junior Web Developer",
      company: "Sample Company A",
      location: "Dagupan City",
      industry: "IT",
      postedAt: ago(2),
    },
    {
      id: "seed-job-2",
      title: "Systems Support Associate",
      company: "Sample Company B",
      location: "Remote",
      industry: "IT",
      postedAt: ago(3),
    },
    {
      id: "seed-job-3",
      title: "Staff Nurse",
      company: "Sample Hospital C",
      location: "Pangasinan",
      industry: "Healthcare",
      postedAt: ago(4),
    },
    {
      id: "seed-job-4",
      title: "Medical Technologist",
      company: "Sample Laboratory D",
      location: "Dagupan City",
      industry: "Healthcare",
      postedAt: ago(7),
    },
    {
      id: "seed-job-5",
      title: "Pharmacy Assistant",
      company: "Sample Pharmacy E",
      location: "Pangasinan",
      industry: "Healthcare",
      postedAt: ago(8),
    },
    {
      id: "seed-job-6",
      title: "Data Entry Analyst",
      company: "Sample Company F",
      location: "Pangasinan",
      industry: "Business",
      postedAt: ago(10),
    },
    {
      id: "seed-job-7",
      title: "Customer Support Representative",
      company: "Sample BPO G",
      location: "Remote",
      industry: "Business",
      postedAt: ago(14),
    },
    {
      id: "seed-job-8",
      title: "IT Instructor",
      company: "Sample School H",
      location: "Dagupan City",
      industry: "Education",
      postedAt: ago(16),
    },
  ];
  for (const j of jobs)
    await prisma.jobPosting.upsert({
      where: { id: j.id },
      create: { ...j, applyUrl: "https://example.com/apply", active: true },
      update: { ...j, applyUrl: "https://example.com/apply", active: true },
    });
  await prisma.savedJob.deleteMany({ where: { graduateId: { in: ids } } });
  await prisma.savedJob.create({
    data: { graduateId: grads.maria.graduateId, jobId: "seed-job-1" },
  });

  /* ── events (always in the future, so they stay open when you re-run this) ── */
  const events = [
    {
      id: "seed-event-1",
      title: "Alumni Homecoming",
      startsAt: at(21, 15),
      venue: "University grounds",
      description:
        "A reunion for all batches, with a short program and dinner.",
    },
    {
      id: "seed-event-2",
      title: "Resume and Interview Workshop",
      startsAt: at(9, 13),
      venue: "Online",
      description:
        "Practical tips from invited employers. Bring your questions.",
    },
    {
      id: "seed-event-3",
      title: "Career Fair 2026",
      startsAt: at(28, 9),
      venue: "Gymnasium",
      description: "Meet sample employers and leave your resume.",
    },
    {
      id: "seed-event-4",
      title: "Batch 2023 Get-together",
      startsAt: at(35, 17),
      venue: "To be announced",
      description: "An informal gathering for the Class of 2023.",
    },
  ];
  for (const e of events)
    await prisma.alumniEvent.upsert({
      where: { id: e.id },
      create: e,
      update: e,
    });
  await prisma.eventRegistration.deleteMany({
    where: { graduateId: { in: ids } },
  });
  await prisma.eventRegistration.createMany({
    data: [
      { graduateId: grads.maria.graduateId, eventId: "seed-event-2" },
      { graduateId: grads.ana.graduateId, eventId: "seed-event-1" },
    ],
  });

  /* ── notifications, preferences, and a clean sign-in throttle ── */
  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.notification.createMany({
    data: [
      {
        userId: grads.maria.userId,
        message:
          "Your tracer survey is 40% complete. Finish it before it closes.",
        createdAt: ago(0.1),
      },
      {
        userId: grads.maria.userId,
        message: "Please confirm your employment information is still correct.",
        createdAt: ago(1),
      },
      {
        userId: grads.maria.userId,
        message: "Welcome to GradLink. Your account is now active.",
        createdAt: ago(14),
        readAt: ago(13),
      },
      {
        userId: grads.jon.userId,
        message: "A tracer survey is waiting for you.",
        createdAt: ago(2),
      },
      {
        userId: grads.jon.userId,
        message: "Welcome to GradLink. Your account is now active.",
        createdAt: ago(20),
        readAt: ago(19),
      },
      {
        userId: grads.ana.userId,
        message: "Thank you for completing the Graduate Tracer Survey 2026.",
        createdAt: ago(5),
        readAt: ago(5),
      },
    ],
  });
  for (const { userId } of Object.values(grads))
    await prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId },
      update: { surveys: true, announcements: true, jobs: false, events: true },
    });
  await prisma.auditLog.deleteMany({
    where: {
      action: "login.failed",
      entityId: { in: people.map((p) => p.email) },
    },
  });

  /* ── a larger roster: 40 graduates per department ── */
  const roster = await seedRoster(prisma, {
    departments: [cics, nursing, pharmacy],
    passwordHash,
    surveyId: s2026.id,
  });

  console.log(`\nRoster: ${ROSTER_PER_DEPARTMENT} graduates per department (student numbers YYYY-D###, emails first.last.D###@gradlink.test):`);
  for (const r of roster)
    console.log(`  ${r.department.padEnd(46)} ${r.claimed} claimed · ${r.pending} waiting for approval · ${r.unclaimed} not claimed yet`);
  console.log(
    "\nSeeded 3 graduates + 3 department coordinators + 1 university coordinator. Sign in at /login with password " + PASSWORD + "\n",
  );
  for (const p of people)
    console.log(
      `  ${p.email.padEnd(38)} ${p.firstName} ${p.lastName}, ${p.program.name}, ${p.graduationYear}`,
    );
  console.log("");
  console.log("  Department Coordinators:");
  console.log(`  ${"coord.cics@gradlink.test".padEnd(38)} CICS Coordinator, College of Information and Computing Studies`);
  console.log(`  ${"coord.nursing@gradlink.test".padEnd(38)} Nursing Coordinator, College of Nursing`);
  console.log(`  ${"coord.pharmacy@gradlink.test".padEnd(38)} Pharmacy Coordinator, College of Pharmacy`);
  console.log("");
  console.log("  University Coordinator:");
  console.log(`  ${"coord.university@gradlink.test".padEnd(38)} University Coordinator`);
  console.log("");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
