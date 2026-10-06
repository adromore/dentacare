"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/server/auth/admin";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { sendAdminTestMessage } from "@/server/notify";
import { setupBot } from "@/server/telegram/setup";
import { botConfigured, botDeepLink } from "@/server/telegram/api";
import { randomToken } from "@/server/auth/sign";
import { normalizePhone } from "@/lib/phone";
import { run, type ActionResult } from "./common";

const localized = z.object({ uz: z.string().trim(), ru: z.string().trim(), en: z.string().trim().default("") });

const settingsSchema = z.object({
  clinicName: z.string().trim().min(2, "Klinika nomini kiriting"),
  phone: z.string(),
  telegramUsername: z.string().trim(),
  instagram: z.string().trim(),
  address: localized,
  workingHours: localized,
  mapUrl: z.string().trim(),
  mapEmbedUrl: z.string().trim(),
  stats: z.array(z.object({ value: z.string().trim(), label: localized })).max(4),
  autoConfirm: z.boolean(),
  slotStepMin: z.coerce.number().int().min(10).max(120),
  bookingHorizonDays: z.coerce.number().int().min(1).max(180),
  minLeadMinutes: z.coerce.number().int().min(0).max(2880),
  cancelCutoffHours: z.coerce.number().int().min(0).max(72),
  reminderHours: z.string(),
  adminChatId: z.string().trim(),
});

export type SettingsInput = z.infer<typeof settingsSchema>;

const url = (v: string) => (v && !/^https?:\/\//.test(v) ? `https://${v}` : v) || null;

export async function saveSettingsAction(input: SettingsInput): Promise<ActionResult> {
  await requireAdmin();
  return run(async () => {
    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) throw new AppError("VALIDATION", parsed.error.issues[0]?.message);
    const s = parsed.data;
    const phone = normalizePhone(s.phone);
    if (!phone) throw new AppError("INVALID_PHONE");
    const reminderHours = [...new Set(s.reminderHours.split(/[,\s]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n <= 168))];
    if (s.adminChatId && !/^-?\d+$/.test(s.adminChatId)) throw new AppError("VALIDATION", "Chat ID faqat raqamlardan iborat (masalan -1001234567890)");

    const data = {
      clinicName: s.clinicName,
      phone,
      telegramUsername: s.telegramUsername.replace(/^@/, "").replace(/^https?:\/\/t\.me\//, "") || null,
      instagram: s.instagram.replace(/^@/, "") || null,
      address: s.address,
      workingHours: s.workingHours,
      mapUrl: url(s.mapUrl),
      mapEmbedUrl: url(s.mapEmbedUrl),
      stats: s.stats.filter((x) => x.value),
      autoConfirm: s.autoConfirm,
      slotStepMin: s.slotStepMin,
      bookingHorizonDays: s.bookingHorizonDays,
      minLeadMinutes: s.minLeadMinutes,
      cancelCutoffHours: s.cancelCutoffHours,
      reminderHours,
      adminChatId: s.adminChatId || null,
    };
    await prisma.settings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
    revalidatePath("/", "layout");
    return null;
  });
}

export async function testAdminMessageAction(): Promise<ActionResult> {
  await requireAdmin();
  return run(async () => {
    await sendAdminTestMessage();
    return null;
  });
}

export async function setupBotAction(): Promise<ActionResult<string[]>> {
  await requireAdmin();
  return run(() => setupBot());
}

/** Deep link that connects the current admin to their Telegram account (admin panel inside the bot). */
export async function createAdminTelegramLinkAction(): Promise<ActionResult<{ url: string }>> {
  const admin = await requireAdmin();
  return run(async () => {
    if (!botConfigured()) throw new AppError("VALIDATION", "Telegram bot sozlanmagan");
    const token = randomToken();
    await prisma.authToken.create({
      data: { token, kind: "ADMIN_LINK", adminId: admin.id, expiresAt: new Date(Date.now() + 15 * 60_000) },
    });
    return { url: botDeepLink(`admin_${token}`) };
  });
}

export async function unlinkAdminTelegramAction(): Promise<ActionResult> {
  const admin = await requireAdmin();
  return run(async () => {
    await prisma.admin.update({ where: { id: admin.id }, data: { telegramId: null } });
    revalidatePath("/admin/settings");
    return null;
  });
}
