import "server-only";
import { requireDepartmentCoordinator } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { toCsv } from "@/lib/format/csv";

export type DepartmentEvent = {
  id: string;
  title: string;
  description: string;
  venue: string;
  startsAt: string;
  registrationCount: number;
  maxAttendees: number | null;
  published: boolean;
  /** false for university-wide events: they're shown for reference but only the university coordinator can change them. */
  canEdit: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DepartmentEventDetail = DepartmentEvent & {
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
  | { ok: true; data: DepartmentEvent[] }
  | { ok: false; message: string };

export type EventDetailResult =
  | { ok: true; data: DepartmentEventDetail }
  | { ok: false; message: string };

export type CreateEventResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

export type UpdateEventResult =
  | { ok: true }
  | { ok: false; message: string };

const LOAD_FAILED = "We couldn't load the events. Please try again in a moment.";
const NOT_YOURS = "Only events your department created can be changed. University events are managed by the university coordinator.";

/** This department's events plus university-wide ones. Other departments' events are not shown. */
export async function getDepartmentEvents(): Promise<EventsManagementResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const now = new Date();
    const rows = await prisma.alumniEvent.findMany({
      where: { OR: [{ departmentId: me.departmentId }, { departmentId: null }] },
      orderBy: { startsAt: "asc" },
      include: {
        // Only count registrations from this department's graduates.
        _count: { select: { registrations: { where: { graduate: { departmentId: me.departmentId } } } } },
      },
    });

    return {
      ok: true,
      data: rows.map((e) => ({
        id: e.id,
        title: e.title,
        description: e.description,
        venue: e.venue,
        startsAt: e.startsAt.toISOString(),
        registrationCount: e._count.registrations,
        maxAttendees: null, // Not in schema yet
        published: e.startsAt > now,
        canEdit: e.departmentId === me.departmentId,
        createdAt: e.createdAt.toISOString(),
        updatedAt: e.updatedAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error("[department] load events failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** Get detailed event with registrations. */
export async function getDepartmentEventDetail(eventId: string): Promise<EventDetailResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const event = await prisma.alumniEvent.findFirst({
      where: { id: eventId, OR: [{ departmentId: me.departmentId }, { departmentId: null }] },
      include: {
        registrations: {
          where: { graduate: { departmentId: me.departmentId } },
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
        canEdit: event.departmentId === me.departmentId,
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
          attended: false, // Not in schema yet
        })),
      },
    };
  } catch (error) {
    console.error("[department] load event detail failed", error);
    return { ok: false, message: LOAD_FAILED };
  }
}

/** Create a new alumni event. */
export async function createDepartmentEvent(
  title: string,
  description: string,
  venue: string,
  startsAt: Date,
): Promise<CreateEventResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const department = await prisma.department.findUnique({
      where: { id: me.departmentId },
      select: { universityId: true },
    });
    const event = await prisma.alumniEvent.create({
      data: { title, description, venue, startsAt, departmentId: me.departmentId, universityId: department?.universityId ?? null },
    });
    return { ok: true, id: event.id };
  } catch (error) {
    console.error("[department] create event failed", error);
    return { ok: false, message: "Failed to create event. Please try again." };
  }
}

/** Update an alumni event. */
export async function updateDepartmentEvent(
  id: string,
  data: { title?: string; description?: string; venue?: string; startsAt?: Date },
): Promise<UpdateEventResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const { count } = await prisma.alumniEvent.updateMany({ where: { id, departmentId: me.departmentId }, data });
    if (!count) return { ok: false, message: NOT_YOURS };
    return { ok: true };
  } catch (error) {
    console.error("[department] update event failed", error);
    return { ok: false, message: "Failed to update event. Please try again." };
  }
}

/** Delete (archive) an alumni event. */
export async function deleteDepartmentEvent(id: string): Promise<UpdateEventResult> {
  const me = await requireDepartmentCoordinator();
  try {
    const { count } = await prisma.alumniEvent.deleteMany({ where: { id, departmentId: me.departmentId } });
    if (!count) return { ok: false, message: NOT_YOURS };
    return { ok: true };
  } catch (error) {
    console.error("[department] delete event failed", error);
    return { ok: false, message: "Failed to delete event. Please try again." };
  }
}

/** Export participant list as CSV. */
export async function exportEventParticipants(eventId: string): Promise<{ ok: true; csv: string } | { ok: false; message: string }> {
  const me = await requireDepartmentCoordinator();
  try {
    const event = await prisma.alumniEvent.findFirst({
      where: { id: eventId, OR: [{ departmentId: me.departmentId }, { departmentId: null }] },
      include: {
        registrations: {
          where: { graduate: { departmentId: me.departmentId } },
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
    console.error("[department] export participants failed", error);
    return { ok: false, message: "Failed to export participants. Please try again." };
  }
}