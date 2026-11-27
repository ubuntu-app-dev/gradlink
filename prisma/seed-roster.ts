/**
 * A larger, realistic roster on top of the three hand-written sample graduates: 40 graduates per department, so the
 * coordinator screens, filters and pagination have something to work with.
 *
 * Deterministic (fixed random seed), so running the seed again produces the same people and resets their state.
 * Every roster record has a student number of the form YYYY-D###, where D is the department's digit (1–3).
 *
 * Per department:
 *   ~60% claimed, with an ACTIVE account (password = the seed password), a current employment record and a tracer survey
 *    3  waiting for the department coordinator (account PENDING_REVIEW + a pending ClaimReview)
 *   the rest imported but not claimed yet (some with an email on file): use them to try registration at /register
 */
import type { PrismaClient } from "../generated/prisma/client";

type Dept = { id: string; name: string };
type Program = { id: string; departmentId: string; name: string };

export const ROSTER_PER_DEPARTMENT = 40;
const PENDING_PER_DEPARTMENT = 3;

/* Small seeded PRNG (mulberry32), so the roster is identical on every run. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = [
  "Angelica", "Mark", "Kristine", "John Paul", "Jasmine", "Carlo", "Patricia", "Miguel", "Bea", "Rafael",
  "Camille", "Joshua", "Nicole", "Paolo", "Erika", "Christian", "Trisha", "Kevin", "Hannah", "Adrian",
  "Sofia", "Gabriel", "Danica", "Jerome", "Alyssa", "Ramon", "Lovely", "Francis", "Czarina", "Bryan",
  "Maricel", "Jericho", "Shaina", "Emmanuel", "Rica", "Vincent", "Clarisse", "Dominic", "Jessa", "Aldrin",
];
const LAST = [
  "Dela Cruz", "Garcia", "Reyes", "Ramos", "Mendoza", "Santos", "Flores", "Gonzales", "Bautista", "Villanueva",
  "Fernandez", "Aquino", "Castillo", "Rivera", "Navarro", "Torres", "Domingo", "Mercado", "Soriano", "Manalo",
  "De Guzman", "Pascual", "Salazar", "Lopez", "Tolentino", "Cabrera", "Ocampo", "Valdez", "Gutierrez", "Aguilar",
  "Rosales", "Padilla", "Fajardo", "Cortez", "Ignacio", "Rosario", "Velasco", "Dizon", "Mallari", "Galang",
];

const PROFILE: Record<string, { programs: string[]; majors: (string | null)[]; jobs: [string, string, string][] }> = {
  "College of Information and Computing Studies": {
    programs: ["BS Information Technology", "BS Computer Science", "BS Information Systems"],
    majors: [null, "Web and Mobile Development", "Data Science", "Network Administration"],
    jobs: [
      ["Software developer", "Pangasinan Digital Solutions", "it"],
      ["IT support specialist", "Northern Luzon Health System", "it"],
      ["QA engineer", "Lingayen Gulf Tech", "it"],
      ["Data analyst", "Ilocos BPO Services", "bpo"],
      ["Network technician", "Dagupan Telecom", "it"],
      ["Web developer", "Freelance", "it"],
    ],
  },
  "College of Nursing": {
    programs: ["BS Nursing"],
    majors: [null],
    jobs: [
      ["Staff nurse", "Region I Medical Center", "health"],
      ["Staff nurse", "Pangasinan Provincial Hospital", "health"],
      ["Clinical instructor", "Lyceum-Northwestern University", "education"],
      ["Company nurse", "Ilocos BPO Services", "bpo"],
      ["Registered nurse", "Saudi German Hospital", "health"],
    ],
  },
  "College of Pharmacy": {
    programs: ["BS Pharmacy", "BS Clinical Pharmacy"],
    majors: [null, "Clinical Pharmacy", "Industrial Pharmacy"],
    jobs: [
      ["Hospital pharmacist", "Region I Medical Center", "health"],
      ["Community pharmacist", "Mercury Drug", "retail"],
      ["Medical representative", "Unilab", "manufacturing"],
      ["Regulatory associate", "FDA Philippines", "government"],
      ["Pharmacy assistant", "Watsons", "retail"],
    ],
  },
};

const EMPLOYED = ["EMPLOYED_LOCAL", "EMPLOYED_LOCAL", "EMPLOYED_LOCAL", "EMPLOYED_ABROAD", "SELF_EMPLOYED"] as const;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, "");

export async function seedRoster(
  prisma: PrismaClient,
  opts: {
    departments: Dept[];
    passwordHash: string;
    /** Assign the current tracer survey to claimed roster graduates. */
    surveyId: string;
  },
) {
  const now = Date.now();
  const DAY = 86_400_000;
  const summary: { department: string; claimed: number; pending: number; unclaimed: number }[] = [];

  for (const [deptIndex, dept] of opts.departments.entries()) {
    const profile = PROFILE[dept.name];
    if (!profile) continue;
    const random = rng(1000 + deptIndex);
    const pick = <T,>(xs: readonly T[]) => xs[Math.floor(random() * xs.length)];

    const programs: Program[] = [];
    for (const name of profile.programs)
      programs.push(
        await prisma.program.upsert({
          where: { departmentId_name: { departmentId: dept.id, name } },
          create: { departmentId: dept.id, name },
          update: {},
        }),
      );

    // Clear the roster's dependent rows first, so a re-run starts from the same state.
    const digit = String(deptIndex + 1);
    const candidates = await prisma.graduate.findMany({
      where: { studentNumber: { contains: `-${digit}` } },
      select: { id: true, studentNumber: true },
    });
    const rosterIds = candidates.filter((g) => new RegExp(`^\\d{4}-${digit}\\d{3}$`).test(g.studentNumber)).map((g) => g.id);
    await prisma.surveyResponse.deleteMany({ where: { assignment: { graduateId: { in: rosterIds } } } });
    await prisma.surveyAssignment.deleteMany({ where: { graduateId: { in: rosterIds } } });
    await prisma.employmentRecord.deleteMany({ where: { graduateId: { in: rosterIds } } });
    await prisma.claimReview.deleteMany({ where: { graduateId: { in: rosterIds } } });

    let claimed = 0;
    let pending = 0;
    let unclaimed = 0;

    for (let i = 0; i < ROSTER_PER_DEPARTMENT; i++) {
      const firstName = FIRST[(i * 7 + deptIndex * 13) % FIRST.length];
      const lastName = LAST[(i * 11 + deptIndex * 5) % LAST.length];
      const graduationYear = 2019 + Math.floor(random() * 7); // 2019–2025
      const program = programs[Math.floor(random() * programs.length)];
      const studentNumber = `${graduationYear}-${deptIndex + 1}${String(i + 1).padStart(3, "0")}`;
      const email = `${slug(firstName)}.${slug(lastName)}.${deptIndex + 1}${String(i + 1).padStart(3, "0")}@gradlink.test`;
      const phone = `0917${String(1000000 + deptIndex * 100000 + i * 137).slice(-7)}`;

      // State: first 3 pending, then ~60% claimed, the rest unclaimed.
      const state: "pending" | "claimed" | "unclaimed" =
        i < PENDING_PER_DEPARTMENT ? "pending" : random() < 0.65 ? "claimed" : "unclaimed";

      const record = {
        firstName,
        lastName,
        graduationYear,
        major: pick(profile.majors),
        programId: program.id,
        departmentId: dept.id,
        // About half the unclaimed records have the registrar's email on file.
        recordEmail: state !== "unclaimed" || random() < 0.5 ? email : null,
        recordPhone: random() < 0.6 ? phone : null,
      };

      if (state === "unclaimed") {
        await prisma.graduate.upsert({
          where: { studentNumber },
          create: { studentNumber, ...record },
          update: { ...record, claimStatus: "UNCLAIMED", claimMethod: null, claimedAt: null, userId: null },
        });
        // A previous run may have made an account for this person; take it away.
        await prisma.user.deleteMany({ where: { email, role: "GRADUATE", graduate: null } });
        unclaimed++;
        continue;
      }

      const user = await prisma.user.upsert({
        where: { email },
        create: {
          email,
          passwordHash: opts.passwordHash,
          role: "GRADUATE",
          status: state === "claimed" ? "ACTIVE" : "PENDING_REVIEW",
          consentedAt: new Date(now - 90 * DAY),
          consentVersion: "2026-01",
          emailVerifiedAt: state === "claimed" ? new Date(now - 90 * DAY) : null,
        },
        update: {
          passwordHash: opts.passwordHash,
          status: state === "claimed" ? "ACTIVE" : "PENDING_REVIEW",
          sessionVersion: 0,
        },
      });
      const graduate = await prisma.graduate.upsert({
        where: { studentNumber },
        create: {
          studentNumber,
          ...record,
          userId: user.id,
          claimStatus: state === "claimed" ? "CLAIMED" : "PENDING_REVIEW",
          claimMethod: "COORDINATOR_REVIEW",
          claimedAt: state === "claimed" ? new Date(now - (30 + i) * DAY) : null,
        },
        update: {
          ...record,
          userId: user.id,
          claimStatus: state === "claimed" ? "CLAIMED" : "PENDING_REVIEW",
          claimMethod: "COORDINATOR_REVIEW",
          claimedAt: state === "claimed" ? new Date(now - (30 + i) * DAY) : null,
        },
      });

      if (state === "pending") {
        await prisma.claimReview.create({
          data: {
            graduateId: graduate.id,
            requesterId: user.id,
            evidenceNote: i % 2 === 0 ? `You can reach me at ${phone}.` : null,
            createdAt: new Date(now - (i + 1) * DAY),
          },
        });
        pending++;
        continue;
      }

      // Claimed: a current employment record for most, and the current tracer survey.
      const roll = random();
      if (roll < 0.85) {
        const employed = roll < 0.75;
        const [position, employer, industry] = pick(profile.jobs);
        await prisma.employmentRecord.create({
          data: {
            graduateId: graduate.id,
            status: employed ? pick(EMPLOYED) : random() < 0.5 ? "UNEMPLOYED_NEVER_EMPLOYED" : "UNEMPLOYED_PREVIOUSLY_EMPLOYED",
            employer: employed ? employer : null,
            position: employed ? position : null,
            employmentType: employed ? pick(["regular", "regular", "contractual", "probationary"]) : null,
            industry: employed ? industry : null,
            location: employed ? pick(["Dagupan City", "Lingayen", "San Carlos City", "Manila", "Remote"]) : null,
            dateHired: employed ? new Date(now - Math.floor(random() * 900 + 60) * DAY) : null,
            relatedToDegree: employed ? random() < 0.8 : null,
            verification: random() < 0.4 ? "VERIFIED" : "SELF_REPORTED",
            verifiedAt: null,
            isCurrent: true,
          },
        });
      }
      const s = random();
      const status = s < 0.45 ? "SUBMITTED" : s < 0.7 ? "IN_PROGRESS" : "NOT_STARTED";
      await prisma.surveyAssignment.create({
        data: {
          surveyId: opts.surveyId,
          graduateId: graduate.id,
          status,
          progressPercent: status === "SUBMITTED" ? 100 : status === "IN_PROGRESS" ? 10 * Math.ceil(random() * 8) : 0,
          submittedAt: status === "SUBMITTED" ? new Date(now - Math.floor(random() * 20 + 1) * DAY) : null,
        },
      });
      claimed++;
    }
    summary.push({ department: dept.name, claimed, pending, unclaimed });
  }
  return summary;
}
