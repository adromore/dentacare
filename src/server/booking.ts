import { prisma, type Db } from "./db";
import { AppError } from "./errors";
import { getSettings } from "./settings";
import { resolveClient } from "./clients";
import { hasOverlap, isDoctorSlotFree, ACTIVE_STATUSES, type SlotRules } from "./availability";
import type { TelegramUser } from "./telegram/types";
import type { Viewer } from "./auth/viewer";
import type { AppointmentStatus, BookingSource } from "@/generated/prisma/client";
import { normalizePhone } from "@/lib/phone";
import { fromLocal, hhmmToMinutes, isValidDateKey, isValidHHMM, toDateKey, toLocalMinutes } from "@/lib/time";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

async function uniqueCode(db: Db) {
  for (;;) {
    let code = "DC-";
    for (let i = 0; i < 5; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    if (!(await db.appointment.findUnique({ where: { code }, select: { id: true } }))) return code;
  }
}

/** Serializes bookings per doctor so two requests can't take the same slot. */
async function lockDoctor(db: Db, doctorId: string) {
  await db.$queryRaw`SELECT id FROM doctors WHERE id = ${doctorId} FOR UPDATE`;
}

export const appointmentInclude = { doctor: true, service: true, client: true } as const;

// Relations are loaded after the transaction commits: Prisma fetches includes in
// parallel, which a single transaction connection does not support well.
function loadFull(id: string) {
  return prisma.appointment.findUniqueOrThrow({ where: { id }, include: appointmentInclude });
}

export type CreateAppointmentInput = {
  serviceId: string;
  /** null = "any doctor": the first free suitable doctor is chosen */
  doctorId: string | null;
  dateKey: string;
  time: string;
  name: string;
  phone: string;
  telegramUsername?: string | null;
  comment?: string | null;
  source: BookingSource;
  telegram?: TelegramUser | null;
  phoneVerified?: boolean;
  locale?: string;
  admin?: {
    status?: AppointmentStatus;
    /** Book outside working hours (only overlap is checked). */
    ignoreSchedule?: boolean;
    adminNote?: string | null;
  };
};

function validateContact(name: string, phone: string) {
  const cleanName = name.trim().replace(/\s+/g, " ");
  if (cleanName.length < 2) throw new AppError("NAME_REQUIRED");
  const normalized = normalizePhone(phone);
  if (!normalized) throw new AppError("INVALID_PHONE");
  return { name: cleanName.slice(0, 100), phone: normalized };
}

export async function createAppointment(input: CreateAppointmentInput) {
  const { name, phone } = validateContact(input.name, input.phone);
  if (!isValidDateKey(input.dateKey) || !isValidHHMM(input.time)) throw new AppError("VALIDATION", "Invalid date or time");

  const service = await prisma.service.findFirst({
    where: { id: input.serviceId, ...(input.admin ? {} : { isActive: true }) },
  });
  if (!service) throw new AppError("NOT_FOUND", "Service not found");

  const settings = await getSettings();
  const startMin = hhmmToMinutes(input.time);
  const startsAt = fromLocal(input.dateKey, startMin);
  const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000);
  const rules: SlotRules = input.admin ? { ignoreLead: true, ignoreHorizon: true } : {};
  const status: AppointmentStatus = input.admin?.status ?? (settings.autoConfirm ? "CONFIRMED" : "NEW");

  const candidates = input.doctorId
    ? [input.doctorId]
    : (
        await prisma.doctor.findMany({
          where: { isActive: true, services: { some: { serviceId: service.id } } },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { id: true },
        })
      ).map((d) => d.id);

  if (input.doctorId && !input.admin) {
    const provides = await prisma.doctorService.findUnique({
      where: { doctorId_serviceId: { doctorId: input.doctorId, serviceId: service.id } },
    });
    if (!provides) throw new AppError("VALIDATION", "Doctor does not provide this service");
  }

  for (const doctorId of candidates) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        await lockDoctor(tx, doctorId);
        const free = input.admin?.ignoreSchedule
          ? !(await hasOverlap(tx, doctorId, startsAt, endsAt))
          : await isDoctorSlotFree({ db: tx, doctorId, dateKey: input.dateKey, startMin, durationMin: service.durationMin, rules });
        if (!free) throw new AppError("SLOT_TAKEN");

        const client = await resolveClient(tx, {
          name,
          phone,
          telegram: input.telegram,
          telegramUsername: input.telegramUsername,
          phoneVerified: input.phoneVerified,
          locale: input.locale,
        });

        return tx.appointment.create({
          data: {
            code: await uniqueCode(tx),
            clientId: client.id,
            doctorId,
            serviceId: service.id,
            startsAt,
            endsAt,
            status,
            source: input.source,
            patientName: name,
            patientPhone: phone,
            telegramUsername: input.telegramUsername?.replace(/^@/, "") || input.telegram?.username || null,
            comment: input.comment?.trim().slice(0, 500) || null,
            adminNote: input.admin?.adminNote?.trim() || null,
            bookedByTelegramId: input.telegram?.id ?? null,
            confirmedAt: status === "CONFIRMED" ? new Date() : null,
          },
          select: { id: true },
        });
      });
      return await loadFull(created.id);
    } catch (err) {
      // "Any doctor": try the next one.
      if (err instanceof AppError && err.code === "SLOT_TAKEN" && !input.doctorId) continue;
      throw err;
    }
  }
  throw new AppError("SLOT_TAKEN");
}

export function viewerOwnsAppointment(
  appt: { bookedByTelegramId: string | null; id: string; client: { telegramId: string | null } },
  viewer: Viewer,
) {
  const tg = viewer.telegram?.id;
  return (
    (tg != null && (appt.bookedByTelegramId === tg || appt.client.telegramId === tg)) ||
    viewer.guestAppointmentIds.includes(appt.id)
  );
}

/** Customer may change or cancel only before the cutoff. */
export function canClientModify(appt: { status: string; startsAt: Date }, cancelCutoffHours: number, now = Date.now()) {
  return (
    (ACTIVE_STATUSES as readonly string[]).includes(appt.status) &&
    appt.startsAt.getTime() - now >= cancelCutoffHours * 60 * 60 * 1000
  );
}

export async function getAppointmentForViewer(id: string, viewer: Viewer) {
  const appt = await prisma.appointment.findUnique({ where: { id }, include: appointmentInclude });
  if (!appt || !viewerOwnsAppointment(appt, viewer)) throw new AppError("NOT_FOUND");
  return appt;
}

export async function rescheduleAppointment(
  id: string,
  input: { dateKey: string; time: string; doctorId?: string | null },
  actor: { kind: "client" } | { kind: "admin"; ignoreSchedule?: boolean },
) {
  if (!isValidDateKey(input.dateKey) || !isValidHHMM(input.time)) throw new AppError("VALIDATION", "Invalid date or time");
  const appt = await prisma.appointment.findUnique({ where: { id }, include: { service: true } });
  if (!appt) throw new AppError("NOT_FOUND");
  if (!(ACTIVE_STATUSES as readonly string[]).includes(appt.status)) throw new AppError("VALIDATION", "Appointment is not active");

  const settings = await getSettings();
  if (actor.kind === "client" && !canClientModify(appt, settings.cancelCutoffHours)) throw new AppError("TOO_LATE");

  const doctorId = input.doctorId || appt.doctorId;
  const startMin = hhmmToMinutes(input.time);
  const startsAt = fromLocal(input.dateKey, startMin);
  const endsAt = new Date(startsAt.getTime() + appt.service.durationMin * 60_000);
  const rules: SlotRules =
    actor.kind === "admin" ? { ignoreLead: true, ignoreHorizon: true, excludeAppointmentId: id } : { excludeAppointmentId: id };

  await prisma.$transaction(async (tx) => {
    await lockDoctor(tx, doctorId);
    const free =
      actor.kind === "admin" && actor.ignoreSchedule
        ? !(await hasOverlap(tx, doctorId, startsAt, endsAt, id))
        : await isDoctorSlotFree({ db: tx, doctorId, dateKey: input.dateKey, startMin, durationMin: appt.service.durationMin, rules });
    if (!free) throw new AppError("SLOT_TAKEN");

    // A customer reschedule needs fresh confirmation unless the clinic auto-confirms.
    const status: AppointmentStatus =
      actor.kind === "client" ? (settings.autoConfirm ? "CONFIRMED" : "NEW") : appt.status;
    await tx.appointment.update({
      where: { id },
      data: { doctorId, startsAt, endsAt, status, confirmedAt: status === "CONFIRMED" ? new Date() : null },
    });
  });
  return loadFull(id);
}

export async function cancelAppointment(id: string, by: "CLIENT" | "CLINIC", reason?: string | null) {
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt) throw new AppError("NOT_FOUND");
  if (!(ACTIVE_STATUSES as readonly string[]).includes(appt.status)) throw new AppError("VALIDATION", "Appointment is not active");
  if (by === "CLIENT") {
    const settings = await getSettings();
    if (!canClientModify(appt, settings.cancelCutoffHours)) throw new AppError("TOO_LATE");
  }
  return prisma.appointment.update({
    where: { id },
    data: { status: "CANCELLED", cancelledBy: by, cancelReason: reason?.trim() || null },
    include: appointmentInclude,
  });
}

/** Admin edit: contact, service, doctor, time and notes in one go. */
export async function updateAppointmentAdmin(
  id: string,
  input: {
    serviceId: string;
    doctorId: string;
    dateKey: string;
    time: string;
    ignoreSchedule?: boolean;
    patientName: string;
    patientPhone: string;
    comment?: string | null;
    adminNote?: string | null;
  },
) {
  const { name, phone } = validateContact(input.patientName, input.patientPhone);
  if (!isValidDateKey(input.dateKey) || !isValidHHMM(input.time)) throw new AppError("VALIDATION", "Invalid date or time");
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt) throw new AppError("NOT_FOUND");
  const service = await prisma.service.findUnique({ where: { id: input.serviceId } });
  if (!service) throw new AppError("NOT_FOUND", "Service not found");

  const startMin = hhmmToMinutes(input.time);
  const startsAt = fromLocal(input.dateKey, startMin);
  const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000);
  const timeChanged =
    appt.startsAt.getTime() !== startsAt.getTime() || appt.doctorId !== input.doctorId || appt.serviceId !== input.serviceId;
  const isActive = (ACTIVE_STATUSES as readonly string[]).includes(appt.status);

  await prisma.$transaction(async (tx) => {
    if (timeChanged && isActive) {
      await lockDoctor(tx, input.doctorId);
      const free = input.ignoreSchedule
        ? !(await hasOverlap(tx, input.doctorId, startsAt, endsAt, id))
        : await isDoctorSlotFree({
            db: tx,
            doctorId: input.doctorId,
            dateKey: input.dateKey,
            startMin,
            durationMin: service.durationMin,
            rules: { ignoreLead: true, ignoreHorizon: true, excludeAppointmentId: id },
          });
      if (!free) throw new AppError("SLOT_TAKEN");
    }
    await tx.appointment.update({
      where: { id },
      data: {
        serviceId: service.id,
        doctorId: input.doctorId,
        startsAt,
        endsAt,
        patientName: name,
        patientPhone: phone,
        comment: input.comment?.trim() || null,
        adminNote: input.adminNote?.trim() || null,
      },
    });
  });
  return { appointment: await loadFull(id), timeChanged };
}

/** Admin status transitions. */
export async function setAppointmentStatus(id: string, status: AppointmentStatus) {
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt) throw new AppError("NOT_FOUND");
  return prisma.appointment.update({
    where: { id },
    data: {
      status,
      confirmedAt: status === "CONFIRMED" ? (appt.confirmedAt ?? new Date()) : appt.confirmedAt,
      cancelledBy: status === "CANCELLED" ? "CLINIC" : null,
    },
    include: appointmentInclude,
  });
}

export async function listViewerAppointments(viewer: Viewer) {
  const or = [];
  if (viewer.telegram) {
    or.push({ bookedByTelegramId: viewer.telegram.id }, { client: { telegramId: viewer.telegram.id } });
  }
  if (viewer.guestAppointmentIds.length) or.push({ id: { in: viewer.guestAppointmentIds } });
  if (!or.length) return [];
  return prisma.appointment.findMany({ where: { OR: or }, include: appointmentInclude, orderBy: { startsAt: "asc" } });
}

export function appointmentLocal(appt: { startsAt: Date; endsAt: Date }) {
  return {
    dateKey: toDateKey(appt.startsAt),
    startMin: toLocalMinutes(appt.startsAt),
    endMin: toLocalMinutes(appt.endsAt),
  };
}
