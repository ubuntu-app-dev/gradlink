import "server-only";
import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { requireUniversityCoordinator, type UniversityCoordinatorSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export type DepartmentCoordinator = {
  id: string;
  email: string;
  departmentId: string | null;
  departmentName: string | null;
  status: "ACTIVE" | "DISABLED" | "OTHER";
  mustChangePassword: boolean;
  createdAt: string;
};

export type CoordinatorsResult =
  | { ok: true; data: DepartmentCoordinator[] }
  | { ok: false; message: string };

/** The temporary password is returned once, to show the university coordinator. It is never stored in plain text. */
export type IssuedPasswordResult =
  | { ok: true; email: string; temporaryPassword: string }
  | { ok: false; message: string };

export type SimpleResult = { ok: true } | { ok: false; message: string };

const NOT_FOUND = "That coordinator account wasn't found.";

/** 12 characters from an alphabet without look-alikes (0/O, 1/l/I), always with an upper, a lower and a digit. */
function temporaryPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnpqrstuvwxyz";
  const digit = "23456789";
  const all = upper + lower + digit;
  const pick = (set: string) => set[randomInt(set.length)];
  const chars = [pick(upper), pick(lower), pick(digit), ...Array.from({ length: 9 }, () => pick(all))];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

async function guarded<T extends { ok: boolean }>(
  label: string,
  fn: (me: UniversityCoordinatorSession) => Promise<T | { ok: false; message: string }>,
): Promise<T | { ok: false; message: string }> {
  const me = await requireUniversityCoordinator();
  try {
    return await fn(me);
  } catch (error) {
    console.error(`[university] ${label} failed`, error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

/** Every department coordinator account. */
export async function getDepartmentCoordinators(): Promise<CoordinatorsResult> {
  return guarded("load coordinators", async () => {
    const users = await prisma.user.findMany({
      where: { role: "DEPARTMENT_COORDINATOR" },
      select: {
        id: true,
        email: true,
        status: true,
        mustChangePassword: true,
        createdAt: true,
        departmentId: true,
        department: { select: { name: true } },
      },
      orderBy: [{ department: { name: "asc" } }, { email: "asc" }],
    });
    return {
      ok: true as const,
      data: users.map((u) => ({
        id: u.id,
        email: u.email,
        departmentId: u.departmentId,
        departmentName: u.department?.name ?? null,
        status: u.status === "ACTIVE" ? ("ACTIVE" as const) : u.status === "DISABLED" ? ("DISABLED" as const) : ("OTHER" as const),
        mustChangePassword: u.mustChangePassword,
        createdAt: u.createdAt.toISOString(),
      })),
    };
  });
}

/**
 * Create a department coordinator. Only the university coordinator can do this: there is no sign-up for coordinators.
 * The account is active at once with a temporary password that must be changed on first sign-in.
 */
export async function createDepartmentCoordinator(input: {
  email: string;
  departmentId: string;
}): Promise<IssuedPasswordResult> {
  return guarded("create coordinator", async (me) => {
    const email = input.email.trim().toLowerCase();
    const department = await prisma.department.findUnique({
      where: { id: input.departmentId },
      select: { active: true },
    });
    if (!department?.active) return { ok: false, message: "Choose an active department." };
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } }))
      return { ok: false, message: "An account with that email already exists." };

    const password = temporaryPassword();
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(password, 12),
        role: "DEPARTMENT_COORDINATOR",
        status: "ACTIVE",
        departmentId: input.departmentId,
        mustChangePassword: true,
        emailVerifiedAt: new Date(),
      },
      select: { id: true },
    });
    await prisma.auditLog.create({
      data: {
        actorId: me.userId,
        action: "coordinator.created",
        entity: "User",
        entityId: user.id,
        meta: { departmentId: input.departmentId },
      },
    });
    return { ok: true as const, email, temporaryPassword: password };
  });
}

/** Disable or re-enable a coordinator. Disabling also signs them out everywhere. */
export async function setDepartmentCoordinatorActive(id: string, active: boolean): Promise<SimpleResult> {
  return guarded("update coordinator", async (me) => {
    const { count } = await prisma.user.updateMany({
      where: { id, role: "DEPARTMENT_COORDINATOR" },
      data: active ? { status: "ACTIVE" } : { status: "DISABLED", sessionVersion: { increment: 1 } },
    });
    if (!count) return { ok: false, message: NOT_FOUND };
    await prisma.auditLog.create({
      data: { actorId: me.userId, action: active ? "coordinator.enabled" : "coordinator.disabled", entity: "User", entityId: id },
    });
    return { ok: true as const };
  });
}

/** Move a coordinator to another department. */
export async function moveDepartmentCoordinator(id: string, departmentId: string): Promise<SimpleResult> {
  return guarded("move coordinator", async (me) => {
    const department = await prisma.department.findUnique({ where: { id: departmentId }, select: { active: true } });
    if (!department?.active) return { ok: false, message: "Choose an active department." };
    const { count } = await prisma.user.updateMany({
      where: { id, role: "DEPARTMENT_COORDINATOR" },
      data: { departmentId, sessionVersion: { increment: 1 } },
    });
    if (!count) return { ok: false, message: NOT_FOUND };
    await prisma.auditLog.create({
      data: { actorId: me.userId, action: "coordinator.moved", entity: "User", entityId: id, meta: { departmentId } },
    });
    return { ok: true as const };
  });
}

/** Issue a new temporary password (for a coordinator who forgot theirs). Signs them out everywhere. */
export async function resetDepartmentCoordinatorPassword(id: string): Promise<IssuedPasswordResult> {
  return guarded("reset coordinator password", async (me) => {
    const user = await prisma.user.findFirst({
      where: { id, role: "DEPARTMENT_COORDINATOR" },
      select: { email: true },
    });
    if (!user) return { ok: false, message: NOT_FOUND };
    const password = temporaryPassword();
    await prisma.user.update({
      where: { id },
      data: {
        passwordHash: await bcrypt.hash(password, 12),
        mustChangePassword: true,
        sessionVersion: { increment: 1 },
      },
    });
    await prisma.auditLog.create({
      data: { actorId: me.userId, action: "coordinator.password_reset", entity: "User", entityId: id },
    });
    return { ok: true as const, email: user.email, temporaryPassword: password };
  });
}

/** Add a department (needed before importing its graduates or giving it a coordinator). */
export async function createDepartment(name: string): Promise<SimpleResult> {
  return guarded("create department", async (me) => {
    const clean = name.trim().replace(/\s+/g, " ");
    const existing = await prisma.department.findFirst({
      where: { name: { equals: clean, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) return { ok: false, message: "A department with that name already exists." };
    const university = await prisma.university.findFirst({ where: { active: true }, select: { id: true } });
    const department = await prisma.department.create({
      data: { name: clean, universityId: university?.id ?? null },
      select: { id: true },
    });
    await prisma.auditLog.create({
      data: { actorId: me.userId, action: "department.created", entity: "Department", entityId: department.id },
    });
    return { ok: true as const };
  });
}
