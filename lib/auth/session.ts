import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

/**
 * Sign-in sessions: a signed, httpOnly cookie that holds only the user id and a version number. Nothing else is
 * trusted from it: every request loads the user from the database and checks the role, the status and the version.
 * Raising User.sessionVersion (done when the password changes) signs the user out everywhere else.
 */
const COOKIE = "gradlink_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32)
    throw new Error(
      "SESSION_SECRET must be a random string of at least 32 characters (see .env.example).",
    );
  return new TextEncoder().encode(secret);
}

export async function createSession(user: {
  id: string;
  role: string;
  sessionVersion: number;
}) {
  const token = await new SignJWT({ role: user.role, sv: user.sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secretKey());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

async function readToken() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    return (await jwtVerify(token, secretKey(), { algorithms: ["HS256"] }))
      .payload;
  } catch {
    return null;
  }
}

export type GraduateSession = {
  userId: string;
  graduateId: string;
  departmentId: string;
  email: string;
};

/**
 * The gate for every graduate page and action. No valid session, wrong role, an account that isn't ACTIVE, or a stale
 * session version: the visitor is sent to /login. Every query after this uses the ids returned here, never ids from the browser.
 */
export const requireGraduate = cache(async (): Promise<GraduateSession> => {
  const payload = await readToken();
  if (!payload?.sub) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      sessionVersion: true,
      graduate: { select: { id: true, departmentId: true } },
    },
  });
  if (
    !user ||
    user.role !== "GRADUATE" ||
    user.status !== "ACTIVE" ||
    !user.graduate ||
    user.sessionVersion !== payload.sv
  )
    redirect("/login");
  return {
    userId: user.id,
    graduateId: user.graduate.id,
    departmentId: user.graduate.departmentId,
    email: user.email,
  };
});

/** Session for department/university coordinators. */
export type CoordinatorSession = {
  userId: string;
  departmentId: string | null; // null for university coordinators
  email: string;
  role: "DEPARTMENT_COORDINATOR" | "UNIVERSITY_COORDINATOR";
  /** Still on the temporary password the university coordinator issued. */
  mustChangePassword: boolean;
};

/**
 * The gate for every coordinator page and action.
 * Validates the session, role, status, and session version.
 * Redirects to /coordinator/login if invalid.
 */
export const requireCoordinator = cache(
  async (): Promise<CoordinatorSession> => {
    const payload = await readToken();
    if (!payload?.sub) redirect("/coordinator/login");
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        sessionVersion: true,
        departmentId: true,
        mustChangePassword: true,
      },
    });
    if (
      !user ||
      (user.role !== "DEPARTMENT_COORDINATOR" &&
        user.role !== "UNIVERSITY_COORDINATOR") ||
      user.status !== "ACTIVE" ||
      user.sessionVersion !== payload.sv
    )
      redirect("/coordinator/login");
    return {
      userId: user.id,
      departmentId: user.departmentId,
      email: user.email,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    };
  }
);

export type DepartmentCoordinatorSession = CoordinatorSession & {
  role: "DEPARTMENT_COORDINATOR";
  departmentId: string;
};
export type UniversityCoordinatorSession = CoordinatorSession & {
  role: "UNIVERSITY_COORDINATOR";
};

/** Department coordinators only. A university coordinator is sent to their own dashboard. */
export const requireDepartmentCoordinator = cache(
  async (): Promise<DepartmentCoordinatorSession> => {
    const me = await requireCoordinator();
    if (me.role !== "DEPARTMENT_COORDINATOR") redirect("/university");
    // A department coordinator without a department can't act on anything: treat it as signed out.
    if (!me.departmentId) redirect("/coordinator/login");
    return { ...me, role: "DEPARTMENT_COORDINATOR", departmentId: me.departmentId };
  },
);

/** University coordinators only. A department coordinator is sent to their own dashboard. */
export const requireUniversityCoordinator = cache(
  async (): Promise<UniversityCoordinatorSession> => {
    const me = await requireCoordinator();
    if (me.role !== "UNIVERSITY_COORDINATOR") redirect("/department");
    return { ...me, role: "UNIVERSITY_COORDINATOR" };
  },
);
