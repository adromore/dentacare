"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/admin";
import { prisma } from "@/server/db";
import { convertConsultation, setConsultationStatus } from "@/server/consultations";
import { notifyAppointmentCreated, notifyConsultationStatus } from "@/server/notify";
import { toAdminConsultation, type AdminConsultation } from "@/server/admin-queries";
import { run, type ActionResult } from "./common";
import type { AppointmentFormInput } from "./appointments";

type Status = "NEW" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

export async function setConsultationStatusAction(id: string, status: Status): Promise<ActionResult<AdminConsultation>> {
  await requireAdmin();
  return run(async () => {
    const c = await setConsultationStatus(id, status);
    if (status === "CONFIRMED" || status === "CANCELLED") after(() => notifyConsultationStatus(id));
    revalidatePath("/admin", "layout");
    return toAdminConsultation(c);
  });
}

export async function saveConsultationNoteAction(id: string, adminNote: string): Promise<ActionResult> {
  await requireAdmin();
  return run(async () => {
    await prisma.consultation.update({ where: { id }, data: { adminNote: adminNote.trim() || null } });
    revalidatePath("/admin/consultations");
    return null;
  });
}

/** Turns the request into a real appointment (doctor + time) and confirms it. */
export async function convertConsultationAction(id: string, input: AppointmentFormInput): Promise<ActionResult<{ appointmentId: string }>> {
  await requireAdmin();
  return run(async () => {
    const appointment = await convertConsultation(id, {
      serviceId: input.serviceId,
      doctorId: input.doctorId,
      dateKey: input.dateKey,
      time: input.time,
      comment: input.comment,
      ignoreSchedule: input.ignoreSchedule,
    });
    after(() => notifyAppointmentCreated(appointment.id));
    revalidatePath("/admin", "layout");
    return { appointmentId: appointment.id };
  });
}
