"use server";

import { redirect } from "next/navigation";
import { loginAdmin, logoutAdmin, requireAdmin } from "@/server/auth/admin";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { prisma } from "@/server/db";
import type { ActionResult } from "./common";

export async function loginAction(_prev: { error?: string } | null, form: FormData) {
  const ok = await loginAdmin(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
  if (!ok) return { error: "Email yoki parol notoʻgʻri" };
  redirect("/admin");
}

export async function logoutAction() {
  await logoutAdmin();
  redirect("/admin/login");
}

export async function changePasswordAction(current: string, next: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (next.length < 8) return { ok: false, error: "Yangi parol kamida 8 belgidan iborat boʻlsin" };
  const row = await prisma.admin.findUniqueOrThrow({ where: { id: admin.id } });
  if (!row.passwordHash) return { ok: false, error: "Bu admin faqat Telegram orqali kiradi — paroli yoʻq" };
  if (!verifyPassword(current, row.passwordHash)) return { ok: false, error: "Joriy parol notoʻgʻri" };
  await prisma.admin.update({ where: { id: admin.id }, data: { passwordHash: hashPassword(next) } });
  return { ok: true, data: null };
}
