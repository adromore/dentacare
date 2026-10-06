import { prisma } from "./db";
import { AppError } from "./errors";
import { getSettings } from "./settings";
import { resolveClient } from "./clients";
import { getConsultationTimes } from "./availability";
import { createAppointment, type CreateAppointmentInput } from "./booking";
import type { Viewer } from "./auth/viewer";
import type { TelegramUser } from "./telegram/types";
import type { BookingSource, ConsultationStatus } from "@/generated/prisma/client";
import { normalizePhone } from "@/lib/phone";
import { addDays, dateKeyToDbDate, isValidDateKey, isValidHHMM, todayKey } from "@/lib/time";

export async function createConsultation(input: {
  name: string;
  phone: string;
  dateKey: string;
  time: string;
  comment?: string | null;
  source: BookingSource;
  telegram?: TelegramUser | null;
  telegramUsername?: string | null;
  phoneVerified?: boolean;
  locale?: string;
}) {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 2) throw new AppError("NAME_REQUIRED");
  const phone = normalizePhone(input.phone);
  if (!phone) throw new AppError("INVALID_PHONE");
  if (!isValidDateKey(input.dateKey) || !isValidHHMM(input.time)) throw new AppError("VALIDATION", "Invalid date or time");

  const settings = await getSettings();
  const today = todayKey();
  if (input.dateKey < today || input.dateKey > addDays(today, settings.bookingHorizonDays)) {
    throw new AppError("VALIDATION", "Date is outside the booking window");
  }
  if (!(await getConsultationTimes(input.dateKey)).includes(input.time)) throw new AppError("SLOT_TAKEN");

  const client = await resolveClient(prisma, {
    name,
    phone,
    telegram: input.telegram,
    telegramUsername: input.telegramUsername,
    phoneVerified: input.phoneVerified,
    locale: input.locale,
  });

  return prisma.consultation.create({
    data: {
      clientId: client.id,
      name: name.slice(0, 100),
      phone,
      preferredDate: dateKeyToDbDate(input.dateKey),
      preferredTime: input.time,
      comment: input.comment?.trim().slice(0, 500) || null,
      source: input.source,
      bookedByTelegramId: input.telegram?.id ?? null,
    },
  });
}

export async function setConsultationStatus(id: string, status: ConsultationStatus) {
  const found = await prisma.consultation.findUnique({ where: { id } });
  if (!found) throw new AppError("NOT_FOUND");
  return prisma.consultation.update({ where: { id }, data: { status } });
}

/** Admin: turn a free-consultation request into a real appointment. */
export async function convertConsultation(
  id: string,
  appointment: Pick<CreateAppointmentInput, "serviceId" | "doctorId" | "dateKey" | "time" | "comment"> & {
    ignoreSchedule?: boolean;
  },
) {
  const consultation = await prisma.consultation.findUnique({ where: { id } });
  if (!consultation) throw new AppError("NOT_FOUND");
  if (consultation.appointmentId) throw new AppError("VALIDATION", "Already converted");

  const created = await createAppointment({
    ...appointment,
    name: consultation.name,
    phone: consultation.phone,
    source: consultation.source,
    telegram: consultation.bookedByTelegramId ? { id: consultation.bookedByTelegramId, firstName: consultation.name } : null,
    admin: { status: "CONFIRMED", ignoreSchedule: appointment.ignoreSchedule },
  });
  await prisma.consultation.update({ where: { id }, data: { appointmentId: created.id, status: "CONFIRMED" } });
  return created;
}

export async function listViewerConsultations(viewer: Viewer) {
  const or = [];
  if (viewer.telegram) {
    or.push({ bookedByTelegramId: viewer.telegram.id }, { client: { telegramId: viewer.telegram.id } });
  }
  if (viewer.guestConsultationIds.length) or.push({ id: { in: viewer.guestConsultationIds } });
  if (!or.length) return [];
  return prisma.consultation.findMany({ where: { OR: or }, orderBy: { preferredDate: "asc" } });
}
