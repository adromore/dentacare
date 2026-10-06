"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/admin";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { announceAdminLinked, announceAdminRemoved } from "@/server/telegram/bot";
import { run, type ActionResult } from "./common";

/** Adds a Telegram-only admin: they open the panel from the bot, identified by their user id. */
export async function addTelegramAdminAction(input: { telegramId: string; name: string }): Promise<ActionResult> {
  await requireAdmin();
  return run(async () => {
    const telegramId = input.telegramId.trim();
    if (!/^\d{5,15}$/.test(telegramId)) throw new AppError("VALIDATION", "Telegram ID faqat raqamlardan iborat (masalan 123456789)");
    if (await prisma.admin.findUnique({ where: { telegramId } })) throw new AppError("VALIDATION", "Bu Telegram ID allaqachon admin");
    const known = await prisma.telegramUser.findUnique({ where: { id: telegramId } });
    const name = input.name.trim() || known?.firstName || (known?.username ? `@${known.username}` : `Admin ${telegramId}`);
    await prisma.admin.create({ data: { name: name.slice(0, 80), telegramId } });
    after(() => announceAdminLinked(telegramId));
    revalidatePath("/admin/admins");
    return null;
  });
}

export async function removeAdminAction(adminId: string): Promise<ActionResult> {
  const me = await requireAdmin();
  return run(async () => {
    if (adminId === me.id) throw new AppError("VALIDATION", "Oʻzingizni oʻchira olmaysiz");
    if ((await prisma.admin.count()) <= 1) throw new AppError("VALIDATION", "Kamida bitta admin qolishi kerak");
    const removed = await prisma.admin.delete({ where: { id: adminId } });
    if (removed.telegramId) after(() => announceAdminRemoved(removed.telegramId!));
    revalidatePath("/admin/admins");
    return null;
  });
}

/** Unlink a Telegram account from an admin who also has an email login (keeps the account). */
export async function unlinkAdminTelegramByIdAction(adminId: string): Promise<ActionResult> {
  await requireAdmin();
  return run(async () => {
    const admin = await prisma.admin.findUnique({ where: { id: adminId } });
    if (!admin?.telegramId) throw new AppError("NOT_FOUND");
    if (!admin.email) throw new AppError("VALIDATION", "Bu admin faqat Telegram orqali kiradi — uni oʻchiring");
    await prisma.admin.update({ where: { id: adminId }, data: { telegramId: null } });
    after(() => announceAdminRemoved(admin.telegramId!));
    revalidatePath("/admin/admins");
    return null;
  });
}
