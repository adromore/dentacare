import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "../db";
import { signValue, verifyValue } from "./sign";
import { verifyPassword } from "./password";

const ADMIN_COOKIE = "dc_admin";
const MAX_AGE = 60 * 60 * 12;

export const getAdmin = cache(async () => {
  const session = verifyValue<{ aid: string }>((await cookies()).get(ADMIN_COOKIE)?.value);
  if (!session) return null;
  return prisma.admin.findUnique({ where: { id: session.aid }, select: { id: true, email: true, name: true, telegramId: true } });
});

/** Use at the top of every admin page and server action. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function verifyAdminCredentials(email: string, password: string) {
  const admin = await prisma.admin.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!admin?.passwordHash || !verifyPassword(password, admin.passwordHash)) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return null;
  }
  return admin;
}

export async function loginAdmin(email: string, password: string) {
  const admin = await verifyAdminCredentials(email, password);
  if (!admin) return false;
  await setAdminCookie(admin.id, "lax");
  return true;
}

/** One Telegram account per admin: frees it from any other admin first. */
export async function linkAdminTelegram(adminId: string, telegramId: string) {
  await prisma.$transaction([
    prisma.admin.updateMany({ where: { telegramId, NOT: { id: adminId } }, data: { telegramId: null } }),
    prisma.admin.update({ where: { id: adminId }, data: { telegramId } }),
  ]);
}

/**
 * Admin panel opened from the bot: the Telegram user must be linked to an admin account.
 * SameSite=None so the session also works inside the Telegram Web iframe (HTTPS only).
 */
export async function loginAdminByTelegram(telegramId: string) {
  const admin = await prisma.admin.findUnique({ where: { telegramId }, select: { id: true } });
  if (!admin) return false;
  await setAdminCookie(admin.id, process.env.NODE_ENV === "production" ? "none" : "lax");
  return true;
}

async function setAdminCookie(adminId: string, sameSite: "lax" | "none") {
  (await cookies()).set(ADMIN_COOKIE, signValue({ aid: adminId }, MAX_AGE), {
    httpOnly: true,
    sameSite,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function logoutAdmin() {
  (await cookies()).delete(ADMIN_COOKIE);
}
