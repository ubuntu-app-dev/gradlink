import "server-only";

import { requireUniversityCoordinator } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { toCsv } from "@/lib/format/csv";

export type UniversityEvent = {
  id: string;
  title: string;
  description: string;
  venue: string;
  startsAt: string;
  registrationCount: number;
  maxAttendees: number | null;
  published: boolean;
  /** null = a university-wide event. */
  departmentName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UniversityEventDetail = UniversityEvent & {
  registrations: {
    id: string;
    graduateId: string;
    graduateName: string;
    studentNumber: string;
    program: string;
    graduationYear: number;
    registeredAt: string;
    attended: boolean;
  }[];
};

export type EventsManagementResult =
  | { ok: true; data: UniversityEvent[] }
  | { ok: false; message: string };

export type EventDetailResult =
  | { ok: true; data: UniversityEventDetail }
  | { ok: false; message: string };

export type CreateEventResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

export type UpdateEventResult =
  | { ok: true }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the events. Please try again in a moment.";

async function load(fn: () => Promise<UniversityEvent[]>): Promise<EventsManagementResult> {
  await requireUniversityCoordinator();
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    console.error("[university] load events failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** Get all university events. */
export async function getUniversityEvents(): Promise<EventsManagementResult> {
  return load(async () => {
    const now = new Date();
    // Every event: university-wide ones and the ones departments created.
    const rows = await prisma.alumniEvent.findMany({
      orderBy: { startsAt: "asc" },
      include: { _count: { select: { registrations: true } }, department: { select: { name: true } } },
    });

    return rows.map((e) => ({
      id: e.id,
      title: e.title,
      description: e.description,
      venue: e.venue,
      startsAt: e.startsAt.toISOString(),
      registrationCount: e._count.registrations,
      departmentName: e.department?.name ?? null,
      maxAttendees: null,
      published: e.startsAt > now,
      createdAt: e.createdAt.toISOString(),
      updatedAt: e.updatedAt.toISOString(),
    }));
  });
}

/** Get detailed event with registrations. */
export async function getUniversityEventDetail(eventId: string): Promise<EventDetailResult> {
  await requireUniversityCoordinator();
  try {
    const event = await prisma.alumniEvent.findUnique({
      where: { id: eventId },
      include: {
        department: { select: { name: true } },
        registrations: {
          include: {
            graduate: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                studentNumber: true,
                program: { select: { name: true } },
                graduationYear: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!event) {
      return { ok: false, message: "Event not found" };
    }

    return {
      ok: true,
      data: {
        id: event.id,
        title: event.title,
        description: event.description,
        venue: event.venue,
        startsAt: event.startsAt.toISOString(),
        registrationCount: event.registrations.length,
        maxAttendees: null,
        published: event.startsAt > new Date(),
        departmentName: event.department?.name ?? null,
        createdAt: event.createdAt.toISOString(),
        updatedAt: event.updatedAt.toISOString(),
        registrations: event.registrations.map((r) => ({
          id: `${r.graduateId}-${r.eventId}`,
          graduateId: r.graduateId,
          graduateName: `${r.graduate.firstName} ${r.graduate.lastName}`,
          studentNumber: r.graduate.studentNumber,
          program: r.graduate.program?.name ?? "",
          graduationYear: r.graduate.graduationYear,
          registeredAt: r.createdAt.toISOString(),
          attended: false,
        })),
      },
    };
  } catch (error) {
    console.error("[university] load event detail failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** Create a new alumni event. */
export async function createUniversityEvent(
  title: string,
  description: string,
  venue: string,
  startsAt: Date,
): Promise<CreateEventResult> {
  await requireUniversityCoordinator();
  try {
    const event = await prisma.alumniEvent.create({
      data: {
        title,
        description,
        venue,
        startsAt,
        universityId: (await prisma.university.findFirst({ where: { active: true }, select: { id: true } }))?.id ?? null,
      },
    });
    return { ok: true, id: event.id };
  } catch (error) {
    console.error("[university] create event failed", error);
    return { ok: false, message: "Failed to create event. Please try again." };
  }
}

/** Update an alumni event. */
export async function updateUniversityEvent(
  id: string,
  data: { title?: string; description?: string; venue?: string; startsAt?: Date },
): Promise<UpdateEventResult> {
  await requireUniversityCoordinator();
  try {
    await prisma.alumniEvent.update({ where: { id }, data });
    return { ok: true };
  } catch (error) {
    console.error("[university] update event failed", error);
    return { ok: false, message: "Failed to update event. Please try again." };
  }
}

/** Delete (archive) an alumni event. */
export async function deleteUniversityEvent(id: string): Promise<UpdateEventResult> {
  await requireUniversityCoordinator();
  try {
    await prisma.alumniEvent.delete({ where: { id } });
    return { ok: true };
  } catch (error) {
    console.error("[university] delete event failed", error);
    return { ok: false, message: "Failed to delete event. Please try again." };
  }
}

/** Export participant list as CSV. */
export async function exportEventParticipants(eventId: string): Promise<{ ok: true; csv: string } | { ok: false; message: string }> {
  await requireUniversityCoordinator();
  try {
    const event = await prisma.alumniEvent.findUnique({
      where: { id: eventId },
      include: {
        registrations: {
          include: {
            graduate: {
              select: {
                firstName: true,
                lastName: true,
                studentNumber: true,
                program: { select: { name: true } },
                graduationYear: true,
                profile: { select: { contactNumber: true } },
                user: { select: { email: true } },
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!event) {
      return { ok: false, message: "Event not found" };
    }

    const headers = ["Student Number", "Name", "Program", "Graduation Year", "Contact Number", "Email", "Registered At"];
    const rows = event.registrations.map((r) => [
      r.graduate.studentNumber,
      `${r.graduate.firstName} ${r.graduate.lastName}`,
      r.graduate.program?.name ?? "",
      r.graduate.graduationYear.toString(),
      r.graduate.profile?.contactNumber ?? "",
      r.graduate.user?.email ?? "",
      r.createdAt.toISOString().split("T")[0],
    ]);

    const csv = toCsv([headers, ...rows]);
    return { ok: true, csv };
  } catch (error) {
    console.error("[university] export participants failed", error);
    return { ok: false, message: "Failed to export participants. Please try again." };
  }
}