import "server-only";

import bcrypt from "bcryptjs";
import { requireUniversityCoordinator, type CoordinatorSession, createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export type SettingsResult =
  | { ok: true; profile: CoordinatorSession }
  | { ok: false; message: string };

export type ChangePasswordResult =
  | { ok: true; message: string }
  | { ok: false; message: string; errors?: Record<string, string> };

const SAVE_FAILED = "We couldn't save that. Please try again in a moment.";

async function change(fn: (me: CoordinatorSession) => Promise<ChangePasswordResult>): Promise<ChangePasswordResult> {
  const me = await requireUniversityCoordinator();
  try {
    return await fn(me);
  } catch (error) {
    console.error("[university] save settings failed", error);
    return { ok: false, message: SAVE_FAILED };
  }
}

/** Get university coordinator settings. */
export async function getUniversitySettings(): Promise<SettingsResult> {
  const me = await requireUniversityCoordinator();
  return { ok: true, profile: me };
}

/** Change password for the signed-in university coordinator. */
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