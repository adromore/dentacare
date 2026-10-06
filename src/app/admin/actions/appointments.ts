"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/server/auth/admin";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { createAppointment, setAppointmentStatus, updateAppointmentAdmin, appointmentInclude } from "@/server/booking";
import {
  notifyAppointmentCancelled,
  notifyAppointmentConfirmed,
  notifyAppointmentCreated,
  notifyAppointmentRescheduled,
} from "@/server/notify";
import { toAdminAppointment, type AdminAppointment } from "@/server/admin-queries";
import { normalizePhone } from "@/lib/phone";
import { run, type ActionResult } from "./common";

const STATUSES = ["NEW", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"] as const;

const formSchema = z.object({
  serviceId: z.string().min(1, "Xizmatni tanlang"),
  doctorId: z.string().min(1, "Shifokorni tanlang"),
  dateKey: z.string().min(1, "Sanani tanlang"),
  time: z.string().min(1, "Vaqtni tanlang"),
  ignoreSchedule: z.boolean().optional(),
  patientName: z.string(),
  patientPhone: z.string(),
  comment: z.string().nullish(),
  adminNote: z.string().nullish(),
  status: z.enum(STATUSES).optional(),
});

export type AppointmentFormInput = z.infer<typeof formSchema>;

function parse(input: unknown) {
  const parsed = formSchema.safeParse(input);
  if (!parsed.success) throw new AppError("VALIDATION", parsed.error.issues[0]?.message);
  return parsed.data;
}

function refresh() {
  revalidatePath("/admin", "layout");
}

export async function getAppointmentAction(id: string): Promise<ActionResult<AdminAppointment>> {
  await requireAdmin();
  return run(async () => {
    const a = await prisma.appointment.findUnique({ where: { id }, include: appointmentInclude });
    if (!a) throw new AppError("NOT_FOUND");
    return toAdminAppointment(a);
  });
}

export async function setAppointmentStatusAction(id: string, status: (typeof STATUSES)[number]): Promise<ActionResult<AdminAppointment>> {
  await requireAdmin();
  return run(async () => {
    const a = await setAppointmentStatus(id, status);
    if (status === "CONFIRMED") after(() => notifyAppointmentConfirmed(id));
    if (status === "CANCELLED") after(() => notifyAppointmentCancelled(id));
    refresh();
    return toAdminAppointment(a);
  });
}

export async function createAppointmentAction(input: AppointmentFormInput): Promise<ActionResult<AdminAppointment>> {
  await requireAdmin();
  return run(async () => {
    const data = parse(input);
    const linked = await prisma.client.findUnique({
      where: { phone: normalizePhone(data.patientPhone) ?? "" },
      select: { telegramId: true },
    });
    const a = await createAppointment({
      serviceId: data.serviceId,
      doctorId: data.doctorId,
      dateKey: data.dateKey,
      time: data.time,
      name: data.patientName,
      phone: data.patientPhone,
      comment: data.comment,
      source: "ADMIN",
      admin: { status: data.status ?? "CONFIRMED", ignoreSchedule: data.ignoreSchedule, adminNote: data.adminNote },
    });
    if (linked?.telegramId) after(() => notifyAppointmentCreated(a.id));
    refresh();
    return toAdminAppointment(a);
  });
}

export async function updateAppointmentAction(id: string, input: AppointmentFormInput): Promise<ActionResult<AdminAppointment>> {
  await requireAdmin();
  return run(async () => {
    const data = parse(input);
    const { appointment, timeChanged } = await updateAppointmentAdmin(id, data);
    if (timeChanged && ["NEW", "CONFIRMED"].includes(appointment.status)) after(() => notifyAppointmentRescheduled(id, "admin"));
    refresh();
    return toAdminAppointment(appointment);
  });
}

/** Autofill the name when the admin types a known phone number. */
export async function findClientByPhoneAction(phone: string) {
  await requireAdmin();
  const normalized = normalizePhone(phone);
  if (!normalized) return null;
  return prisma.client.findUnique({ where: { phone: normalized }, select: { id: true, name: true, telegramUsername: true } });
}
