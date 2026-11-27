import "server-only";
import bcrypt from "bcryptjs";
import { requireDepartmentCoordinator, type CoordinatorSession, createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export type DepartmentSettingsData = {
  email: string;
  departmentName: string;
};

export type SettingsResult =
  | { ok: true; data: DepartmentSettingsData }
  | { ok: false; message: string };

export type ChangePasswordResult =
  | { ok: true; message: string }
  | { ok: false; message: string; errors?: Record<string, string> };

const LOAD_FAILED = "We couldn't load your settings. Please try again in a moment.";
const SAVE_FAILED = "We couldn't save that. Please try again in a moment.";

async function load(fn: (me: CoordinatorSession) => Promise<DepartmentSettingsData>): Promise<SettingsResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return { ok: true, data: await fn(me) };
  } catch (error) {
    console.error("[department] load settings failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

async function change(fn: (me: CoordinatorSession) => Promise<ChangePasswordResult>): Promise<ChangePasswordResult> {
  const me = await requireDepartmentCoordinator();
  try {
    return await fn(me);
  } catch (error) {
    console.error("[department] save settings failed", error);
    return { ok: false, message: SAVE_FAILED };
  }
}

/** Get settings for the signed-in department coordinator. */
export async function getDepartmentSettings(): Promise<SettingsResult> {
  return load(async (me): Promise<DepartmentSettingsData> => {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: me.userId },
      select: { email: true },
    });

    const department = await prisma.department.findUnique({
      where: { id: me.departmentId ?? "" },
      select: { name: true },
    });

    return {
      email: user.email,
      departmentName: department?.name ?? "",
    } satisfies DepartmentSettingsData;
  });
}

/** Change password for the signed-in department coordinator. */
export async function changeCoordinatorPassword(
  current: string,
  next: string,
): Promise<ChangePasswordResult> {
  return change(async (me) => {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: me.userId },
      select: { passwordHash: true },
    });

    if (!(await bcrypt.compare(current, user.passwordHash))) {
      return {
        ok: false,
        message: "That isn't your current password.",
        errors: { currentPassword: "That isn't your current password." },
      };
    }

    // Raising sessionVersion signs out every other device; the new session below keeps this one signed in.
    const updated = await prisma.user.update({
      where: { id: me.userId },
      data: {
        passwordHash: await bcrypt.hash(next, 12),
        sessionVersion: { increment: 1 },
        mustChangePassword: false,
      },
      select: { id: true, role: true, sessionVersion: true },
    });

    await prisma.auditLog.create({
      data: { actorId: me.userId, action: "password.changed", entity: "User", entityId: me.userId },
    });

    await createSession(updated);

    return {
      ok: true,
      message: "Password changed. Other devices were signed out.",
    };
  });
}