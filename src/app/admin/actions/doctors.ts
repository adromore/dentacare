"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/server/auth/admin";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { dateKeyToDbDate, hhmmToMinutes, isValidDateKey, isValidHHMM } from "@/lib/time";
import { run, type ActionResult } from "./common";

const localized = z.object({ uz: z.string().trim(), ru: z.string().trim(), en: z.string().trim().default("") });
const hhmm = z.string().refine((v) => v === "" || isValidHHMM(v), "Vaqt notoʻgʻri");

const doctorSchema = z.object({
  name: z.string().trim().min(3, "Ismni kiriting"),
  photoUrl: z.string().trim(),
  specialty: localized.refine((v) => v.uz.length > 0, "Mutaxassislikni kiriting"),
  bio: localized,
  experienceYears: z.coerce.number().int().min(0).max(70),
  rating: z.coerce.number().min(0).max(5),
  reviewsCount: z.coerce.number().int().min(0),
  isActive: z.boolean(),
  sortOrder: z.coerce.number().int(),
  serviceIds: z.array(z.string()),
  schedule: z
    .array(
      z.object({
        weekday: z.number().int().min(1).max(7),
        working: z.boolean(),
        start: hhmm,
        end: hhmm,
        breakStart: hhmm,
        breakEnd: hhmm,
      }),
    )
    .length(7),
});

export type DoctorInput = z.infer<typeof doctorSchema>;

export async function saveDoctorAction(id: string | null, input: DoctorInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  return run(async () => {
    const parsed = doctorSchema.safeParse(input);
    if (!parsed.success) throw new AppError("VALIDATION", parsed.error.issues[0]?.message);
    const d = parsed.data;

    const schedules = d.schedule
      .filter((s) => s.working)
      .map((s) => {
        if (!s.start || !s.end || hhmmToMinutes(s.start) >= hhmmToMinutes(s.end)) {
          throw new AppError("VALIDATION", "Ish vaqti boshlanishi tugashidan oldin boʻlsin");
        }
        const hasBreak = Boolean(s.breakStart && s.breakEnd);
        if (hasBreak && hhmmToMinutes(s.breakStart) >= hhmmToMinutes(s.breakEnd)) {
          throw new AppError("VALIDATION", "Tanaffus vaqti notoʻgʻri");
        }
        return {
          weekday: s.weekday,
          startMin: hhmmToMinutes(s.start),
          endMin: hhmmToMinutes(s.end),
          breakStartMin: hasBreak ? hhmmToMinutes(s.breakStart) : null,
          breakEndMin: hasBreak ? hhmmToMinutes(s.breakEnd) : null,
        };
      });

    const data = {
      name: d.name,
      photoUrl: d.photoUrl || null,
      specialty: d.specialty,
      bio: d.bio,
      experienceYears: d.experienceYears,
      rating: d.rating,
      reviewsCount: d.reviewsCount,
      isActive: d.isActive,
      sortOrder: d.sortOrder,
    };

    const saved = await prisma.$transaction(async (tx) => {
      const doctor = id ? await tx.doctor.update({ where: { id }, data }) : await tx.doctor.create({ data });
      await tx.doctorService.deleteMany({ where: { doctorId: doctor.id } });
      if (d.serviceIds.length) {
        await tx.doctorService.createMany({ data: d.serviceIds.map((serviceId) => ({ doctorId: doctor.id, serviceId })) });
      }
      await tx.doctorSchedule.deleteMany({ where: { doctorId: doctor.id } });
      if (schedules.length) await tx.doctorSchedule.createMany({ data: schedules.map((s) => ({ ...s, doctorId: doctor.id })) });
      return doctor;
    });
    revalidatePath("/", "layout");
    return { id: saved.id };
  });
}

export async function addTimeOffAction(doctorId: string, input: { startDate: string; endDate: string; reason: string }): Promise<ActionResult> {
  await requireAdmin();
  return run(async () => {
    if (!isValidDateKey(input.startDate) || !isValidDateKey(input.endDate) || input.startDate > input.endDate) {
      throw new AppError("VALIDATION", "Sanalar notoʻgʻri");
    }
    await prisma.doctorTimeOff.create({
      data: {
        doctorId,
        startDate: dateKeyToDbDate(input.startDate),
        endDate: dateKeyToDbDate(input.endDate),
        reason: input.reason.trim() || null,
      },
    });
    revalidatePath(`/admin/doctors/${doctorId}`);
    return null;
  });
}

export async function removeTimeOffAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  return run(async () => {
    const row = await prisma.doctorTimeOff.delete({ where: { id } });
    revalidatePath(`/admin/doctors/${row.doctorId}`);
    return null;
  });
}
