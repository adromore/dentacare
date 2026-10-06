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
  return prisma.admin.findUnique({ where: { id: session.aid }, select: { id: true, email: true, name: true } });
});

/** Use at the top of every admin page and server action. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function loginAdmin(email: string, password: string) {
  const admin = await prisma.admin.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!admin || !verifyPassword(password, admin.passwordHash)) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return false;
  }
  (await cookies()).set(ADMIN_COOKIE, signValue({ aid: admin.id }, MAX_AGE), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
  return true;
}

export async function logoutAdmin() {
  (await cookies()).delete(ADMIN_COOKIE);
}
